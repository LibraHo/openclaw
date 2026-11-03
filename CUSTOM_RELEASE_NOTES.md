# Custom OpenClaw 2026.8.35-E1

## Unreleased certificate backport — source only

Backport the certificate lifecycle core from official [#141484](https://github.com/openclaw/openclaw/pull/141484), commit `7ac87c0a461931f8d83422c08f0ea39daca816ac`. The process-owned root CA lasts 3650 days; one-day per-host certificates renew on demand in their final hour without replacing client trust or established connections. Concurrent issuance is deduplicated, failed issuance can recover on the next request, and revoked runs cannot publish certificates after awaited work. Shutdown waits for pending issuance before removing private material.

Certificate failures return a redacted, actionable HTTP error and audit reason. The newer status/Doctor diagnostic projection and the independent strict-client key-identifier patch (#165818) are not included. Existing run authorization, destination restrictions, TLS verification, private-file permissions, and per-start CA cleanup remain in place. No dependency, Node, UI, database-schema, model-default, or investment-rule changes.

Five pre-fix regressions failed as expected. Focused certificate and real TLS proxy tests pass on Windows; the POSIX permission case is explicitly skipped there. Certificate expiry and renewal use OpenSSL verification at a future time and an advanced JavaScript cache clock, not a 24-hour wall-clock soak. The build and deployment were intentionally deferred; the NAS still runs the existing E1 image, so this source change has not yet repaired production Garmin access.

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
