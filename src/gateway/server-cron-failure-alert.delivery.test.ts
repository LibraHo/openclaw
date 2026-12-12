import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createChannelMessageAdapterFromOutbound } from "../channels/message/outbound-bridge.js";
import type { ChannelOutboundAdapter } from "../channels/plugins/types.public.js";
import type { CliDeps } from "../cli/deps.types.js";
import { makeCronJob } from "../cron/delivery.test-helpers.js";
import type * as deliveryTarget from "../cron/isolated-agent/delivery-target.js";
import type { CronFailureNotificationDelivery } from "../cron/types.js";
import { installDeliveryQueueTmpDirHooks } from "../infra/outbound/delivery-queue.test-helpers.js";
import { createEmptyPluginRegistry } from "../plugins/registry-empty.js";
import { resetPluginRuntimeStateForTest, setActivePluginRegistry } from "../plugins/runtime.js";
import { resetGatewayWorkAdmission } from "../process/gateway-work-admission.js";
import { closeOpenClawAgentDatabasesForTest } from "../state/openclaw-agent-db.js";
import { createOutboundTestPlugin, createTestRegistry } from "../test-utils/channel-plugins.js";
import { sendGatewayCronFailureAlert } from "./server-cron-notifications.js";

// Keep the queue and outbound adapter real. Only target resolution and the
// test channel are supplied here, with no live credentials or network traffic.
vi.mock("../cron/isolated-agent/delivery-target.js", async (importOriginal) => ({
  ...(await importOriginal<typeof deliveryTarget>()),
  resolveDeliveryTarget: vi.fn(async () => ({
    ok: true,
    channel: "matrix",
    to: "!ops:example",
    mode: "explicit",
  })),
}));

const fixtures = installDeliveryQueueTmpDirHooks();
const never = () => new Promise<never>(() => {});

function stallPoint() {
  let reached = () => {};
  const promise = new Promise<void>((resolve) => {
    reached = resolve;
  });
  return {
    promise,
    stall: () => {
      reached();
      return never();
    },
  };
}

beforeEach(() => {
  vi.stubEnv("OPENCLAW_STATE_DIR", fixtures.tmpDir());
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  resetGatewayWorkAdmission();
});
afterEach(() => {
  vi.useRealTimers();
  closeOpenClawAgentDatabasesForTest();
  vi.unstubAllEnvs();
  resetPluginRuntimeStateForTest();
  setActivePluginRegistry(createEmptyPluginRegistry());
});

function registerChannel(
  sendText: ChannelOutboundAdapter["sendText"],
  afterDeliverPayload?: ChannelOutboundAdapter["afterDeliverPayload"],
) {
  const outbound: ChannelOutboundAdapter = {
    deliveryMode: "direct",
    sendText,
    afterDeliverPayload,
  };
  const message = createChannelMessageAdapterFromOutbound({ id: "matrix", outbound });
  const plugin = { ...createOutboundTestPlugin({ id: "matrix", outbound }), message };
  setActivePluginRegistry(createTestRegistry([{ pluginId: "matrix", source: "test", plugin }]));
}

async function sendPastDeadline(stalled: Promise<void>) {
  const onDeliverySettled = vi.fn(async (_outcome: CronFailureNotificationDelivery) => {});
  const delivery = sendGatewayCronFailureAlert({
    job: makeCronJob({ delivery: { mode: "announce", channel: "matrix", to: "!ops:example" } }),
    channel: "matrix",
    to: "!ops:example",
    mode: "announce",
    deps: {} as CliDeps,
    logger: { warn: vi.fn() },
    resolveCronAgent: () => ({ agentId: "main", cfg: {} }),
    payload: { text: "Nightly backup failed" },
    onDeliverySettled,
  }).catch(() => undefined);
  await Promise.race([
    stalled,
    delivery.then(() => {
      throw new Error("Delivery settled before the expected stall point");
    }),
  ]);
  await vi.advanceTimersByTimeAsync(10_000);
  await delivery;
  return onDeliverySettled.mock.calls.map(([outcome]) => outcome.status);
}

it("records an acknowledged alert as delivered when post-delivery work outlives the deadline", async () => {
  const afterSend = stallPoint();
  registerChannel(async () => ({ channel: "matrix", messageId: "alert-1" }), afterSend.stall);
  expect(await sendPastDeadline(afterSend.promise)).toEqual(["delivered"]);
});

it("records an alert whose provider request outlives the deadline as unknown", async () => {
  const provider = stallPoint();
  registerChannel(async ({ onPlatformSendDispatch }) => {
    await onPlatformSendDispatch?.();
    return await provider.stall();
  });
  expect(await sendPastDeadline(provider.promise)).toEqual(["unknown"]);
});
