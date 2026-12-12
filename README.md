# 阿里百炼免费模型（Magpie 插件）

这个插件让 Magpie 使用阿里云百炼控制台里的免费额度模型。登录方式是粘贴百炼控制台的 Cookie，不需要另外填写 Magpie 的 API Key。

## 安装

```powershell
magpie plugin add C:\repos\magpie插件\bailian-auth
```

安装后重启 Magpie，或者执行：

```powershell
magpie plugin on bailian
```

## 登录

1. 在浏览器打开并登录 [阿里云百炼控制台](https://bailian.console.aliyun.com/cn-beijing/model/settings/api-key)。
2. 按 `F12` 打开开发者工具，切到 `Network`（网络）面板。
3. 刷新页面，点任意发往 `bailian.console.aliyun.com` 的请求。
4. 在 `Request Headers` 里找到 `Cookie:`，复制整行的值（不含 `Cookie:` 前缀也可以）。
5. 回到 Magpie，选择百炼，粘贴 Cookie。

插件会用 Cookie 调用控制台接口，读取你账号下的 API Key 和工作空间。Cookie 等同于登录凭据，请不要写进截图、日志或公开仓库。

## 选择 API Key

Cookie 验证成功后，插件会列出账号下所有 API Key。列表通常只显示前几位、星号和末几位的脱敏值，这是控制台本身的限制：

- 如果接口返回了完整 Key，插件会直接使用它。
- 如果只返回脱敏值，插件会再询问完整 Key。
- 完整 Key 只会在创建或重置时显示一次。已有 Key 可以在控制台的 API Key 页面点“重置”，生成并复制一个新 Key，再粘贴到 Magpie。

插件不会自动重置 Key，因为重置可能让已经使用旧 Key 的应用立即失效。

## Base URL 怎么拼接

插件读取所选 Key 所属工作空间的 `endpoint`，然后拼成：

- OpenAI 兼容接口：`https://<endpoint>/compatible-mode/v1`
- Anthropic 兼容接口：`https://<endpoint>/apps/anthropic`

如果工作空间没有返回 `endpoint`，会回退到 `https://dashscope.aliyuncs.com/compatible-mode/v1`。插件会先请求 `<Base URL>/models` 验证 Key，验证通过后才保存登录。

## 免费额度和模型

登录后，Magpie 的用量卡片会显示：

- 有额度的免费模型数量
- 已用尽或已过期的模型数量
- 每个模型的剩余额度、总量和到期日期
- 是否开启了“免费额度用完即停”

模型列表只展示**已确认剩余额度大于 0**、且属于文本/对话类的模型。以下模型都不会进入列表：

- 已用尽、已过期、已停用或状态为无额度的模型
- 无法从接口确认剩余额度、或只提供总量但没有剩余量的模型
- 图像、视频、语音、Embedding、Rerank 和 OCR 等非对话模型
- 专用接口模型：`*-realtime`（实时语音/多模态会话）走 WebSocket 协议，`qwen-mt-uni`（翻译）需要 `input.target_lang` 等专用参数，`decision-model` 不能通过 `/chat/completions` 调用，放进列表会直接调用失败

额度卡片里的“有额度”数量只统计能对话的模型，因此和模型列表的数量始终一致。

额度查询失败或未登录时，模型列表会直接为空，不会沿用上一次的旧列表。免费额度数据来自百炼控制台的 `queryFreeTierQuotaAsyn` 接口：插件会分别提交“文本”和“多模态”两类查询，拿到 `taskId` 后轮询到结果返回为止。状态不是 `VALID`、剩余额度为 0 或无法确认剩余额度的模型都会被过滤。

模型元数据（上下文长度等）通过 `<Base URL>/models` 获取，该接口每页最多 100 条，插件会用 `limit=100` 加 `after=<last_id>` 游标逐页读取，直到 `has_more` 为 `false`，最多 10 页。

## Cookie 保活

百炼控制台没有公开的 OAuth refresh token，登录态是 `account.aliyun.com` 在登录时下发的一组会话 Cookie，服务端按“最后一次活动时间”滑动计算过期。插件因此提供两种尽力而为的机制：

- **保活循环**：默认开启，每 5 分钟用当前 Cookie 调用一次控制台的轻量接口 `zeldaEasy.bailian-commerce.freeTrial.queryFreeTierInterceptStatus`（约 400 字节响应），让会话在闲置时也被视为活跃。可以在插件设置里用“保活 Cookie”开关关闭。
- **刷新重试**：每 30 分钟访问一次免费额度页面，合并响应里的 `Set-Cookie`；接口返回登录失效时，会先刷新 Cookie 再重试一次。

实测控制台接口不会下发新的登录票据，所以保活只能延长“闲置过期”，不能突破票据的绝对有效期。保活失败时插件只记录日志（`MAGPIE_BAILIAN_DEBUG=1` 时可见），不会改动已保存的登录信息。

票据真正过期后，Magpie 会提示重新登录。此时重复上面的登录步骤，粘贴新的 Cookie 即可。

## 注意

- 免费额度仅限中国内地（`cn-beijing`）区域。
- 免费额度和模型可用性由阿里云控制，可能随时调整。
- 插件只把请求发往当前工作空间的 Base URL 同源地址，避免把 API Key 发送到其他域名。
- 如果控制台接口变更，插件可能需要更新。
- 排查额度或模型获取失败时，可设置环境变量 `MAGPIE_BAILIAN_DEBUG=1` 启动 Magpie，插件会在标准错误输出里打印错误原因（不会包含 Cookie 或完整 Key）。

也可以在终端直接登录：

```powershell
magpie plugin login bailian
```
