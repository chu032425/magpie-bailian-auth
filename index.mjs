import { createHash, randomUUID } from "node:crypto"

const PROVIDER = "bailian"
const PROVIDER_NAME = "阿里百炼"
const SDK = "@ai-sdk/openai-compatible"
const ICON =
  "data:image/png;base64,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"
const CONSOLE_ORIGIN = "https://bailian.console.aliyun.com"
const CONSOLE_FREE_URL = `${CONSOLE_ORIGIN}/cn-beijing/costing-balance/free-quota`
const CONSOLE_KEY_URL = `${CONSOLE_ORIGIN}/cn-beijing/model/settings/api-key`
const GATEWAY = "https://bailian-cs.console.aliyun.com/data/api.json"
const DEFAULT_ENDPOINT = "dashscope.aliyuncs.com"
const DEFAULT_BASE_URL = `https://${DEFAULT_ENDPOINT}/compatible-mode/v1`
const LIST_KEYS_API = "zeldaEasy.bailian-dash-workspace.api-key.listApiKeys4Agent"
const GET_KEY_API = "zeldaEasy.bailian-dash-workspace.api-key.getApiKey4Agent"
const LIST_WORKSPACES_API = "zeldaEasy.bailian-dash-workspace.space.listWorkspaces4Agent"
const FREE_QUOTA_API = "zeldaEasy.bailian-commerce.freeTrial.queryFreeTierQuotaAsyn"
const KEEPALIVE_API = "zeldaEasy.bailian-commerce.freeTrial.queryFreeTierInterceptStatus"
const QUOTA_MODEL_TYPES = [
  { type: "Text", label: "文本" },
  { type: "Multimodal", label: "多模态" },
]
const QUOTA_POLL_INTERVAL = 500
const QUOTA_POLL_TIMEOUT = 12_000
const TIMEOUT = 20_000
const MAX_BODY = 2 * 1024 * 1024
const MAX_COOKIE = 64 * 1024
const KEYS_TTL = 5 * 60 * 1000
const QUOTA_TTL = 60 * 1000
const COOKIE_CHECK_INTERVAL = 30 * 60 * 1000
const KEEPALIVE_INTERVAL = 5 * 60 * 1000
const KEEPALIVE_FIRST_DELAY = 60 * 1000
const PAGE_SIZE = 100
const MAX_PAGES = 20
const CATALOG_PAGE_SIZE = 100
const CATALOG_MAX_PAGES = 10
const MAX_USAGE_ROWS = 20
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0"

const LOGIN_CODES = new Set([
  "ConsoleNeedLogin",
  "BailianGateway.Login.NotLogined",
  "BailianGateway.Login.Inconsistent",
  "BailianGateway.Login.Expired",
  "NotLogined",
  "LoginRequired",
  "Unauthorized",
])

class BailianError extends Error {
  constructor(message, options = {}) {
    super(message)
    this.name = "BailianError"
    this.status = options.status ?? 0
    this.code = options.code
    this.body = options.body
  }
}

function expired(message = "Cookie 已过期，请重新登录百炼控制台后粘贴新的 Cookie") {
  return Object.assign(new Error(message), { signIn: "expired" })
}

function text(value) {
  return typeof value === "string" ? value.trim() : ""
}

function finite(value) {
  const number = typeof value === "string" && value.trim() ? Number(value) : value
  return typeof number === "number" && Number.isFinite(number) ? number : null
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value))
}

function digest(value) {
  return createHash("sha256").update(String(value)).digest("hex")
}

function cleanCookie(raw) {
  let value = typeof raw === "string" ? raw.trim() : ""
  if (/^cookie\s*:/i.test(value)) value = value.replace(/^cookie\s*:/i, "").trim()
  if (!value) throw new BailianError("请粘贴已登录百炼控制台的 Cookie 请求头")
  if (!value.includes("=")) throw new BailianError("Cookie 格式无效：应包含 name=value")
  if (new TextEncoder().encode(value).byteLength > MAX_COOKIE) {
    throw new BailianError("Cookie 内容过大")
  }
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code > 0x7e) {
      throw new BailianError("Cookie 必须是单行可打印 ASCII，不能包含换行或控制字符")
    }
  }
  return value
}

function cleanKey(raw) {
  const value = typeof raw === "string" ? raw.trim().replace(/^Bearer\s+/i, "") : ""
  if (!value) throw new BailianError("请粘贴完整的百炼 API Key")
  if (value.length > 512 || /[\s\u0000-\u001f\u007f]/.test(value) || /[*•…]/.test(value)) {
    throw new BailianError("API Key 格式无效，请粘贴完整的 sk- 开头的 Key")
  }
  if (!/^sk-[A-Za-z0-9._-]{8,}$/.test(value)) {
    throw new BailianError("API Key 格式无效，应以 sk- 开头")
  }
  return value
}

function isMaskedKey(value) {
  const key = text(value)
  return !key || /[*•…]/.test(key) || key.length < 16
}

function maskKey(value) {
  const key = text(value)
  if (!key) return ""
  if (/[*•…]/.test(key)) return key
  if (key.length <= 12) return `${key.slice(0, 3)}****`
  return `${key.slice(0, 5)}****${key.slice(-4)}`
}

function combineSignals(signal) {
  const timeout = AbortSignal.timeout(TIMEOUT)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

function sleep(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(Object.assign(new Error("请求已取消"), { name: "AbortError" }))
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener?.("abort", onAbort)
      resolve()
    }, milliseconds)
    function onAbort() {
      clearTimeout(timer)
      reject(Object.assign(new Error("请求已取消"), { name: "AbortError" }))
    }
    signal?.addEventListener?.("abort", onAbort, { once: true })
  })
}

async function limitedText(response) {
  if (!response.body) return ""
  const reader = response.body.getReader()
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_BODY) {
        await reader.cancel().catch(() => {})
        throw new BailianError("百炼返回的响应过大")
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(size)
  let at = 0
  for (const chunk of chunks) {
    bytes.set(chunk, at)
    at += chunk.byteLength
  }
  return new TextDecoder().decode(bytes)
}

function setCookieHeaders(headers) {
  if (typeof headers.getSetCookie === "function") return headers.getSetCookie()
  const joined = headers.get("set-cookie") ?? ""
  if (!joined) return []
  return joined.split(/,(?=\s*[^;,\s]+=)/).map((value) => value.trim()).filter(Boolean)
}

function cookiePairs(header) {
  const pairs = new Map()
  for (const part of header.split(";")) {
    const item = part.trim()
    const at = item.indexOf("=")
    if (at <= 0) continue
    const name = item.slice(0, at).trim()
    const value = item.slice(at + 1).trim()
    if (!name || /[\u0000-\u001f\u007f]/.test(name + value)) continue
    pairs.set(name, value)
  }
  return pairs
}

function mergedCookie(header, replies, responseHost) {
  const pairs = cookiePairs(header)
  for (const reply of replies) {
    const first = reply.split(";", 1)[0]
    const at = first.indexOf("=")
    if (at <= 0) continue
    const name = first.slice(0, at).trim()
    const value = first.slice(at + 1).trim()
    if (!name || /[\u0000-\u001f\u007f]/.test(name + value)) continue

    const attrs = Object.fromEntries(
      reply
        .split(";")
        .slice(1)
        .map((part) => part.trim().split("=", 2))
        .filter(([key]) => key)
        .map(([key, attr = ""]) => [key.toLowerCase(), attr]),
    )
    const domain = (attrs.domain ?? "").replace(/^\./, "").toLowerCase()
    if (
      domain &&
      responseHost !== domain &&
      !responseHost.endsWith("." + domain) &&
      !domain.endsWith("." + responseHost)
    ) {
      continue
    }
    const gone = attrs["max-age"] === "0" || (attrs.expires && Date.parse(attrs.expires) <= Date.now())
    if (gone) pairs.delete(name)
    else pairs.set(name, value)
  }
  const value = [...pairs].map(([name, item]) => `${name}=${item}`).join("; ")
  if (new TextEncoder().encode(value).byteLength > MAX_COOKIE) {
    throw new BailianError("百炼更新后的 Cookie 过大")
  }
  return value
}

