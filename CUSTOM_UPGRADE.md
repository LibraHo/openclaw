# Custom OpenClaw J · 官方升级核对表

运行源码为 `b8dc42146dee355d0126c63ee9edfe09b35fc1b5`，上游基线为 `713ba5785d72d6ed1cec971e21307f16cc4234a6`。J 的构建标识是 `2026.8.35-J-b8dc42146dee`。本说明与文件索引属于随后的文档提交，不改变镜像内容。

[逐文件索引](CUSTOM_PATCH_INDEX.tsv) 覆盖从上游基线到 J 的全部文件差异。每行给出路径、变更来源分类、涉及提交及 J 相关的上游 PR。历史混合提交不能仅凭 PR 号判断逐行来源，保留为待核对项。[发布清单](CUSTOM_RELEASE.json) 和 [历史说明](CUSTOM_RELEASE_NOTES.md) 保留了较早版本的处理背景。

## J 的逐项归属

下表的 PR 号可在 `https://github.com/openclaw/openclaw/pull/<编号>` 查阅。上游合并记录只证明相关功能已进入上游。这里的 8.35 实现需单独审查。遇到目标版本已有对应实现时，先验证目标版本，只补缺失的行为。

|编号和归属|本地实现位置|迁移时的处理和验收|
|---|---|---|
|217486 自行实现|src/config/sessions/session-model-context-projection.ts 和 src/infra/sqlite-runtime-version.ts|上游使用分页机制。J 仍扫描会话，SQLite 3.51 起仅在查询内部采用 JSONB，中间结果以原文本结构返回。目标已有分页时移除本地优化，比较叶节点、压缩边界、工具配对及读延迟，禁止复制旧表定义。|
|217746 部分回移并自行适配|src/agents/embedded-agent-runner/run/session-boundary-prompt-cache-key.ts、attempt-session-prepare.ts 和 prompt-cache-observability.ts|只共享符合条件的前缀路由键，保留显式键和会话隔离。检查账户、agent、模型和代理之间的隔离。原生 Codex 不经过此路径。目标版有缓存键生成器时只保留一个。|
|206358 上游回移和本地诊断|extensions/codex/src/app-server/transport-process-*.ts|Linux 有界读取、身份复核及停稳后扫描。J 另加启动检查阶段和实际耗时。若上游已有独立进程托管，删除旧生命周期逻辑，仅评估是否仍需阶段诊断。验证进程退出竞争、超时和不可读状态。|
|214762 上游行为适配|thread-lifecycle-errors.ts、thread-lifecycle-run.ts、src/agents/harness/errors.ts 及 src/auto-reply/reply/agent-runner-*.ts|8.35 在提交前收到明确的忙碌拒绝才退避，最长十分钟。避免新旧队列同时重试。验证已执行操作不会重放，取消能立即结束等待。|
|217669 上游回移|extensions/codex/src/app-server/dynamic-tool-execution.ts|完成信号释放调用栈。用保留信号的 GC 回归验证。|
|218618 官方客户端和本地版本选择|extensions/codex/package.json、src/app-server/version.ts、protocol-generated/json、pnpm-lock.yaml 及 extensions/openai/openai-provider.ts|J 固定 OpenAI Codex 0.177.3，源码标签 rust-v0.177.3，提交 58a34cdec07973026e933ce8ee6d436df11d22b9。升级时使用一套匹配的运行时、客户端版本和协议，重新验证 Linux code-mode host 与托管启动。不要强制写回旧 /opt 路径。|
|218616 官方模型和路由适配|extensions/openai/ 目录和 extensions/codex/src/app-server/dynamic-tool-profile.ts|验证订阅可见性、Responses 路由、模型上下文、常规推理档和单次工具调用。部署时将 `openai/gpt-6.3-astra` 注册到 `agents.defaults.models`。如启用了 `agents.defaults.modelPolicy.allow`，同时追加此项，保留现有条目和默认值。只注册模型会导致订阅可调用但菜单缺项。分别检查 main 和 invest 的已准备模型列表。|
|215400 上游回移|src/cron/service/jobs.ts、recipient-thread.ts|验证换群清除旧话题、同目标保留话题、显式新话题优先。|
|213064 上游行为适配|src/cron/delivery.ts、src/gateway/server-cron*.ts|完整确认才记送达。测试分块、发送后未知、确认后处理超时、脚本和命令防重发。|
|210044 上游行为适配|src/agents/bash-tools.exec-*.ts、agent-tool-definition-adapter.ts|立即执行拒绝保留 SYSTEM_RUN_DENIED。审批与网络故障另行分类。|
|200848 上游回移|src/agents/mcp-client-lifecycle.ts、agent-bundle-mcp-runtime.ts|仅识别有状态会话的失效响应，不重放工具调用。普通 400 和无状态 404 应维持原有行为。|
|187718 上游回移|src/logging/redact-patterns.ts|单引号凭据遮盖及非密钥对照测试。|
|211802 上游回移|src/auto-reply/usage-bar/translator.ts|保留可选格式 {timing.duration_ms\|durms}，检查缺值及秒、分钟边界。|

