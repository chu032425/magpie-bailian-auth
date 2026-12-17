# 阿里百炼免费模型（Magpie 插件）

这个插件让 Magpie 使用阿里云百炼账号里的免费额度模型。

- 登录方式：阿里云 OAuth，由官方 `bailian-cli`（`bl`）完成并保存凭据
- 不需要 Cookie、AccessKey ID / Secret，也不需要手工填写 API Key
- 额度、API Key 创建和工作空间全部通过 CLI 完成
- 模型列表保留所有仍有免费额度的模型，包括对话、视觉、图像、视频、Embedding、Rerank、语音合成和语音识别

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

插件只提供一个登录入口：**「阿里云登录（自动创建 Key）」**。授权成功后直接创建一个新的百炼 API Key 并完成登录，不读取、不导入已有的 Key，也不会要求选择或手动输入 Key。

1. 在 Magpie 中选择百炼，点击登录。
2. 插件运行 `bl auth login --oauth --no-browser` 取得授权链接。
3. 桌面环境由 Magpie 打开系统浏览器，插件监听本机 `127.0.0.1:12345`；浏览器完成授权后自动回到 Magpie。
4. 插件保存阿里云授权，并在账号的默认业务空间自动创建一个新 Key，然后直接完成登录。

**Magpie 运行在容器中时**，入口会显示为「阿里云登录（容器内粘贴回调，自动创建 Key）」。插件不监听容器端口，也不启动容器里的浏览器；请在客户端浏览器完成授权后，把地址栏里的完整回调 URL 粘贴回 Magpie。授权完成后同样会自动创建 Key。

> 容器环境中的输入框可能显示「验证码」，这里实际要粘贴的是完整回调地址（含 `code` 和 `state`），不是验证码。

Windows 上由 Magpie 负责打开浏览器；如果回调端口不可用，插件会退回“粘贴完整回调 URL”的方式。macOS、Linux 和容器环境使用相同的登录与创建流程。

登录凭据由 `bailian-cli` 按账号分开保存：本机登录使用 `~/.bailian`（可用 `BAILIAN_CONFIG_DIR` 改写），每次登录会新建 `~/.magpie/bailian-accounts/<id>`，因此不会复用上一个账号的会话，多账号可以共存。CLI 会自行使用 OAuth refresh token 和临时 STS 续期，插件不保存 Cookie。

### 关于“自动刷新”

- OAuth 的续期由 CLI 负责，不需要插件每 5 分钟请求一次接口保活。
- `bl auth status` 只反映本地凭据，不会在线验证权限；真正的过期会在调用额度或 Key 接口时暴露。
- 登录过期后，重新走一次上面的 OAuth 流程即可。
- 容器或远程服务器没有浏览器时，插件打不开页面，会退回“粘贴回调 URL”的方式：在电脑或手机上完成授权，再把完整回调 URL 粘回来。这不是无人值守登录。

## API Key

插件每次登录都会创建一个新 Key，并直接使用创建响应中的一次性明文。不会重置已有 Key，也不会修改或导入其他 Key；新 Key 创建在账号的默认业务空间。完整 Key 只保存在 Magpie 的账号信息中，不写入日志。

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

以下模型仍会被过滤，因为它们无法使用免费额度：

- 已用尽、已过期、已停用或状态不是 `VALID` 的模型
- 无法确认剩余额度的模型

插件优先使用百炼官方模型目录（公开接口，与 `bl model list` 同源）返回的 `category`、`capabilities` 和 `inferenceMetadata` 判断模型类型。模型 ID 只用于把额度行和目录记录对应起来，插件不会根据模型 ID 或名称推断类型。目录未收录、请求失败或字段缺失时，才回退到额度接口的 `type`（兼容 `modelType`）。

官方目录的 `capabilities` 包括 `TG`、`Reasoning`、`VU`、`IG`、`VG`、`Multimodal-Omni`、`TTS`、`ASR`、`ME`、`TR`、`Realtime-Chatting` 等。插件据此写成 Magpie 能识别的输入/输出模态：

- 文本、视觉理解和多模态对话：输入按官方 `request_modality`，输出文本；视觉理解会声明图片/视频输入
- 图像生成：`output.image: true`、`output.text: false`
- 视频生成：`output.video: true`、`output.text: false`
- TTS：`output.audio: true`、`output.text: false`
- ASR：音频输入，不声明文本输出，避免进入对话列表
- Embedding 和 Rerank：输入按官方模态，不声明文本输出，Magpie 会用于向量检索或重排序
- `Realtime-Chatting` 等实时语音对话：文本和音频输入，文本和音频输出

额度卡片会显示官方类型（如“语音模型”“图像生成”“视频生成”“向量/重排”）。无法识别或官方目录不可用时，回退到 `usage free` 的 `type`；它的 `Vision` 粗分类同时包含视觉理解、图像生成和视频生成，因此回退时会同时声明文本、图像和视频输出，避免隐藏可生成模型。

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