function looksLikeLoginPage(body) {
  const value = String(body ?? "")
  return /login\.aliyun\.com|passport\.aliyun\.com|account\.aliyun\.com\/login|<title>[^<]*登录/i.test(value)
}

function isLoginCode(value) {
  const code = text(value)
  return LOGIN_CODES.has(code) || /Login\.(?:NotLogined|Inconsistent|Expired)|ConsoleNeedLogin/i.test(code)
}

function isLoginError(error) {
  if (!error) return false
  if (error.signIn === "expired") return true
  if (error.status === 401 || error.status === 403) return true
  if (isLoginCode(error.code)) return true
  return /登录|login|not logged|未登录|session expired/i.test(String(error.message ?? ""))
}

function messageOf(json, fallback = "请求失败") {
  const values = [
    json?.message,
    json?.msg,
    json?.errorMsg,
    json?.error?.message,
    json?.data?.message,
    json?.data?.msg,
    json?.data?.errorMsg,
    json?.data?.error?.message,
    typeof json?.error === "string" ? json.error : "",
  ]
  return values.find((value) => typeof value === "string" && value.trim()) || fallback
}

function codeOf(json) {
  const value =
    json?.errorCode ??
    json?.code ??
    json?.data?.errorCode ??
    json?.data?.code ??
    json?.data?.dataV2?.data?.errorCode ??
    json?.data?.dataV2?.data?.code ??
    json?.data?.DataV2?.data?.errorCode ??
    json?.data?.DataV2?.data?.code
  return value == null || value === "" ? "" : String(value)
}

function dataV2Of(json) {
  return (
    json?.data?.data?.dataV2 ??
    json?.data?.data?.DataV2 ??
    json?.data?.dataV2 ??
    json?.data?.DataV2 ??
    null
  )
}

function gatewayFailure(json) {
  const dataV2 = dataV2Of(json)
  const ret = dataV2?.ret
  if (Array.isArray(ret) && ret.length) {
    const first = String(ret[0] ?? "")
    if (!first.startsWith("SUCCESS")) {
      const code = first.split("::")[0] || first
      const message = text(ret[1]) || first || "百炼网关返回了失败状态"
      if (isLoginCode(code) || isLoginCode(first) || /登录|login/i.test(message)) {
        return expired()
      }
      return new BailianError(message, { code, body: json })
    }
  }

  const payload = dataV2?.data ?? json?.data?.data ?? json?.data ?? json
  const code = codeOf(json) || codeOf(payload)
  const okCode = !code || code === "200" || code === "SUCCESS" || code === "success"
  if (code && !okCode) {
    if (isLoginCode(code)) return expired()
    return new BailianError(messageOf(payload, code), { code, body: json })
  }
  if (payload?.success === false) {
    if (isLoginCode(payload.errorCode) || isLoginCode(payload.code)) return expired()
    return new BailianError(messageOf(payload, "百炼网关返回了失败状态"), { code, body: json })
  }
  return null
}

function businessPayload(json) {
  const dataV2 = dataV2Of(json)
  const payload = dataV2?.data ?? json?.data?.data ?? json?.data ?? json
  if (!payload || typeof payload !== "object") {
    throw new BailianError("百炼返回了无法识别的数据")
  }
  if (payload.success === true && payload.data !== undefined) return payload.data
  if (payload.Data && typeof payload.Data === "object") return payload.Data
  return payload
}

function walk(root, visit, depth = 0) {
  if (root == null || depth > 8) return
  if (Array.isArray(root)) {
    visit(root)
    for (const item of root) walk(item, visit, depth + 1)
    return
  }
  if (typeof root !== "object") return
  visit(root)
  for (const value of Object.values(root)) {
    if (value && typeof value === "object") walk(value, visit, depth + 1)
  }
}

function findArray(root, predicate) {
  let found = null
  walk(root, (node) => {
    if (found || !Array.isArray(node)) return
    if (predicate(node)) found = node
  })
  return found
}

function findNumber(root, keys) {
  let found = null
  walk(root, (node) => {
    if (found != null || !node || typeof node !== "object" || Array.isArray(node)) return
    for (const key of keys) {
      const value = finite(node[key])
      if (value != null) {
        found = value
        return
      }
    }
  })
  return found
}

function findBoolean(root, keys) {
  let found = null
  walk(root, (node) => {
    if (found != null || !node || typeof node !== "object" || Array.isArray(node)) return
    for (const key of keys) {
      const value = node[key]
      if (typeof value === "boolean") {
        found = value
        return
      }
      const label = text(value).toLowerCase()
      if (label === "true" || label === "enabled" || label === "on") {
        found = true
        return
      }
      if (label === "false" || label === "disabled" || label === "off") {
        found = false
        return
      }
    }
  })
  return found
}

function firstText(node, keys) {
  for (const key of keys) {
    const raw = node?.[key]
    const value = text(raw) || (typeof raw === "number" && Number.isFinite(raw) ? String(raw) : "")
    if (value) return value
  }
  return ""
}

function firstNumber(node, keys) {
  for (const key of keys) {
    const value = finite(node?.[key])
    if (value != null) return value
  }
  return null
}

function firstDateText(node, keys) {
  for (const key of keys) {
    const raw = node?.[key]
    const value = text(raw) || (typeof raw === "number" && Number.isFinite(raw) ? String(raw) : "")
    if (value) return value
  }
  return ""
}

function parseJsonObject(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) return value
  const raw = text(value)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function keyItems(payload) {
  const array = findArray(
    payload,
    (items) =>
      items.some(
        (item) =>
          item &&
          typeof item === "object" &&
          (item.apikeyId != null ||
            item.apiKeyId != null ||
            item.apiKeyValue != null ||
            item.keyId != null ||
            item.id != null ||
            item.token != null),
      ) ||
      (items.length === 0 && (items === payload.apiKeys || items === payload.items)),
  )
  return Array.isArray(array) ? array : []
}

function workspaceItems(payload) {
  const array = findArray(payload, (items) =>
    items.some(
      (item) =>
        item &&
        typeof item === "object" &&
        (item.workspaceId != null || item.spaceId != null || item.endpoint != null || item.workspaceName != null),
    ),
  )
  return Array.isArray(array) ? array : []
}

function quotaItems(payload) {
  const nested = payload?.freeTierQuotas ?? payload?.data?.freeTierQuotas
  if (Array.isArray(nested)) return nested

  const array = findArray(payload, (items) => {
    if (!items.length) return false
    return items.some(
      (item) =>
        item &&
        typeof item === "object" &&
        (item.modelCode != null ||
          item.modelName != null ||
          item.model != null ||
          item.modelId != null ||
          item.freeTierQuotas != null),
    )
  })
  if (Array.isArray(array)) return array

  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const entries = Object.entries(payload).filter(([, value]) => value && typeof value === "object" && !Array.isArray(value))
    if (entries.length && entries.some(([name]) => /qwen|glm|kimi|deepseek|model/i.test(name))) {
      return entries.map(([name, value]) => ({ modelCode: name, ...value }))
    }
  }
  return []
}

