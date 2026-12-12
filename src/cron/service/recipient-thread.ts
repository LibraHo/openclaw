import { resolveSessionConversation } from "../../channels/plugins/session-conversation.js";
import { stripTargetProviderPrefix } from "../../infra/outbound/channel-target-prefix.js";

/** A saved topic is valid only within the same recipient conversation. */
export function canKeepRecipientThread(before: string, after: string, channel?: string): boolean {
  const from = stripTargetProviderPrefix(before, "telegram", "tg");
  const to = stripTargetProviderPrefix(after, "telegram", "tg");
  if (channel === "telegram" || from !== before || to !== after) {
    const conversation = (rawId: string) =>
      resolveSessionConversation({
        channel: "telegram",
        kind: "group",
        rawId: stripTargetProviderPrefix(rawId, "group"),
      });
    const previous = conversation(from);
    const next = conversation(to);
    return (
      previous !== null &&
      next !== null &&
      previous.baseConversationId === next.baseConversationId &&
      (!next.threadId || previous.threadId === next.threadId)
    );
  }
  return channel
    ? stripTargetProviderPrefix(before, channel) === stripTargetProviderPrefix(after, channel)
    : before === after;
}
