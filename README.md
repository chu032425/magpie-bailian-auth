# 阿里百炼免费模型（Magpie 插件）

这个插件让 Magpie 使用阿里云百炼账号里的免费额度模型。

- 登录方式：阿里云 OAuth，由官方 `bailian-cli`（`bl`）完成并保存凭据
- 不需要 Cookie、AccessKey ID / Secret，也不需要手工填写 API Key
- 额度、API Key 列表和工作空间全部通过 CLI 读取
- 模型列表只保留仍有免费额度、且能通过对话接口调用的模型

## 安装

```powershell
magpie plugin add github:chu032425/magpie-bailian-auth
```

安装后重启 Magpie，或者执行：

```powershell
magpie plugin on bailian
```

插件运行在 Magpie 自带的 Bun 运行时上，**无需单独安装 Node.js**。首次登录时会提示安装 `bailian-cli@2.22.0`，插件会优先用内置 Bun 自动安装；如果你更想手动装（有 npm 时）也可以：

```powershell
npm install --prefix "$HOME/.magpie/bailian-cli" bailian-cli@2.22.0
```

如果 `bl` 不在 `PATH` 中，可以用环境变量指定：

```powershell
$env:BAILIAN_CLI = "$env:LOCALAPPDATA\pnpm\bl.cmd"
```

插件会按以下顺序查找 CLI：

1. `BAILIAN_CLI` 指定的 `bl` 或 `bailian.mjs`
2. `~/.magpie/bailian-cli/node_modules/bailian-cli/dist/bailian.mjs`（插件自己的安装位置）
3. `PATH`、pnpm 全局目录、npm 全局目录和 Bun 全局目录

### CLI 自动安装

Magpie 的登录界面只显示一个通用的“正在开始登录…”，没有进度条接口。插件因此在 CLI 缺失时先返回一个安装提示：

- 点“开始安装”后立即显示“安装中…”，不再显示安装按钮；点“查看安装结果”可检查进度，不会重复下载。
- 检查时若 CLI 已通过版本验证，会显示“安装完成”和版本号，点“继续登录”进入 OAuth 授权。
- 安装顺序为：Magpie 内置 Bun → 系统 npm → pnpm → 系统 Bun，所以即使机器上没有 Node.js 也能自动装好；只有全都不行时，才按 Magpie 的运行环境（Windows PowerShell / macOS / Linux，检测到容器则提示在容器内执行）给出手动命令，含安装带 npm 的 Node.js LTS 的指引。执行后点「检查手动安装结果」，不会再次下载。

安装提示显示 **Magpie 运行环境中的实际路径**。默认优先使用当前用户的 `.magpie/bailian-cli`，可通过 `BAILIAN_CLI_DIR` 指定优先目录。Windows 还会尝试 `%LOCALAPPDATA%\magpie\bailian-cli`，设置了 `XDG_DATA_HOME` 的系统还会尝试其下的 `magpie/bailian-cli`。用户级安装不可用时才尝试全局安装；只有 CLI 通过版本探测才算成功。

版本固定为 `2.22.0` 是有意的：插件依赖该版本的 `bl usage free`、`bl workspace list` 和 `bl console call` 输出格式，避免上游升级后字段变化导致额度或模型列表读不出来。需要换版本时改 `CLI_PACKAGE`，或用 `BAILIAN_CLI` 指向自己安装的 CLI。

## 登录（阿里云 OAuth）

默认先打开阿里云主账号登录页，再返回本次百炼 OAuth 授权请求；桌面和容器中的手动链接使用相同入口。

**桌面环境**选择「阿里云一键登录（自动新建 Key）」后，插件会监听本机 `127.0.0.1:12345`，由 Magpie 打开系统浏览器。浏览器完成授权后会直接回到 Magpie，插件自动创建一个新的百炼 API Key 并完成登录；不需要粘贴回调地址，也不需要点「已完成授权」或「重试」。

**Magpie 运行在容器中时**，这个入口会显示为「阿里云登录（容器内粘贴回调）」。插件只把授权链接交给 Magpie，不调用容器里的浏览器，也不需要映射 `12345` 端口。在客户端浏览器完成授权后，即使回调页面提示无法访问，也请把地址栏里的完整回调 URL 粘贴回 Magpie。不要分享该 URL。

