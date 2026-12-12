# Custom OpenClaw 2026.8.35-J

Runtime commit `b8dc4214` follows I1. See the [upgrade checklist](CUSTOM_UPGRADE.md) and [file index](CUSTOM_PATCH_INDEX.tsv) before adopting a later upstream release. J includes a local SQLite navigation implementation, a partial prefix-cache adaptation, and local Codex diagnostics alongside the upstream fixes recorded in [the manifest](CUSTOM_RELEASE.json).

# Custom OpenClaw 2026.8.35-G

- Recover a saved Cron timeout after the Gateway restarts with an unsettled receipt. Preserve the recorded outcome and retry schedule, and keep a live prior execution fenced (adapted from upstream 331eb67).
- Allow immediate memory search retry after the local search deadline expires. Keep cooldown for provider failures.
- Compile ordinary MCP output validators when a tool is first called. Register shared schema IDs during catalog loading (#199346).
- Accept a lower Telegram polling sequence after durable update admission and persist it across restarts (#201167).
- Check the committed shared-state WAL directly for Doctor's Cron schema probe after verifying the active Gateway owner. Preserve private inspection for unverified owners and plugin startup (#205108, adapted to 8.35).
- Stamp `2026.8.35-G` in the compiled build and CLI version output. Keep the F dependency set and Node 24.15.0 runtime.

# Custom OpenClaw 2026.8.35-F

- Open the bare `/model` menu using the prepared catalog. Explicit model selections continue to use the existing validation path.
- Reuse the Gateway's loaded plugin registry for compatible scheduled triggers and refresh cached preparation when the registry changes (#166991).
- Let embedded and Codex agents search eligible installed skills and read an exact named skill on demand. Search uses descriptions and can find eligible skills omitted from the prompt by its size limit (#158090, #158091).
- Add GPT-6 Luna (`openai/gpt-6-luna`) as an optional model. Subscription availability follows account discovery and model selection follows the configured allowlist.
- Stamp `2026.8.35-F` in the compiled build metadata and append it to `openclaw --version` output.

# Custom OpenClaw 2026.8.35-E4

- Add GPT-6.2 Sol and Astra for explicit selection. Keep subscription model availability tied to the account. For these native models, expose admitted ordinary tools through the existing direct-only namespace. The candidate carries the separately selectable Codex 0.170.0 binary.
- Telegram table rendering (#183217) bounds width classification while preserving normal Chinese and emoji layout.
- Cron and CLI (#168985, #177681) clear inherited deletion on exit-triggered-to-recurring edits and send explicit clears for saved alert routing.
- MCP (#179603, #183352, #197119) removes failed temporary configuration writes, recovers the local listener after unexpected close, and signals admitted tool requests when the listener shuts down.
- Memory embeddings (#187797) preserve a bounded numerical input-limit diagnostic and split oversized requests using the existing batch policy.

## Custom build version output

Set `customRelease` in `CUSTOM_RELEASE.json` for each release. The build copies
it into `dist/build-info.json`, and `openclaw --version` appends it to the base
version and Git commit. A precompiled NAS package must copy both `dist/` and
`openclaw.mjs` from that same checkout. Verify the packaged launcher with
`node /app/openclaw.mjs --version` before switching the gateway image.

# Custom OpenClaw 2026.8.35-E3

- XML byte input: use the official 5.11.2 parser and its 3.1.0 entity decoder from the 11.1 lock. Preserve normal string and entity parsing.
- Cron timeout attribution (#168091): require provider attribution for model error inference and mark the scheduler watchdog deadline explicitly. Existing time limits and delivery settings remain in force.

# Custom OpenClaw 2026.8.35-E2

## E2 candidate

Four bounded fixes on the existing 8.35 source, retaining Node24.15, the UI stylesheet, database schemas, Python environments, native packages, model defaults and investment rules. Production remains E1 until the candidate is validated and switched.

- #141484 certificate lifecycle core: process-owned root CA lasts 3650 days; one-day host certificates renew during their final hour, with deduplicated issuance, retry after failure, active-run checks after awaits and shutdown draining. Trust, established connections, TLS verification and private-file cleanup remain in place. New status/Doctor projection and separate #165818 key-identifier changes are excluded.
- #187283 fast-uri 4.2.3: reject malformed schemes/hosts and preserve relative URI semantics in the actual MCP/Ajv dependency chain.
- #187282 smol-toml 1.9.0: bounded key parsing and null-prototype tables; standard Codex configuration round trips retained. Source ACPX dependency pin follows the same update; ACPX remains absent from the NAS image.
- #187415 plus prerequisite comparison guard from v2026.9.36: preserve ordinary and Unicode comparison prose while retaining HTML conversion, placeholders and existing code-region masking.

Certificate regressions: five expected failures before the patch; 42 passed after (one POSIX-only case skipped on Windows). Text regressions: five expected failures before, 119 passing tests after. Parser baseline and fixed behavior were compared using official package tarballs; target runtime smoke tests execute on Linux Node24.15 during packaging. These checks do not constitute a live Garmin login or Telegram message delivery test.

## E1 delivery repair

E1 fixes a second delivery path from isolated scheduled agent turns: background exec exit receipts no longer wake the main session after the cron report or NO_REPLY. The cron owns the result; it must await or poll work whose result matters. Late child failures not observed by that cron do not send separate notifications. Interactive, current-session, retained-session and external-hook behavior is unchanged. No dependency, Node, UI, database-schema or investment-rule changes.

The same generated completion commentary exists in October 27–29 transcripts before E. Historical send receipts are insufficient to attribute its first visible delivery to E or Codex 0.166. The verified ownership defect is repaired without claiming an unproven introducing commit.

Windows heartbeat fixtures close their agent SQLite handles before deleting temporary state, so notification regression tests can clean up correctly.

## Retained E changes

E was based on D; all seven D backports are retained. Keep Node24.15.0, UI source, dependency locks, database schema versions and all global/agent default models.

## Added and adapted

- #185310: preserve checkpointed commentary/tools before terminal aggregate reasoning so verified finalization history keeps its real order. Identity/provenance checks stay strict.
- #139933: allowlisted history rejection diagnostics through the existing synchronous reader/capture; no raw transcript or exception text, no new worker, unchanged size/pairing/provenance gates.
- #185351: passive finalizer instructions explicitly request a plain-text summary without tool calls or repeated actions.
- #165179: disable embedded auto-compaction for settled-tool-finalization at both preparation passes; ordinary compaction unchanged. This is not the Codex private-stdio finalizer.
- #160433: bounded logging mkdir at startup, rollover and size rotation; the first lost rollover record still reaches the redacted warning. Existing Windows subprocess test uses a file URL for --import.
- #167470: authoritative Telegram local rejection before transport; carry proven no-send=false evidence without converting ambiguous/partial sends to safe retries. No newer preview lifecycle imported.
- #169202: retain the same still-pending Telegram update ID as retryable; keep semantic/different-ID duplicate suppression. Existing ingress drain already supports the outcome.
- #171564 slice: only proven pre-connect ETIMEDOUT with connect/getaddrinfo syscall and all aggregate causes. Existing DNS defaults and explicit network configuration remain unchanged.
- #168011: GIF/animation uses the existing video attachment framing, preserves captions and one download; does not add a video model.
- #167953: retain unknown bare angle placeholders/generic parameters while stripping actual/paired HTML tags.
- #166493: reduce repeated render work when splitting long formatted replies using existing renderer/token boundaries; preserve surrogate handling and exact fallback.
- GPT-6.1 Terra: distinct manifest metadata/pricing, Responses and subscription routes, supported efforts and medium default. Live account capability lists remain authoritative; offline discovery does not grant access. Existing defaults and5.6Terra retained.

#168016 verbose delivery behavior is already present and is regression-verified rather than reapplied. No new streaming setting is enabled.

## Proof boundaries

Official model contract: https://developers.openai.com/api/docs/models/gpt-6.1-terra . Canonical OpenClaw auth injection into an isolated native Codex0.162.0 process on NAS Node24.15 completed a real gpt-6.1-terra turn with TERRA_CONNECTION_OK. Standalone unauthenticated CLI401 and old C route refusals were setup failures, not model unavailability. No real Telegram message or broker operation was sent.

Source RED/GREEN, types/lint/review, frozen source and compiled Linux stale-parent/retained-logger behavior are required before declaring the candidate built. Single NAS build uses original .env and resource cap; no separate runtime test containers, production backup, retagging or deployment.

Deferred newer architecture: #167756,#177716,#174530,#169529,#173366,#167567,#176422. #171573 requires separate per-stream sanitizer ownership adaptation. No UI/cloud/PostgreSQL migration/eager memory service. D saved-text recovery still covers eligible ordinary final text only, not all cron/completion/media sends.

# Custom OpenClaw 2026.8.35-D

Candidate based on custom 8.35-C. Compilation does not switch the running Gateway. UI, package/plugin versions, dependency locks, and database schema versions remain on 2026.8.35. All C/A/B fixes and custom apt/entrypoint settings are retained.

## D backports

| Official PR                                                | Adaptation and boundary                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [140388](https://github.com/openclaw/openclaw/pull/140388) | Retry only proven pre-tunnel proxy failures; an accepted CONNECT followed by connection loss stays ambiguous.                                                                                                                                                                                                                                                     |
| [156842](https://github.com/openclaw/openclaw/pull/156842) | New Telegram text/rich-text sends use fresh connections; polling, edits, proxy/DNS policy and cleanup retain their owners.                                                                                                                                                                                                                                        |
| [168738](https://github.com/openclaw/openclaw/pull/168738) | Ordinary inbound final text opts into one saved-text replay after a typed ambiguous transport failure, at most two total sends. No model/tool rerun. Media, controls, untyped errors, accepted partial/identityless results remain excluded. Existing synchronous 8.35 queue owns retry, custody and settlement; no newer worker architecture or schema imported. |
| [169010](https://github.com/openclaw/openclaw/pull/169010) | Startup/reconnect scans exclude active producers before claiming local recovery ownership.                                                                                                                                                                                                                                                                        |
| [165444](https://github.com/openclaw/openclaw/pull/165444) | Cron/hooks forward existing catalog-backed model thinking capability; no global/task effort or native Codex upgrade.                                                                                                                                                                                                                                              |
| [164633](https://github.com/openclaw/openclaw/pull/164633) | Per-agent context limits merge defaults field by field.                                                                                                                                                                                                                                                                                                           |
| [169029](https://github.com/openclaw/openclaw/pull/169029) | Doctor validates raw UTF-8 before and after archiving duplicate memory files, preserving invalid bytes rather than rewriting replacement characters.                                                                                                                                                                                                              |

## Delivery limits

Saved-final replay accepts the possibility of one duplicate when Telegram accepted a message but its response was lost. This is not delivery reconciliation. Permission is granted only by the ordinary inbound final dispatcher; cron/invest and command-mediated completion coverage is not claimed. Old queue records acquire no replay permission automatically. Existing partial-send protection and exact claim/timestamp fences remain authoritative. Exhausted failures retain the 8.35 dispatcher notice lifecycle.

No production Telegram messages, broker access, investment rule changes, task enabling, or memory resets are part of building this candidate. Loopback HTTP and SQLite checks establish transport/queue behavior, not live Telegram or provider-account availability. Live Telegram Test Server credentials are unavailable for this maintenance checkout; no real-group message is sent as a substitute.

## Previous C release

# Custom OpenClaw 2026.8.35-C

Candidate built from the custom 8.35-B source. This source release does not switch an existing installation to the candidate image.

## Added backports

| Upstream                                                    | Behavior                                                                                         | Adaptation to 8.35                                                                                                                                                                                        |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [#168400](https://github.com/openclaw/openclaw/pull/168400) | Recover a missing streamed Codex answer tail from authoritative completed-item text.             | Keep the assistant text map private; reconcile through the existing assistant projection and await it at the completion caller. Equal or divergent completed text is not appended.                        |
| [#169728](https://github.com/openclaw/openclaw/pull/169728) | Recognize DeepSeek `calls` wrappers and separator variants, and hide DSML in direct replies.     | Share the existing wrapper grammar between recovery and filtering. Direct calls filter text without recovering tools; managed calls retain existing terminal, cancellation, size, and tool-policy checks. |
| [#166782](https://github.com/openclaw/openclaw/pull/166782) | Avoid repeatedly parsing a complete long answer after a settled reply directive.                 | Adapt to 8.35's existing incremental reply-text owner. Ambiguous Markdown, new directives, media, and terminal messages retain canonical parsing.                                                         |
| [#135653](https://github.com/openclaw/openclaw/pull/135653) | Explicitly reset derived memory indexes and embedding cache without deleting canonical sessions. | Use existing 8.35 locks, schema definitions, and maintenance validation; preserve the custom provider guard and incremental maintenance behavior.                                                         |

All previous A/B backports and build customizations are retained. UI source, dependency versions, and database schema versions remain on the custom 8.35 baseline. Upstream package/plugin version remains `2026.8.35`; Docker labels and build identity identify `2026.8.35-C`.

## Memory reset

Inspect the command before using it:

```sh
openclaw memory reset --help
```

Reset one agent's derived index explicitly, then rebuild normally:

```sh
openclaw memory reset --agent <agent-id> --yes
openclaw memory index --agent <agent-id>
```

Interactive confirmation defaults to no; non-interactive resets require `--yes`. This command is not run during compilation or deployment. It does not recover previously deleted history, shrink the database file, or perform a privacy purge. Never delete the shared agent SQLite database or its sidecars to reset memory.

## Scope and validation limits

Speech transcription, skipped-cron configuration, September UI changes, and newer database migrations are excluded. Existing investment schedules and rules are unchanged.

Regression evidence must distinguish baseline failures from fixed owner/sibling suites and compiled artifact checks. Synthetic loopback transport and SQLite tests do not establish live provider-account availability or live Telegram delivery. The pre-existing ambiguity when a provider emits both valid DSML and equivalent native tool calls is not given a new deduplication policy by this backport.