function mapKey(item) {
  const ext = parseJsonObject(item?.extData)
  const id = String(
    item?.apikeyId ?? item?.apiKeyId ?? item?.keyId ?? item?.id ?? item?.tokenId ?? "",
  )
  const key = text(item?.apiKeyValue ?? item?.apiKey ?? item?.token ?? item?.key)
  return {
    id,
    key,
    masked: isMaskedKey(key),
    maskedKey: maskKey(text(item?.apiKeyMask ?? item?.maskedKey ?? key)),
    description: firstText(item, ["description", "desc", "name"]),
    workspaceId: String(
      item?.workspaceId ?? item?.workspace_id ?? item?.workspaceID ?? ext.workspaceId ?? "",
    ),
    workspaceName: text(
      ext.workspaceName ?? item?.workspaceName ?? item?.workspace_name ?? item?.workspaceNmae,
    ),
    alias: text(ext.alias),
    uid: text(item?.uid ?? item?.user_id ?? item?.userId),
    parentUid: text(item?.parentUid ?? item?.parent_uid),
    createTime: text(item?.createTime ?? item?.gmt_create ?? item?.gmtCreate),
    type: item?.type,
    blocked:
      item?.blocked === true ||
      item?.blocked === 1 ||
      item?.blocked === "1" ||
      item?.blocked === "Blocked",
    endpoint: firstText(item, ["endpoint", "workspaceEndpoint", "dashscopeEndpoint", "apiEndpoint"]) || text(ext.endpoint),
  }
}

function mapWorkspace(item) {
  return {
    workspaceId: String(item?.workspaceId ?? item?.workspace_id ?? item?.spaceId ?? item?.id ?? ""),
    workspaceName: firstText(item, ["workspaceName", "name", "agentName"]),
    endpoint:
      firstText(item, ["endpoint", "workspaceEndpoint", "dashscopeEndpoint", "apiEndpoint", "compatibleEndpoint"]) ||
      "",
    tenantId: String(item?.tenantId ?? ""),
  }
}

function parseDate(value, now) {
  if (value == null || value === "") return null
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null
  const number = finite(value)
  if (number != null && !(typeof value === "string" && /[-/]/.test(value))) {
    if (number > 1e12) return number
    if (number > 1e9) return number * 1000
    if (number > 1e8) return number * 1000
  }
  const raw = text(value)
  if (!raw) return null
  if (/^\d+$/.test(raw)) return parseDate(Number(raw), now)
  const parsed = Date.parse(raw.replace(/\//g, "-"))
  if (Number.isFinite(parsed)) return parsed
  return null
}

function pad(value) {
  return String(value).padStart(2, "0")
}

function formatDate(milliseconds) {
  const date = new Date(milliseconds)
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}`
}

function expiryText(value, now) {
  const at = parseDate(value, now)
  if (at == null) return ""
  const days = Math.ceil((at - now) / 86_400_000)
  return days >= 0 ? `${formatDate(at)} · 剩 ${days} 天` : `${formatDate(at)} · 已过期`
}

function trimZeros(value) {
  return value.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1")
}

function formatQuota(value) {
  const number = finite(value)
  if (number == null) return "?"
  if (number >= 1_000_000_000) return `${trimZeros((number / 1_000_000_000).toFixed(1))}B`
  if (number >= 1_000_000) return `${trimZeros((number / 1_000_000).toFixed(1))}M`
  if (number >= 1_000) return `${trimZeros((number / 1_000).toFixed(1))}K`
  return String(Math.round(number))
}

function rowRemaining(row) {
  const total = finite(row.total)
  const used = finite(row.used)
  const remaining = finite(row.remaining)
  if (remaining != null) return Math.max(0, remaining)
  if (total != null && used != null) return Math.max(0, total - used)
  return null
}

function isAvailableRow(row, now) {
  const status = text(row.status).toUpperCase()
  if (/^[A-Z_]+$/.test(status) && status !== "VALID") return false
  const remaining = rowRemaining(row)
  if (remaining == null || remaining <= 0) return false
  const expires = parseDate(row.expiresAt, now)
  if (expires != null && expires <= now) return false
  const label = `${row.status ?? ""} ${row.freeTierOnly ?? ""}`.toLowerCase()
  if (
    /用尽|过期|失效|不可用|无额度|没有额度|exhausted|used.?up|expired|disabled|停用|no.?quota|out.?of.?quota/.test(
      label,
    )
  ) {
    return false
  }
  return true
}

function quotaRows(payload, defaultType = "") {
  const items = quotaItems(payload)
  const rows = []
  const seen = new Set()
  for (const item of items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue
    const row = item
    const nested =
      [row.quota, row.usage, row.freeQuota, row.freeTier, row.balance, row.amount].find(
        (value) => value && typeof value === "object" && !Array.isArray(value),
      ) ?? null
    const id =
      firstText(row, ["model", "modelCode", "modelName", "modelId", "code", "name"]) ||
      (row.model && typeof row.model === "object"
        ? firstText(row.model, ["id", "modelCode", "modelName", "code", "name"])
        : "") ||
      (row.modelInfo && typeof row.modelInfo === "object"
        ? firstText(row.modelInfo, ["id", "modelCode", "modelName", "code", "name"])
        : "")
    if (!id || id === "__proto__" || seen.has(id)) continue
    seen.add(id)
    const total =
      firstNumber(row, [
        "totalQuota",
        "total",
        "quota",
        "totalTokens",
        "totalAmount",
        "totalCount",
        "totalNum",
        "freeQuota",
        "freeQuotaTotal",
        "totalFreeQuota",
      ]) ??
      firstNumber(nested, [
        "totalQuota",
        "total",
        "quota",
        "totalTokens",
        "totalAmount",
        "totalCount",
        "totalNum",
        "quotaTotal",
        "quotaInitTotal",
        "limit",
        "capacity",
      ])
    const used =
      firstNumber(row, [
        "usedQuota",
        "used",
        "usedTokens",
        "usedAmount",
        "usedCount",
        "usedNum",
        "quotaUsed",
        "consumed",
        "consumedQuota",
        "usage",
        "usageQuota",
      ]) ??
      firstNumber(nested, [
        "usedQuota",
        "used",
        "usedTokens",
        "usedAmount",
        "usedCount",
        "usedNum",
        "quotaUsed",
        "consumed",
        "consumedQuota",
        "usage",
        "usageQuota",
      ])
    const remaining =
      firstNumber(row, [
        "remainingQuota",
        "remaining",
        "remain",
        "quotaTotal",
        "leftQuota",
        "left",
        "remainingTokens",
        "remainQuota",
        "surplusQuota",
        "balance",
        "availableQuota",
        "available",
        "availableAmount",
        "availableTokens",
        "quotaRemaining",
        "remainAmount",
        "remainTokens",
        "leftAmount",
        "leftTokens",
        "freeQuotaRemaining",
        "remainingAmount",
        "remainingCount",
        "remainCount",
        "leftCount",
        "surplus",
        "surplusAmount",
      ]) ??
      firstNumber(nested, [
        "remainingQuota",
        "remaining",
        "remain",
        "leftQuota",
        "left",
        "remainingTokens",
        "remainQuota",
        "surplusQuota",
        "balance",
        "availableQuota",
        "available",
        "availableAmount",
        "availableTokens",
        "quotaRemaining",
        "remainAmount",
        "remainTokens",
        "leftAmount",
        "leftTokens",
        "freeQuotaRemaining",
        "remainingAmount",
        "remainingCount",
        "remainCount",
        "leftCount",
        "surplus",
        "surplusAmount",
      ])
    rows.push({
      modelCode: id,
      modelType:
        firstText(row, ["modelType", "type", "category", "modelCategory", "modelTypeName"]) ||
        defaultType,
      total,
      used,
      remaining,
      expiresAt: firstDateText(row, [
        "quotaValidityPeriod",
        "expireTime",
        "expiresAt",
        "endTime",
        "expirationTime",
        "expireDate",
        "endDate",
        "expireAt",
        "deadline",
        "validUntil",
        "validTo",
        "gmtExpire",
      ]),
      status: firstText(row, ["quotaStatus", "status", "state", "statusName", "statusDesc", "freeTierStatus"]),
      freeTierOnly:
        row.freeTierOnly === true
          ? "true"
          : row.freeTierOnly === false
            ? "false"
            : firstText(row, ["freeTierOnly", "freeTierOnlyStatus", "stopWhenExhausted", "quotaStop"]),
    })
  }
  return rows
}

function quotaSummary(payload) {
  const overview = payload?.freeTierQuotaOverview ?? payload?.data?.freeTierQuotaOverview
  if (overview && typeof overview === "object") {
    const withQuota =
      finite(overview.modelsWithQuotaAbove50Percent) != null ||
      finite(overview.modelsWithQuotaBetween20And50Percent) != null ||
      finite(overview.modelsWithQuotaBetween0And20Percent) != null
        ? (finite(overview.modelsWithQuotaAbove50Percent) ?? 0) +
          (finite(overview.modelsWithQuotaBetween20And50Percent) ?? 0) +
          (finite(overview.modelsWithQuotaBetween0And20Percent) ?? 0)
        : null
    return {
      totalModels: withQuota,
      exhaustedModels: finite(overview.modelsWithZeroQuota),
      over50: finite(overview.modelsWithQuotaAbove50Percent),
      over80: finite(overview.modelsWithQuotaBetween0And20Percent),
    }
  }
  return {
    totalModels: findNumber(payload, ["totalModels", "freeModelCount", "totalModelCount"]),
    exhaustedModels: findNumber(payload, [
      "exhaustedModels",
      "expiredModels",
      "usedUpModels",
      "exhaustedModelCount",
      "exhaustedCount",
    ]),
    over50: findNumber(payload, ["over50", "over50Models", "usageOver50Count"]),
    over80: findNumber(payload, ["over80", "over80Models", "usageOver80Count"]),
  }
}

function endpointOrigin(endpoint) {
  const raw = text(endpoint)
  if (!raw) return DEFAULT_ENDPOINT
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return url.host
  } catch {
    return DEFAULT_ENDPOINT
  }
}

function baseURLFromEndpoint(endpoint) {
  const raw = text(endpoint)
  if (!raw) return DEFAULT_BASE_URL
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    if (url.pathname.includes("/compatible-mode/")) {
      return `${url.origin}${url.pathname.replace(/\/+$/, "")}`
    }
    return `${url.origin}/compatible-mode/v1`
  } catch {
    return DEFAULT_BASE_URL
  }
}

function anthropicURLFromEndpoint(endpoint) {
  const raw = text(endpoint)
  if (!raw) return `https://${DEFAULT_ENDPOINT}/apps/anthropic`
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return `${url.origin}/apps/anthropic`
  } catch {
    return `https://${DEFAULT_ENDPOINT}/apps/anthropic`
  }
}