这个入口不会先弹出「选择或新建 Key」之类的步骤，也不会导入账号里已有的 Key。正常完成授权后，插件会保存阿里云授权、自动创建一个新的百炼 API Key，并直接完成登录；正常情况下不会出现失败卡片或需要再点「重试」。新 Key 创建在账号的默认业务空间。

> 如果要用已有 Key，请选择「选择 API Key（本机登录或已授权）」入口。Magpie 的 OAuth 回调是登录流程的最后一步，插件接口不能在回调成功后再弹出一个 Key 选择框，所以「一次完成」的浏览器入口采用自动新建 Key 的方式。

> 仅容器环境中需要粘贴回调地址时，Magpie 的输入框默认显示「验证码」标签；这里实际要粘贴的是完整回调地址（含 `code` 和 `state`），不是验证码。

**本机桌面登录**可选择「选择 API Key（本机登录或已授权）」：

1. 在 Magpie 中选择百炼，点击登录。
2. 插件运行 `bl auth login --oauth --no-browser` 取得授权链接，自己监听 `127.0.0.1:12345`，再**在默认浏览器打开阿里云授权页**。
3. 在浏览器登录阿里云并同意授权。
4. 浏览器跳转到 `http://127.0.0.1:12345/oauth/callback?code=…&state=…` 后，插件把回调转交给 CLI 完成登录，页面提示“已收到授权”即可关闭。
5. 回到 Magpie，点“已完成授权”，插件会读取账号下的 API Key 列表，并让你选择本次要使用的 Key。

只有浏览器没能自动打开、或回调被拦截时，才需要手动兜底：

- 在提示里选“重新打开浏览器”，插件会再次用系统默认浏览器打开同一个授权链接，不会重新发起登录。
- 在提示里选“粘贴回调 URL”，插件会给出一条授权链接（如未在登录中则重新发起）。
- 手动打开链接，授权后复制地址栏里的**完整 URL**粘贴回来。插件会把回调写入 CLI 的标准输入。
- 如果 `12345` 端口不可用，插件仍会尝试打开授权页，授权后需要手动粘贴完整回调 URL。

Windows 上插件通过 PowerShell 的 `Start-Process` 调用系统默认浏览器，授权链接作为环境变量传入，不经过命令行解析，保留 `%`、`&` 等字符。若启动失败，再尝试 `rundll32`；macOS 用 `open`，Linux 用 `xdg-open`。

登录凭据由 `bailian-cli` 按账号分开保存：本机登录使用 `~/.bailian`（可用 `BAILIAN_CONFIG_DIR` 改写），每次用「阿里云一键登录」或「阿里云登录（容器内粘贴回调）」新增账号时会新建 `~/.magpie/bailian-accounts/<id>`，因此不会复用上一个账号的会话，多账号可以共存。CLI 会自行使用 OAuth refresh token 和临时 STS 续期，插件不再保存 Cookie。

### 关于“自动刷新”

- OAuth 的续期由 CLI 负责，不需要插件每 5 分钟请求一次接口保活。
- `bl auth status` 只反映本地凭据，不会在线验证权限；真正的过期会在调用额度或 Key 接口时暴露。
- 登录过期后，重新走一次上面的 OAuth 流程即可。
- 容器或远程服务器没有浏览器时，插件打不开页面，会退回“粘贴回调 URL”的方式：在电脑或手机上完成授权，再把完整回调 URL 粘回来。这不是无人值守登录。

## 选择 API Key

登录后会列出所有 API Key，每一项显示描述、所属工作空间和脱敏 Key。插件按 API Key ID 去重，分页读取，每页 100 条。

API Key 列表底部还会提供「新建 API Key」和「重新授权其他阿里云账号」。

列表中的 Key 通常只显示前几位、星号和末几位，这是控制台接口本身的限制：

- 如果 CLI 返回了完整 Key，插件直接使用它。
- 如果只返回脱敏值，插件会再询问一次完整 Key。
- 也可以在列表底部选择“新建 API Key”，插件会通过 Console 创建一个新 Key，并直接使用创建响应中的一次性明文。
- 完整 Key 只会在创建或重置时显示一次。已有 Key 可以在控制台点“重置”生成新 Key，再粘贴到 Magpie。