## 部署验收及回退

- J 镜像包含编译产物和已固定的 Codex 包。模型选择、Python 虚拟环境和 OpenD 网络还取决于 NAS 配置和挂载。核对网关就绪、模型菜单、一次工具调用、记忆检索无降级、技能读取、密钥解析、定时任务状态及 Telegram 探测。不要把投递未知的消息重新发送。
- 回退到 I1 前先确认没有进行中的请求、定时任务或投递。核对当前配置与切换时的差异，仅撤回新增的 Astra 6.3 注册项和白名单项，保留之后产生的配置变动。使用保留的 I1 镜像和原有 Compose 挂载重新创建网关，复核 OpenD 网络和健康检查。J 没有引入数据库结构变更。只在数据损坏且另有恢复计划时使用数据库备份。
- 8.35 的 `src/flows/doctor-core-checks.runtime.ts` 在所有工作区检查结束后才释放 MCP 运行时。多工作区环境应观察子进程峰值。按工作区释放的检查是单独的运维诊断，J 网关和原版 Doctor 都未引入这一改动。

## 旧分支仍须逐项核对的本地行为

- `280a57be` 及后续提交保留自定义入口、系统包和模型插件。对照 Dockerfile、docker-entrypoint-custom.sh、maintenance-build-checks/ 及实际 Compose 挂载清单。NAS 的 Python 虚拟环境、OpenD 额外网络和专用证书预加载脚本属于部署配置。两份历史配置工具与搜索补丁有文件哈希保护，J 的启动参数未加载它们。不要为新版本直接重新启用旧脚本。
- A 至 C 的混合改动涉及委派权限、Codex 插件重载、工具后显式 NO_REPLY、记忆索引保护及显式重置。分别检查 openclaw-delegate-tool、incomplete-turn-recovery、manager-sync、manager-provider-lifecycle 和 memory reset 测试。用副本验证，保留会话和索引。
- `dc420529` 为本地定时任务异步执行通知归属修复。检查 src/cron/isolated-agent/run-prepare.ts，验证完成通知只投递一次，交互会话和外部钩子仍工作。
- `34ea9cb7` 包含本地 /model 菜单快速路径。核对 src/agents/model-catalog.runtime.ts 和 src/auto-reply/reply/model-selection.ts。裸菜单用已准备目录，显式模型切换仍走校验。
- `716b37e2` 及后续提交增加本地版本标记。官方版本不需要沿用 J 标识。迁移脚本读取 scripts/write-build-info.ts、src/version.ts 和 CLI 快速路径前需核对新版本格式。
- D 至 I1 的模型清单、路由、证书更新、Cron 恢复、消息投递、内存和插件代际修复以逐文件索引和发布清单为准。目标已原生支持的模型应删除本地模板和硬编码版本。检查 SecretRef、Telegram、技能、记忆和 Codex 登录，不要把本地配置或密钥推到 Git。

## 换到官方版本时

在隔离的目标版本和数据库副本上验证。用下列命令分别检查自定义差异、上游差异和重叠文件。TARGET 替换为已抓取的官方提交或标签。

```bash
BASE=713ba5785d72d6ed1cec971e21307f16cc4234a6
CUSTOM=b8dc42146dee355d0126c63ee9edfe09b35fc1b5
git diff --stat "$BASE" "$CUSTOM"
git diff --stat "$BASE" "$TARGET"
comm -12 <(git diff --name-only "$BASE" "$CUSTOM" | LC_ALL=C sort) <(git diff --name-only "$BASE" "$TARGET" | LC_ALL=C sort)
git log --oneline "$BASE..$CUSTOM" -- path/to/file
```

同名文件仅是第一轮筛选。上游改名、拆分和新实现还需用符号名和行为测试核对。每项记录上游替代提交、保留或删除理由和回归结果。遇到持久化结构变化时，在迁移前验证一致性备份的恢复过程。不要把迁移后的数据库直接交给旧镜像。