function prettyModelName(id) {
  const special = {
    "qwen4-max": "Qwen4 Max",
    "qwen4-35b-a3b": "Qwen4 35B A3B",
    "glm-5.4": "GLM-5.4",
    "glm-5.3": "GLM-5.3",
    "kimi-k3.1-pro": "Kimi K3.1 Pro",
    "deepseek-v4.1-flash": "DeepSeek V4.1 Flash",
    "deepseek-v4.1-flash-1017": "DeepSeek V4.1 Flash 1017",
    "qwen-mt-uni": "Qwen MT Uni",
    "decision-model": "Decision Model",
  }
  if (special[id]) return special[id]
  return id
    .replace(/[-_.]+/g, " ")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
    .trim()
}

const MODEL_INFO = {
  "qwen4-max": { context: 1_000_000, output: 262_144, image: true },
  "qwen4-35b-a3b": { context: 1_000_000, output: 65_536, image: true },
  "qwen3.7-plus": { context: 1_000_000, output: 65_536, image: true },
  "qwen3.7-max": { context: 1_000_000, output: 65_536 },
  "glm-5.4": { context: 1_000_000, output: 131_072, image: true },
  "glm-5.3": { context: 1_000_000, output: 131_072 },
  "kimi-k3.1-pro": { context: 256_000, output: 32_000, image: true },
  "deepseek-v4.1-flash": { context: 384_000, output: 384_000, image: true },
  "deepseek-v4.1-flash-1017": { context: 384_000, output: 384_000, image: true },
  "qwen-mt-uni": { context: 128_000, output: 8_192 },
  "decision-model": { context: 128_000, output: 8_192 },
}

function makeModel(id, row, baseURL, catalog) {
  const known = MODEL_INFO[id] ?? {}
  const image =
    known.image === true ||
    /(vl|vision|glm|qwen4|qwen3\.7-plus|kimi)/i.test(id) ||
    /多模态/i.test(row.modelType)
  const reasoning = !/mt-uni|decision-model/i.test(id)
  return {
    id,
    name: text(catalog?.name) || prettyModelName(id),
    api: { id, url: baseURL, npm: SDK },
    limit: {
      context: finite(catalog?.context_length) ?? known.context ?? 256_000,
      output: known.output ?? 32_000,
    },
    capabilities: {
      temperature: true,
      reasoning,
      attachment: image,
      toolcall: true,
      input: { text: true, image, audio: false, video: false, pdf: false },
      output: { text: true, image: false, audio: false, video: false, pdf: false },
      interleaved: false,
    },
    cost: { input: 0, output: 0, cache: { read: 0, write: 0 } },
    variants: {},
    options: {},
    headers: {},
    status: "active",
    release_date: "",
    free: true,
  }
}

function failureMessage(error) {
  if (error?.name === "AbortError") return "请求已取消"
  if (isLoginError(error)) return "Cookie 已过期，请重新登录百炼控制台后粘贴新的 Cookie"
  return text(error?.message) || "请求失败"
}

function debugLog(scope, error) {
  if (!process.env.MAGPIE_BAILIAN_DEBUG) return
  const detail = error?.stack ?? error?.message ?? String(error)
  console.error(`[bailian] ${scope}: ${detail}`)
}

function accountLabel(key, workspaceName) {
  return [key.description, key.alias, workspaceName, key.maskedKey].filter(Boolean).join(" · ") || `百炼 API Key ${key.id}`
}