自动创建不会重置已有 Key；通过「选择 API Key」入口创建时，有多个业务空间会先让用户选择目标空间。插件不会自动重置 Key，因为重置会让正在使用旧 Key 的应用立即失效。选中的 Key 会作为 Magpie 的账号密钥保存；不同工作空间的 Key 对应不同的 Base URL。

## Base URL

插件通过 `bl workspace list` 读取工作空间。CLI 通常只返回 `workspaceId`，因此插件按百炼的固定格式拼接：

```text
https://<workspaceId>.cn-beijing.maas.aliyuncs.com
```

再得到两个兼容地址：

- OpenAI 兼容：`https://<workspaceId>.cn-beijing.maas.aliyuncs.com/compatible-mode/v1`
- Anthropic 兼容：`https://<workspaceId>.cn-beijing.maas.aliyuncs.com/apps/anthropic`

如果 API Key 或工作空间返回了 `endpoint`，会优先使用返回值。只有完全无法确定工作空间时，才回退到 `https://dashscope.aliyuncs.com/compatible-mode/v1`。

保存登录前，插件会请求 `<Base URL>/models` 验证 Key 和工作空间是否匹配。

## 免费额度和模型

卡片在每个模型名称旁显示「用完即停：是 / 否 / 未知」。未知表示额度查询没有返回可识别的状态。点击「用完即停」后立即在后台为当前工作空间符合条件的免费模型开启该设置，无需确认。执行期间再次点击会被忽略，不会排队；稍后刷新卡片可查看结果。

额度来自 `bl usage free --all --output json`。CLI 返回的字段是 `quotaInitTotal`（总量）、`quotaTotal`（剩余）、`quotaStatus` 和 `quotaValidityPeriod`；插件同时兼容 `total` / `remaining` 等写法。只有同时满足以下条件的模型才会放进 Magpie：

- `quotaStatus` 为 `VALID`
- 剩余额度大于 0
- 未过期（`expires` / `quotaValidityPeriod`）
- 属于对话模型

以下模型会被过滤：

- 已用尽、已过期、已停用或状态不是 `VALID` 的模型
- 无法确认剩余额度的模型
- 图像生成、视频生成、语音、Embedding、Rerank 和 OCR 等非对话模型（`qwen3-vl` 这类视觉理解模型仍会保留）
- `*-realtime`：实时语音/多模态会话走 WebSocket
- `qwen-mt-uni`：翻译模型需要专用参数
- `decision-model`：不能通过 `/chat/completions` 调用

额度卡片和模型列表使用同一套过滤与去重逻辑，所以“有额度”数量和模型数量一致。同一个模型出现多行额度时只计一次，并优先采用仍有余额的那一行。

模型元数据（上下文长度等）通过 `<Base URL>/models` 读取。该接口每页最多 100 条，插件使用 `limit=100` 和 `after=<last_id>` 游标逐页读取，直到 `has_more` 为 `false`，最多 10 页。

登录失效或额度查询失败时，模型列表返回空，不会沿用上一次的旧列表。

## 排查

设置环境变量后重启 Magpie，可在标准错误输出中看到错误原因（不会打印完整 Key、Cookie 或 token）：

```powershell
$env:MAGPIE_BAILIAN_DEBUG = "1"
```

也可以在终端直接检查 CLI 状态：

```powershell
bl auth status --output json
bl usage free --all --output json
```

如果登录卡在“正在开始登录…”，先在终端确认 CLI 能运行：

```powershell
node "$HOME/.magpie/bailian-cli/node_modules/bailian-cli/dist/bailian.mjs" --version
```

输出版本号说明安装没问题，问题在 OAuth 流程；报 `EACCES` 或 `permission denied` 说明仍有旧的全局安装尝试，删掉 `~/.magpie/bailian-cli` 后重新点“开始安装”即可。

## 注意

- 免费额度仅限中国内地（`cn-beijing`）区域。
- 免费额度和模型可用性由阿里云控制，可能随时调整。
- 插件只把模型请求发往当前工作空间的 Base URL 同源地址，避免 API Key 被发送到其他域名。
- 登录凭据保存在 CLI 的配置目录中，不要把 `~/.bailian` 或 `BAILIAN_CONFIG_DIR` 指向的目录提交进仓库。
- 如果 CLI 接口变更，插件可能需要更新。