export async function BailianAuthPlugin({ client, magpie } = {}, options = {}) {
  const fetchImpl = typeof options.fetch === "function" ? options.fetch : (...args) => globalThis.fetch(...args)
  const now = typeof options.now === "function" ? options.now : () => Date.now()
  const keepaliveInterval = Number.isFinite(options.keepaliveInterval)
    ? Math.max(1, options.keepaliveInterval)
    : KEEPALIVE_INTERVAL
  const keepaliveFirstDelay = Number.isFinite(options.keepaliveFirstDelay)
    ? Math.max(0, options.keepaliveFirstDelay)
    : KEEPALIVE_FIRST_DELAY
  const keysCache = new Map()
  const workspacesCache = new Map()
  const quotaCache = new Map()

  function cornerstoneParam(referer, extra = {}) {
    return {
      feTraceId: randomUUID(),
      feURL: referer,
      protocol: "V2",
      console: "ONE_CONSOLE",
      productCode: "sfm_bailian",
      domain: "bailian.console.aliyun.com",
      consoleSite: "domestic",
      xsp_lang: "zh_CN",
      ...extra,
    }
  }

  async function gateway(api, data, cookie, signal, referer = CONSOLE_KEY_URL) {
    const params = {
      Api: api,
      V: "1.0",
      Data: {
        ...data,
        cornerstoneParam: cornerstoneParam(referer, data?.cornerstoneParam),
      },
    }
    const body = new URLSearchParams({
      params: JSON.stringify(params),
      region: "cn-beijing",
    })
    const url = new URL(GATEWAY)
    url.search = new URLSearchParams({
      action: "BroadScopeAspnGateway",
      product: "sfm_bailian",
      api,
      _v: "",
    }).toString()

    let response
    try {
      response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Cookie: cookie,
          Origin: CONSOLE_ORIGIN,
          Referer: referer,
          Accept: "application/json, text/plain, */*",
          "User-Agent": USER_AGENT,
        },
        body,
        redirect: "manual",
        signal: combineSignals(signal),
      })
    } catch (error) {
      if (signal?.aborted || error?.name === "AbortError") throw error
      throw new BailianError(`无法连接百炼控制台：${error?.message ?? error}`)
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location") ?? ""
      if (/login|signin|account\.aliyun|passport/i.test(location)) throw expired()
      throw new BailianError(`百炼控制台返回了重定向（HTTP ${response.status}）`, { status: response.status })
    }
    if (response.status === 401 || response.status === 403) throw expired()

    const raw = await limitedText(response)
    if (!raw.trim()) throw new BailianError(`百炼控制台返回了空响应（HTTP ${response.status}）`, { status: response.status })
    if (raw.trimStart().startsWith("<")) {
      if (looksLikeLoginPage(raw)) throw expired()
      throw new BailianError("百炼控制台返回了 HTML 而不是 JSON", { status: response.status })
    }
    let json
    try {
      json = JSON.parse(raw)
    } catch {
      throw new BailianError("百炼控制台返回了无效 JSON", { status: response.status })
    }
    const failure = gatewayFailure(json)
    if (failure) throw failure
    if (!response.ok) {
      throw new BailianError(messageOf(json, `百炼控制台 HTTP ${response.status}`), {
        status: response.status,
        body: json,
      })
    }
    return businessPayload(json)
  }

  async function listKeys(cookie, signal) {
    const items = []
    const seen = new Set()
    let total = null
    for (let page = 1; page <= MAX_PAGES; page++) {
      let payload
      try {
        payload = await gateway(
          LIST_KEYS_API,
          { reqDTO: { pageNo: page, pageSize: PAGE_SIZE } },
          cookie,
          signal,
          CONSOLE_KEY_URL,
        )
      } catch (error) {
        if (page > 1 || isLoginError(error)) throw error
        payload = await gateway(
          LIST_KEYS_API,
          { pageNo: page, pageSize: PAGE_SIZE },
          cookie,
          signal,
          CONSOLE_KEY_URL,
        )
      }
      const batch = keyItems(payload)
      if (!batch.length) break
      let added = 0
      for (const item of batch) {
        const key = mapKey(item)
        if (!key.id || seen.has(key.id)) continue
        seen.add(key.id)
        items.push(key)
        added++
      }
      total ??= findNumber(payload, ["totalCount", "total"])
      if (total != null && items.length >= total) break
      if (!added) break
    }
    return items
  }

  async function listWorkspaces(cookie, signal) {
    const payload = await gateway(
      LIST_WORKSPACES_API,
      {
        pageNo: 1,
        pageSize: 999,
        cornerstoneParam: { switchAgent: undefined, switchUserType: 3 },
      },
      cookie,
      signal,
      CONSOLE_KEY_URL,
    )
    return workspaceItems(payload).map(mapWorkspace).filter((item) => item.workspaceId || item.endpoint)
  }

  async function getKeyDetail(cookie, keyId, signal) {
    try {
      for (const data of [
        { reqDTO: { apiKeyId: keyId } },
        { apiKeyId: keyId },
        { reqDTO: { id: keyId } },
        { id: keyId },
      ]) {
        const payload = await gateway(GET_KEY_API, data, cookie, signal, CONSOLE_KEY_URL)
        const item = keyItems(payload)[0]
        if (item) return mapKey(item)
      }
      return null
    } catch (error) {
      if (isLoginError(error)) throw error
      return null
    }
  }

  async function getKeys(cookie, signal, force = false) {
    const cacheKey = digest(cookie)
    const hit = keysCache.get(cacheKey)
    if (!force && hit && now() - hit.at < KEYS_TTL) return hit.value
    const value = await listKeys(cookie, signal)
    keysCache.set(cacheKey, { at: now(), value })
    return value
  }

  async function getWorkspaces(cookie, signal, force = false) {
    const cacheKey = digest(cookie)
    const hit = workspacesCache.get(cacheKey)
    if (!force && hit && now() - hit.at < KEYS_TTL) return hit.value
    const value = await listWorkspaces(cookie, signal)
    workspacesCache.set(cacheKey, { at: now(), value })
    return value
  }

  async function refreshCookie(auth, signal) {
    const cookie = cleanCookie(auth?.metadata?.cookie)
    let response
    try {
      response = await fetchImpl(CONSOLE_FREE_URL, {
        method: "GET",
        headers: {
          Cookie: cookie,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "User-Agent": USER_AGENT,
        },
        redirect: "manual",
        signal: combineSignals(signal),
      })
    } catch (error) {
      if (signal?.aborted || error?.name === "AbortError") throw error
      throw new BailianError(`无法连接百炼控制台：${error?.message ?? error}`)
    }

    const location = response.headers.get("location") ?? ""
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (/login|signin|account\.aliyun|passport/i.test(location)) throw expired()
      throw new BailianError(`百炼控制台返回了重定向（HTTP ${response.status}）`, { status: response.status })
    }
    if (response.status === 401 || response.status === 403) throw expired()
    if (!response.ok) {
      throw new BailianError(`刷新 Cookie 失败（HTTP ${response.status}）`, { status: response.status })
    }

    const body = await limitedText(response)
    if (looksLikeLoginPage(body)) throw expired()
    const host = new URL(CONSOLE_FREE_URL).hostname
    const next = mergedCookie(cookie, setCookieHeaders(response.headers), host)
    return { cookie: next, changed: next !== cookie }
  }

  async function saveCookie(current, cookie) {
    const checkedAt = new Date(now()).toISOString()
    const changed = cookie !== current?.metadata?.cookie
    const metadata = {
      ...(current?.metadata ?? {}),
      cookie,
      cookieCheckedAt: checkedAt,
      ...(changed ? { cookieUpdatedAt: checkedAt } : {}),
    }
    const next = { ...(current ?? {}), metadata }
    const set = client?.auth?.set
    if (typeof set !== "function") return next

    const write = async (stored) => {
      const base = stored && stored.type === "api" ? stored : current
      if (base?.metadata?.cookie && base.metadata.cookie !== current?.metadata?.cookie) return
      await set({
        path: { id: PROVIDER },
        body: {
          ...base,
          metadata: { ...(base?.metadata ?? {}), ...metadata },
        },
      })
    }

    try {
      if (typeof client?.auth?.lock === "function") {
        await client.auth.lock({ path: { id: PROVIDER } }, write)
      } else {
        await write(current)
      }
    } catch {
      // A failed write must not make the request that already succeeded fail.
    }
    return next
  }

  async function maybeRefresh(auth, signal) {
    if (!auth?.metadata?.cookie) throw expired()
    const last = parseDate(auth.metadata.cookieCheckedAt ?? auth.metadata.cookieUpdatedAt, now()) ?? 0
    if (now() - last < COOKIE_CHECK_INTERVAL) return auth
    try {
      const result = await refreshCookie(auth, signal)
      return await saveCookie(auth, result.cookie)
    } catch (error) {
      if (isLoginError(error)) throw expired()
      return auth
    }
  }

  async function withCookie(auth, signal, fn) {
    let current = await maybeRefresh(auth, signal)
    try {
      return { auth: current, value: await fn(current.metadata.cookie, current) }
    } catch (error) {
      if (!isLoginError(error)) throw error
      let refreshed
      try {
        refreshed = await refreshCookie(current, signal)
      } catch (refreshError) {
        if (isLoginError(refreshError)) throw expired()
        throw expired()
      }
      if (!refreshed.changed) throw expired()
      current = await saveCookie(current, refreshed.cookie)
      try {
        return { auth: current, value: await fn(current.metadata.cookie, current) }
      } catch (retryError) {
        if (isLoginError(retryError)) throw expired()
        throw retryError
      }
    }
  }

  const keepalive = {
    timer: null,
    running: false,
    warned: false,
    started: false,
    lastAt: 0,
    lastOk: null,
    failures: 0,
  }

  function keepaliveEnabled() {
    const option = magpie?.option ?? client?.magpie?.option
    if (typeof option !== "function") return true
    try {
      return option(PROVIDER, "cookie_keepalive") !== false
    } catch {
      return true
    }
  }

  async function keepaliveTick() {
    if (keepalive.running || !keepaliveEnabled()) return
    const lock = client?.auth?.lock
    if (typeof lock !== "function") return
    keepalive.running = true
    try {
      await lock({ path: { id: PROVIDER } }, async (stored) => {
        const cookie = text(stored?.metadata?.cookie)
        if (!cookie || stored?.type !== "api") {
          keepalive.warned = false
          return
        }
        try {
          await gateway(KEEPALIVE_API, {}, cookie, undefined, CONSOLE_FREE_URL)
          keepalive.lastOk = true
          keepalive.failures = 0
          keepalive.warned = false
          debugLog("keepalive", "ok")
        } catch (error) {
          if (isLoginError(error)) {
            keepalive.lastOk = false
            if (!keepalive.warned) {
              keepalive.warned = true
              debugLog("keepalive", error)
            }
            return
          }
          keepalive.failures += 1
          debugLog("keepalive", error)
        }
      })
    } catch (error) {
      debugLog("keepalive.lock", error)
    } finally {
      keepalive.lastAt = now()
      keepalive.running = false
    }
  }

  function scheduleKeepalive(delay = keepaliveInterval) {
    if (keepalive.timer) return
    keepalive.timer = setTimeout(() => {
      keepalive.timer = null
      void keepaliveTick().finally(() => scheduleKeepalive())
    }, delay)
    keepalive.timer.unref?.()
  }

  function startKeepalive() {
    if (keepalive.started) return
    keepalive.started = true
    scheduleKeepalive(keepaliveFirstDelay)
  }

  startKeepalive()

  async function queryQuotaTask(api, cookie, request, signal, referer = CONSOLE_FREE_URL) {
    let payload
    try {
      payload = await gateway(
        api,
        { queryFreeTierQuotaRequest: request },
        cookie,
        signal,
        referer,
      )
    } catch (error) {
      if (!isLoginError(error) && error?.body) {
        const body = error.body
        const ret = dataV2Of(body)?.ret
        if (Array.isArray(ret) && ret.length) {
          throw new BailianError(ret[0] ?? error.message, { code: ret[0], body })
        }
      }
      throw error
    }
    return payload
  }

  function taskIdOf(payload) {
    const direct = text(payload?.taskId)
    if (direct) return direct
    return text(
      payload?.data?.taskId ??
        payload?.data?.data?.taskId ??
        payload?.DataV2?.data?.data?.taskId,
    )
  }

  function pendingTaskId(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return ""
    const keys = Object.keys(payload).filter((key) => payload[key] != null && payload[key] !== "")
    if (keys.length !== 1 || keys[0] !== "taskId") return ""
    return taskIdOf(payload)
  }

  async function queryQuota(auth, signal) {
    const quota = await withCookie(auth, signal, async (cookie) => {
      return Promise.all(
        QUOTA_MODEL_TYPES.map(async ({ type, label }) => {
          const request = {
            modelType: type,
            needOverviewInfo: true,
            needFreeTierOnlyStatus: true,
            returnUnissuedModels: false,
          }
          let payload = await queryQuotaTask(FREE_QUOTA_API, cookie, request, signal)
          let taskId = pendingTaskId(payload)
          const started = Date.now()
          while (taskId) {
            if (Date.now() - started > QUOTA_POLL_TIMEOUT) {
              throw new BailianError("查询免费额度超时，请稍后重试")
            }
            await sleep(QUOTA_POLL_INTERVAL, signal)
            payload = await queryQuotaTask(
              FREE_QUOTA_API,
              cookie,
              { taskId, returnUnissuedModels: false },
              signal,
            )
            taskId = pendingTaskId(payload)
          }
          return { type, label, payload }
        }),
      )
    })
    return { auth: quota.auth, payloads: quota.value }
  }

  async function loadQuota(auth, signal) {
    const cacheKey = digest(auth?.metadata?.cookie ?? "")
    const hit = quotaCache.get(cacheKey)
    if (hit && now() - hit.at < QUOTA_TTL) return { auth, ...hit.value }

    const quota = await queryQuota(auth, signal)
    const payloads = Array.isArray(quota.payloads) ? quota.payloads : []
    const rows = []
    const seen = new Set()
    let totalModels = 0
    let exhaustedModels = 0
    let freeTierOnly = null
    for (const batch of payloads) {
      for (const row of quotaRows(batch.payload, batch.label)) {
        if (seen.has(row.modelCode)) continue
        seen.add(row.modelCode)
        rows.push(row)
      }
      const batchSummary = quotaSummary(batch.payload)
      totalModels += finite(batchSummary.totalModels) ?? 0
      exhaustedModels += finite(batchSummary.exhaustedModels) ?? 0
      freeTierOnly ??= findBoolean(batch.payload, [
        "freeTierOnly",
        "freeTierOnlyStatus",
        "stopWhenExhausted",
      ])
    }

    const value = {
      rows,
      summary: {
        totalModels,
        exhaustedModels,
      },
      freeTierOnly,
    }
    quotaCache.set(digest(quota.auth?.metadata?.cookie ?? ""), { at: now(), value })
    return { auth: quota.auth, ...value }
  }

  async function verifyApiKey(baseURL, apiKey, signal) {
    let response
    try {
      response = await fetchImpl(`${baseURL.replace(/\/+$/, "")}/models`, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        redirect: "error",
        signal: combineSignals(signal),
      })
    } catch (error) {
      if (signal?.aborted || error?.name === "AbortError") throw error
      throw new BailianError(`无法验证 API Key：${error?.message ?? error}`)
    }
    if (response.status === 401 || response.status === 403) {
      throw new BailianError("API Key 无效或已失效，请在百炼控制台重置 Key 后重新登录")
    }
    if (!response.ok) {
      throw new BailianError(`验证 API Key 失败（HTTP ${response.status}），请检查工作空间 Base URL`)
    }
    return true
  }

  async function listCatalog(baseURL, apiKey, signal) {
    const root = baseURL.replace(/\/+$/, "")
    const map = new Map()
    let after = ""
    for (let page = 0; page < CATALOG_MAX_PAGES; page++) {
      const query = new URLSearchParams({ limit: String(CATALOG_PAGE_SIZE) })
      if (after) query.set("after", after)
      let response
      try {
        response = await fetchImpl(`${root}/models?${query}`, {
          headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
          redirect: "error",
          signal: combineSignals(signal),
        })
      } catch (error) {
        if (signal?.aborted || error?.name === "AbortError") throw error
        return map.size ? map : null
      }
      if (response.status === 401 || response.status === 403) throw expired()
      if (!response.ok) return map.size ? map : null
      let json
      try {
        json = await response.json()
      } catch {
        return map.size ? map : null
      }
      const items = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : []
      for (const item of items) {
        const id = text(item?.id)
        if (id && !map.has(id)) map.set(id, item)
      }
      const next = text(json?.last_id)
      if (json?.has_more !== true || !next || next === after || !items.length) break
      after = next
    }
    return map
  }

  function usageCard(data, auth) {
    const rows = Array.isArray(data.rows) ? data.rows : []
    const available = rows.filter((row) => isAvailableRow(row, now()))
    const summary = data.summary ?? {}
    const exhaustedModels =
      summary.exhaustedModels ?? rows.filter((row) => !isAvailableRow(row, now())).length
    const availableCount = available.length
    const overview = [
      `有额度 ${availableCount} 个`,
      `用尽/过期 ${exhaustedModels} 个`,
      "仅限中国内地",
    ]
    if (data.freeTierOnly === true) overview.push("免费额度用完即停已开启")
    if (data.freeTierOnly === false) overview.push("免费额度用完即停未开启")

    const windows = [
      {
        name: "免费额度概览",
        used: null,
        amount: 0,
        unit: "个模型",
        display: overview.join(" · "),
        aside: true,
      },
    ]

    for (const row of available.slice(0, MAX_USAGE_ROWS)) {
      const remaining = rowRemaining(row)
      const total = finite(row.total)
      const used = finite(row.used)
      const spent = used ?? (total != null && remaining != null ? total - remaining : 0)
      const percent =
        total != null && total > 0
          ? clamp((spent / total) * 100)
          : null
      const pieces = []
      if (remaining != null && total != null) pieces.push(`剩 ${formatQuota(remaining)} / 共 ${formatQuota(total)}`)
      else if (remaining != null) pieces.push(`剩 ${formatQuota(remaining)}`)
      else if (total != null) pieces.push(`共 ${formatQuota(total)}`)
      const expiry = expiryText(row.expiresAt, now())
      if (expiry) pieces.push(`到期 ${expiry}`)
      if (row.freeTierOnly && !/false|off|disabled/i.test(row.freeTierOnly)) pieces.push("用完即停已开启")
      else if (row.status) pieces.push(row.status)
      windows.push({
        name: `${row.modelCode}${row.modelType ? ` · ${row.modelType}` : ""}`,
        used: percent,
        amount: used ?? 0,
        limit: total,
        unit: "额度",
        display: pieces.join(" · ") || "额度信息暂缺",
      })
    }

    if (available.length > MAX_USAGE_ROWS) {
      windows.push({
        name: "更多免费模型",
        used: null,
        amount: 0,
        unit: "个模型",
        display: `还有 ${available.length - MAX_USAGE_ROWS} 个有额度模型未展示`,
        aside: true,
      })
    }
    if (!available.length) {
      windows.push({
        name: "可用免费模型",
        used: null,
        amount: 0,
        unit: "个模型",
        display: "当前没有剩余免费额度，或额度已过期",
        aside: true,
      })
    }

    return {
      plan: "阿里百炼 · 免费额度",
      user: text(auth?.metadata?.name) || text(auth?.metadata?.email) || "阿里百炼",
      renew: "off",
      windows,
    }
  }

  async function resolveBaseURL(cookie, key, signal) {
    let endpoint = key.endpoint
    let workspaceName = key.workspaceName
    let workspaces = []
    try {
      workspaces = await getWorkspaces(cookie, signal)
    } catch (error) {
      if (isLoginError(error)) throw error
    }
    if (!endpoint && workspaces.length) {
      const match = workspaces.find((item) => item.workspaceId && item.workspaceId === key.workspaceId)
      if (match) {
        endpoint = match.endpoint
        workspaceName = workspaceName || match.workspaceName
      } else if (!key.workspaceId && workspaces.length === 1) {
        endpoint = workspaces[0].endpoint
        workspaceName = workspaceName || workspaces[0].workspaceName
      }
    }
    if (!endpoint) {
      const detail = await getKeyDetail(cookie, key.id, signal)
      if (detail) {
        endpoint = detail.endpoint
        workspaceName = workspaceName || detail.workspaceName
      }
    }
    if (!endpoint) {
      if (key.workspaceId && workspaces.length) {
        throw new BailianError("未能找到该 API Key 所属工作空间的 Base URL，请刷新百炼控制台后重试")
      }
      endpoint = DEFAULT_ENDPOINT
    }
    return {
      endpoint: endpointOrigin(endpoint),
      workspaceName,
      baseURL: baseURLFromEndpoint(endpoint),
      anthropicURL: anthropicURLFromEndpoint(endpoint),
    }
  }

  async function authorize(inputs, { signal } = {}) {
    try {
      const cookie = cleanCookie(inputs?.cookie)
      const keys = await getKeys(cookie, signal)
      const keyId = text(inputs?.keyId)
      if (!keyId) return { type: "failed", error: "请选择要使用的百炼 API Key" }
      let key = keys.find((item) => item.id === keyId)
      if (!key) {
        key = await getKeyDetail(cookie, keyId, signal)
      }
      if (!key) return { type: "failed", error: "选择的 API Key 已不存在，请重新登录" }

      const fullKey = key.masked ? cleanKey(inputs?.fullKey) : cleanKey(key.key)
      const resolved = await resolveBaseURL(cookie, key, signal)
      await verifyApiKey(resolved.baseURL, fullKey, signal)

      const label = accountLabel(key, resolved.workspaceName)
      const uid = `bailian:${key.id}`
      const stamp = new Date(now()).toISOString()
      return {
        type: "success",
        key: fullKey,
        accountId: label,
        uid,
        metadata: {
          cookie,
          cookieUpdatedAt: stamp,
          cookieCheckedAt: stamp,
          keyId: key.id,
          keyMasked: maskKey(fullKey),
          keyDescription: key.description,
          keyAlias: key.alias,
          workspaceId: key.workspaceId,
          workspaceName: resolved.workspaceName,
          endpoint: resolved.endpoint,
          baseURL: resolved.baseURL,
          anthropicURL: resolved.anthropicURL,
          uid,
          parentUid: key.parentUid,
          name: label,
          email: label,
        },
      }
    } catch (error) {
      if (isLoginError(error)) {
        return { type: "failed", error: "Cookie 已过期，请重新登录百炼控制台后粘贴新的 Cookie" }
      }
      return { type: "failed", error: failureMessage(error) }
    }
  }

  const method = {
    type: "api",
    keyless: true,
    label: "百炼控制台 Cookie",
    labels: { zh: "百炼控制台 Cookie", "zh-TW": "百煉控制台 Cookie" },
    async ask(inputs = {}) {
      if (!text(inputs.cookie)) {
        return {
          type: "password",
          key: "cookie",
          message:
            "登录百炼控制台后，按 F12 → Network → 刷新 → 任一同域请求 → Request Headers，复制 Cookie 整行",
          messages: {
            zh: "登录百炼控制台后，按 F12 → Network → 刷新 → 任一同域请求 → Request Headers，复制 Cookie 整行",
          },
          placeholder: "login_aliyunid_ticket=…; login_current_pk=…",
        }
      }

      const cookie = cleanCookie(inputs.cookie)
      let keys
      try {
        keys = await getKeys(cookie)
      } catch (error) {
        if (isLoginError(error)) throw expired()
        throw error
      }
      if (!keys.length) {
        throw new BailianError("没有找到 API Key，请先在百炼控制台创建 API Key 后再登录")
      }

      const keyId = text(inputs.keyId)
      if (!keyId) {
        return {
          type: "select",
          key: "keyId",
          message: "选择要使用的 API Key（不同工作空间的 Key 使用不同 Base URL）",
          messages: { zh: "选择要使用的 API Key（不同工作空间的 Key 使用不同 Base URL）" },
          options: keys.map((key) => ({
            value: key.id,
            label: accountLabel(key, key.workspaceName),
            hint: [
              key.workspaceId ? `空间 ${key.workspaceId}` : "",
              key.maskedKey ? `Key ${key.maskedKey}` : "",
              key.blocked ? "已禁用" : "",
            ]
              .filter(Boolean)
              .join(" · "),
          })),
        }
      }

      const key = keys.find((item) => item.id === keyId)
      if (!key) throw new BailianError("选择的 API Key 已不存在，请重新登录")
      if (key.masked && !text(inputs.fullKey)) {
        return {
          type: "password",
          key: "fullKey",
          message: `该 API Key 在控制台只显示脱敏值（${key.maskedKey || "已隐藏"}），请粘贴完整 Key。已有 Key 可在控制台点“重置”生成并复制新 Key。`,
          messages: {
            zh: `该 API Key 在控制台只显示脱敏值（${key.maskedKey || "已隐藏"}），请粘贴完整 Key。已有 Key 可在控制台点“重置”生成并复制新 Key。`,
          },
          placeholder: "sk-…",
        }
      }
      return null
    },
    authorize,
  }

  return {
    async config(cfg) {
      cfg.provider ??= {}
      const provider = cfg.provider[PROVIDER] ?? (cfg.provider[PROVIDER] = {})
      if (!provider.name) provider.name = PROVIDER_NAME
      if (!provider.npm) provider.npm = SDK
      if (!provider.api) provider.api = DEFAULT_BASE_URL
      if (!provider.website) provider.website = "https://bailian.console.aliyun.com/"
    },
    provider: {
      id: PROVIDER,
      async models(provider, { auth, signal } = {}) {
        if (!auth) return {}
        try {
          const data = await loadQuota(auth, signal)
          const baseURL = text(data.auth?.metadata?.baseURL) || DEFAULT_BASE_URL
          const apiKey = cleanKey(data.auth?.key)
          const catalog = await listCatalog(baseURL, apiKey, signal).catch((error) => {
            if (isLoginError(error)) throw error
            debugLog("listCatalog", error)
            return null
          })
          const models = {}
          for (const row of data.rows) {
            if (!isAvailableRow(row, now())) continue
            if (models[row.modelCode]) continue
            models[row.modelCode] = makeModel(row.modelCode, row, baseURL, catalog?.get(row.modelCode))
          }
          return models
        } catch (error) {
          if (isLoginError(error)) throw expired()
          debugLog("models", error)
          return {}
        }
      },
    },
    auth: {
      provider: PROVIDER,
      icon: ICON,
      maxConcurrency: 8,
      methods: [method],
      options: [
        {
          key: "cookie_keepalive",
          label: "保活 Cookie",
          description:
            "每 5 分钟用当前 Cookie 调一次百炼控制台的轻量接口，让登录会话在闲置时也不被回收。只对“滑动过期”有效，票据的绝对有效期到了仍需重新登录。",
          labels: {
            zh: "保活 Cookie",
            "zh-TW": "保活 Cookie",
          },
          descriptions: {
            zh: "每 5 分钟用当前 Cookie 调一次百炼控制台的轻量接口，让登录会话在闲置时也不被回收。只对“滑动过期”有效，票据的绝对有效期到了仍需重新登录。",
            "zh-TW": "每 5 分鐘用目前 Cookie 呼叫一次百煉控制台的輕量介面，讓登入工作階段在閒置時也不被回收。只對「滑動過期」有效，票據的絕對有效期到了仍需重新登入。",
          },
          default: true,
          placement: "top",
        },
      ],
      same(a, b) {
        if (!a || !b || a.type !== b.type) return false
        const aUid = text(a.metadata?.uid)
        const bUid = text(b.metadata?.uid)
        if (aUid && bUid) return aUid === bUid
        const aKeyId = text(a.metadata?.keyId)
        const bKeyId = text(b.metadata?.keyId)
        if (aKeyId && bKeyId) return aKeyId === bKeyId
        if (a.key && b.key) return a.key === b.key
        return undefined
      },
      async usage(getAuth, _provider, options = {}) {
        const auth = await getAuth()
        if (!auth) return { error: "未登录" }
        const signal = options?.signal
        try {
          const data = await loadQuota(auth, signal)
          return usageCard(data, data.auth ?? auth)
        } catch (error) {
          if (isLoginError(error)) {
            return {
              error: "Cookie 已过期，请重新登录百炼控制台后粘贴新的 Cookie",
              signIn: "expired",
              user: text(auth?.metadata?.name) || text(auth?.metadata?.email) || "阿里百炼",
            }
          }
          debugLog("usage", error)
          return {
            error: `查询免费额度失败：${failureMessage(error)}`,
            signIn: "kept",
            user: text(auth?.metadata?.name) || text(auth?.metadata?.email) || "阿里百炼",
          }
        }
      },
      async loader(getAuth) {
        const auth = await getAuth()
        if (!auth) return {}
        const baseURL = text(auth.metadata?.baseURL) || DEFAULT_BASE_URL
        const apiKey = cleanKey(auth.key)
        return {
          baseURL,
          apiKey,
          key: apiKey,
          async fetch(input, init) {
            const request = new Request(input, init)
            const url = new URL(request.url)
            if (url.origin !== new URL(baseURL).origin) {
              throw new Error("百炼请求仅允许发送到当前工作空间的 Base URL")
            }
            const headers = new Headers(request.headers)
            headers.set("authorization", `Bearer ${apiKey}`)
            const response = await fetchImpl(
              new Request(request, {
                headers,
                redirect: "error",
              }),
            )
            if (response.status === 401 || response.status === 403) {
              throw expired("百炼 API Key 无效或已失效，请重新登录")
            }
            return response
          },
        }
      },
    },
  }
}

export default { id: PROVIDER, server: BailianAuthPlugin }
