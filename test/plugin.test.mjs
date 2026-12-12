import assert from "node:assert/strict"
import { afterEach, beforeEach, test } from "node:test"
import { BailianAuthPlugin } from "../index.mjs"

const realFetch = globalThis.fetch
const NOW = Date.parse("2026-12-12T00:00:00Z")
const COOKIE = "test-placeholder-0001"
const COOKIE_2 = "test-placeholder-0002-2; login_current_pk=fake-pk-2"
const FULL_KEY = "sk-test-0000000000000001"
const FULL_KEY_2 = "sk-test-placeholder-0003"
const MASKED_KEY = "sk-test-placeholder-0002"
const ENDPOINT = "llm-test.cn-beijing.maas.aliyuncs.com"

const API = {
  keys: "zeldaEasy.bailian-dash-workspace.api-key.listApiKeys4Agent",
  key: "zeldaEasy.bailian-dash-workspace.api-key.getApiKey4Agent",
  workspaces: "zeldaEasy.bailian-dash-workspace.space.listWorkspaces4Agent",
  quota: "zeldaEasy.bailian-commerce.freeTrial.queryFreeTierQuotaAsyn",
  keepalive: "zeldaEasy.bailian-commerce.freeTrial.queryFreeTierInterceptStatus",
}

let calls
let handlers
let saved
let current

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  })
}

function gateway(payload) {
  return json({
    data: {
      data: {
        DataV2: {
          ret: ["SUCCESS::"],
          data: { success: true, data: payload },
        },
      },
    },
  })
}

function gatewayLower(payload) {
  return json({
    code: "200",
    data: {
      dataV2: {
        ret: ["SUCCESS::接口调用成功"],
        data: {
          data: payload,
          success: true,
          failed: false,
        },
      },
      success: true,
      httpStatus: 200,
      errorCode: "",
      errorMsg: "",
    },
    httpStatusCode: "200",
    successResponse: true,
  })
}

function handler(api, fn) {
  handlers.set(api, fn)
}

function paramsOf(init) {
  return JSON.parse(new URLSearchParams(String(init.body)).get("params"))
}

function keyRow(extra = {}) {
  return {
    apikeyId: "900001",
    apiKeyValue: MASKED_KEY,
    workspaceId: "ws-1",
    description: "测试 Key",
    uid: "1234567890123456",
    parentUid: "1234567890123456",
    type: 1,
    blocked: false,
    ...extra,
  }
}

function workspaceRow(extra = {}) {
  return {
    workspaceId: "ws-1",
    workspaceName: "默认业务空间",
    endpoint: ENDPOINT,
    tenantId: "tenant-1",
    ...extra,
  }
}

function quotaPayload(rows, extra = {}) {
  return {
    totalModels: 2,
    exhaustedModels: 0,
    models: rows,
    ...extra,
  }
}

function baseRows() {
  return [
    {
      modelCode: "qwen4-max",
      modelType: "大语言模型",
      totalQuota: 1_000_000,
      usedQuota: 250_000,
      expireTime: "2027-01-31 23:59:59",
      status: "有效",
      freeTierOnly: true,
    },
    {
      modelCode: "deepseek-v4.1-flash",
      modelType: "大语言模型",
      totalQuota: 1_000_000,
      remainingQuota: 800_000,
      expireTime: 1_800_000_000_000,
      status: "有效",
      freeTierOnly: true,
    },
  ]
}

async function hooks(options = {}) {
  const { keepalive, ...rest } = options
  const client = {
    auth: {
      async set({ body }) {
        saved.push(body)
        return { data: true }
      },
      async lock(_opts, fn) {
        return fn(saved.at(-1) ?? current)
      },
    },
  }
  const magpie = {
    option(_provider, key) {
      if (key === "cookie_keepalive") return keepalive !== false
      return false
    },
  }
  return BailianAuthPlugin({ client, magpie }, { now: () => NOW, ...rest })
}

function standardRoutes() {
  handler(API.keys, () => gateway({ apiKeys: [keyRow()], totalCount: 1 }))
  handler(API.workspaces, () => gateway({ data: [workspaceRow()] }))
  handler(API.quota, () => gateway(quotaPayload(baseRows())))
  handler(API.key, () => gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY })] }))
}

beforeEach(() => {
  calls = []
  handlers = new Map()
  saved = []
  current = null
  standardRoutes()
  globalThis.fetch = async (input, init = {}) => {
    const request = input instanceof Request ? input : new Request(String(input), init)
    const url = new URL(request.url)
    calls.push({ url, init })
    if (url.pathname.endsWith("/models")) {
      const key = new Headers(request.headers).get("authorization")
      if (key === `Bearer ${FULL_KEY}` || key === `Bearer ${FULL_KEY_2}`) {
        if (url.searchParams.get("after") === "model-id-1") {
          return json({
            object: "list",
            data: [{ id: "glm-5.4", context_length: 262_144 }],
            first_id: "model-id-2",
            last_id: "model-id-2",
            has_more: false,
          })
        }
        return json({
          object: "list",
          data: [{ id: "qwen4-max", context_length: 131_072 }],
          first_id: "model-id-0",
          last_id: "model-id-1",
          has_more: true,
        })
      }
      return json({ error: "bad key" }, 401)
    }
    if (url.pathname === "/cn-beijing/costing-balance/free-quota") {
      return handlers.get("refresh")?.({ url, init }) ?? new Response("<html>ok</html>")
    }
    const api = url.searchParams.get("api")
    const fn = handlers.get(api)
    if (!fn) throw new Error(`unexpected API: ${api}`)
    return fn({ url, init, params: paramsOf(init) })
  }
})

afterEach(() => {
  globalThis.fetch = realFetch
})

test("asks for a cookie, then a key, then the full key when the API returns a masked value", async () => {
  const { auth } = await hooks()
  const method = auth.methods[0]

  const cookiePrompt = await method.ask({})
  assert.equal(cookiePrompt.type, "password")
  assert.equal(cookiePrompt.key, "cookie")

  const keyPrompt = await method.ask({ cookie: COOKIE })
  assert.equal(keyPrompt.type, "select")
  assert.equal(keyPrompt.key, "keyId")
  assert.equal(keyPrompt.options.length, 1)
  assert.equal(keyPrompt.options[0].value, "900001")

  const fullKeyPrompt = await method.ask({ cookie: COOKIE, keyId: "900001" })
  assert.equal(fullKeyPrompt.type, "password")
  assert.equal(fullKeyPrompt.key, "fullKey")

  const done = await method.ask({ cookie: COOKIE, keyId: "900001", fullKey: FULL_KEY })
  assert.equal(done, null)
})

test("reads the console's lowercase dataV2 key list shape", async () => {
  handler(API.keys, () =>
    gatewayLower({
      total: 1,
      last_id: 900001,
      page_no: 1,
      items: [
        {
          gmt_create: "2026-01-23 22:33:32",
          gmt_expire: "7022-09-29 22:33:32",
          description: "测试 Key",
          type: 0,
          token: FULL_KEY,
          workspace_id: "test-placeholder-0005",
          deleted: 0,
          blocked: 0,
          user_id: "1234567890123456",
          id: 900001,
          key: "sk-3****b69a",
          workspace_name: "默认业务空间",
        },
      ],
      page_size: 10,
    }),
  )
  handler(API.workspaces, () =>
    gatewayLower({
      data: [
        {
          workspaceId: "test-placeholder-0005",
          workspaceName: "默认业务空间",
          endpoint: ENDPOINT,
          tenantId: "tenant-1",
        },
      ],
    }),
  )
  const { auth } = await hooks()
  const prompt = await auth.methods[0].ask({ cookie: COOKIE })

  assert.equal(prompt.type, "select")
  assert.equal(prompt.options[0].value, "900001")
  assert.match(prompt.options[0].label, /测试 Key/)
  assert.match(prompt.options[0].label, /默认业务空间/)

  const result = await auth.methods[0].authorize({ cookie: COOKIE, keyId: "900001" })
  assert.equal(result.type, "success")
  assert.equal(result.key, FULL_KEY)
  assert.equal(result.metadata.workspaceId, "test-placeholder-0005")
  assert.equal(result.metadata.workspaceName, "默认业务空间")
})

test("does not ask for a full key when the API returns one", async () => {
  handler(API.keys, () => gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY })], totalCount: 1 }))
  const { auth } = await hooks()
  const done = await auth.methods[0].ask({ cookie: COOKIE, keyId: "900001" })
  assert.equal(done, null)
})

test("rejects an invalid cookie and a masked key without a full key", async () => {
  const { auth } = await hooks()
  const method = auth.methods[0]

  await assert.rejects(() => method.ask({ cookie: "no-equals-sign" }), /Cookie 格式无效/)

  const result = await method.authorize({ cookie: COOKIE, keyId: "900001" })
  assert.equal(result.type, "failed")
  assert.match(result.error, /API Key/)
})

test("authorizes with the workspace endpoint and verifies the key", async () => {
  handler(API.keys, () => gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY })], totalCount: 1 }))
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ cookie: COOKIE, keyId: "900001" })

  assert.equal(result.type, "success")
  assert.equal(result.key, FULL_KEY)
  assert.equal(result.metadata.baseURL, `https://${ENDPOINT}/compatible-mode/v1`)
  assert.equal(result.metadata.anthropicURL, `https://${ENDPOINT}/apps/anthropic`)
  assert.equal(result.metadata.keyId, "900001")
  assert.equal(result.metadata.workspaceName, "默认业务空间")
  assert.ok(calls.some((call) => call.url.href === `https://${ENDPOINT}/compatible-mode/v1/models`))
})

test("uses a full key from the key list without asking for another one", async () => {
  handler(API.keys, () => gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY_2 })], totalCount: 1 }))
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ cookie: COOKIE, keyId: "900001" })

  assert.equal(result.type, "success")
  assert.equal(result.key, FULL_KEY_2)
  assert.equal(result.metadata.keyMasked, "sk-ex****0002")
})

test("keeps the default endpoint when the workspace has no endpoint", async () => {
  handler(API.keys, () => gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY, workspaceId: "" })], totalCount: 1 }))
  handler(API.workspaces, () => gateway({ data: [] }))
  handler(API.key, () => gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY, workspaceId: "" })] }))
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ cookie: COOKIE, keyId: "900001" })

  assert.equal(result.type, "success")
  assert.equal(result.metadata.baseURL, "https://dashscope.aliyuncs.com/compatible-mode/v1")
  assert.equal(result.metadata.anthropicURL, "https://dashscope.aliyuncs.com/apps/anthropic")
})

test("parses nested DataV2 quota responses and ignores gateway status strings", async () => {
  const rows = baseRows()
  handler(API.quota, () =>
    gateway({
      data: {
        totalModels: 2,
        exhaustedModels: 0,
        models: rows,
      },
    }),
  )
  const { auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
      name: "测试 Key",
    },
  }
  const usage = await auth.usage(async () => account)

  assert.equal(usage.plan, "阿里百炼 · 免费额度")
  assert.equal(usage.windows[0].display, "有额度 2 个 · 用尽/过期 0 个 · 仅限中国内地 · 免费额度用完即停已开启")
  assert.equal(usage.windows[1].name, "qwen4-max · 大语言模型")
  assert.equal(usage.windows[1].unit, "额度")
  assert.match(usage.windows[1].display, /剩 750K \/ 共 1M/)
  assert.equal(usage.windows[2].unit, "额度")
  assert.match(usage.windows[2].display, /剩 800K/)
  assert.match(usage.windows[2].display, /到期 2027\/01\/15/)
})

test("lists every model with balance and filters exhausted or expired rows", async () => {
  handler(API.quota, () =>
    gateway(
      quotaPayload([
        {
          modelCode: "qwen4-max",
          modelType: "大语言模型",
          totalQuota: 1_000_000,
          usedQuota: 250_000,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "qwen-image",
          modelType: "图像生成",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "qwen-video",
          modelType: "视频生成",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "text-embedding-v4",
          modelType: "Embedding",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "gte-rerank",
          modelType: "Rerank",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "qwen-ocr",
          modelType: "OCR",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "qwen-mt-uni",
          modelType: "多模态",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "decision-model",
          modelType: "文本",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "qwen3.8-omni-flash-realtime",
          modelType: "多模态",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "glm-5.4",
          modelType: "大语言模型",
          totalQuota: 1_000,
          usedQuota: 1_000,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "kimi-k3.1-pro",
          modelType: "大语言模型",
          totalQuota: 1_000,
          usedQuota: 0,
          expireTime: "2025-01-31 23:59:59",
        },
      ]),
    ),
  )
  const { auth, provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  const provider = { models: { stale: { id: "stale" } } }
  const models = await pluginProvider.models(provider, { auth: account })

  assert.deepEqual(Object.keys(models), [
    "qwen4-max",
    "qwen-image",
    "qwen-video",
    "text-embedding-v4",
    "gte-rerank",
    "qwen-ocr",
    "qwen-mt-uni",
    "decision-model",
    "qwen3.8-omni-flash-realtime",
  ])
  assert.equal(models["qwen4-max"].name, "Qwen4 Max")
  assert.equal(models["qwen4-max"].free, true)
  assert.equal(models["glm-5.4"], undefined)
  assert.equal(models["kimi-k3.1-pro"], undefined)
})

test("does not treat a SUCCESS ret array as a model row", async () => {
  handler(API.quota, () => gateway({ totalModels: 0, exhaustedModels: 0, data: { models: [] } }))
  const { auth, provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  const models = await pluginProvider.models({ models: {} }, { auth: account })
  assert.equal(Object.keys(models).length, 0)
})

test("requires a positive known balance and reads nested quota fields", async () => {
  handler(API.quota, () =>
    gateway(
      quotaPayload([
        {
          modelCode: "qwen4-max",
          modelType: "大语言模型",
          quota: { total: 1_000_000, used: 250_000 },
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "glm-5.4",
          modelType: "大语言模型",
          quota: { total: 1_000, remaining: 0 },
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "kimi-k3.1-pro",
          modelType: "大语言模型",
          status: "有效",
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "deepseek-v4.1-flash",
          modelType: "大语言模型",
          totalQuota: 1_000,
          usedQuota: 1_000,
          expireTime: "2027-01-31 23:59:59",
        },
        {
          modelCode: "qwen3.7-plus",
          modelType: "大语言模型",
          remainingQuota: 1,
          status: "已用尽",
          expireTime: "2027-01-31 23:59:59",
        },
      ]),
    ),
  )
  const { auth, provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  const models = await pluginProvider.models({ models: {} }, { auth: account })
  assert.deepEqual(Object.keys(models), ["qwen4-max"])
})

test("returns no models when quota lookup fails instead of keeping the old list", async () => {
  handler(API.quota, () => json({ code: "UnknownError", message: "boom" }, 500))
  const { auth, provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  const models = await pluginProvider.models(
    { models: { stale: { id: "stale" } } },
    { auth: account },
  )
  assert.deepEqual(models, {})
})

test("stops polling as soon as the quota task returns results", async () => {
  const seen = new Map()
  handler(API.quota, ({ params }) => {
    const request = params.Data.queryFreeTierQuotaRequest
    if (request.taskId) {
      const polls = (seen.get(request.taskId) ?? 0) + 1
      seen.set(request.taskId, polls)
      return gateway({
        taskId: request.taskId,
        freeTierQuotas: [
          {
            model: "qwen4-max",
            quotaInitTotal: 1_000_000,
            quotaTotal: 1_000_000,
            quotaValidityPeriod: 1_802_534_400_000,
            quotaStatus: "VALID",
            freeTierOnly: true,
          },
        ],
      })
    }
    return gateway({ taskId: `task-${request.modelType}` })
  })
  const { provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }

  const models = await pluginProvider.models({ models: {} }, { auth: account })
  assert.deepEqual(Object.keys(models), ["qwen4-max"])
  for (const [taskId, polls] of seen) assert.equal(polls, 1, `${taskId} polled more than once`)
  const apis = new Set(calls.map((call) => call.url.searchParams.get("api")))
  assert.deepEqual([...apis].filter(Boolean), [API.quota])
})

test("keeps the quota card count in step with the model list", async () => {
  handler(API.quota, () =>
    gateway({
      freeTierQuotas: [
        {
          model: "qwen4-max",
          quotaInitTotal: 1_000_000,
          quotaTotal: 1_000_000,
          quotaValidityPeriod: 1_802_534_400_000,
          quotaStatus: "VALID",
          freeTierOnly: true,
        },
        {
          model: "qwen-mt-uni",
          quotaInitTotal: 1_000_000,
          quotaTotal: 1_000_000,
          quotaValidityPeriod: 1_802_534_400_000,
          quotaStatus: "VALID",
          freeTierOnly: true,
        },
        {
          model: "qwen3.8-omni-flash-realtime",
          quotaInitTotal: 1_000_000,
          quotaTotal: 1_000_000,
          quotaValidityPeriod: 1_802_534_400_000,
          quotaStatus: "VALID",
          freeTierOnly: true,
        },
      ],
      freeTierQuotaOverview: {
        modelsWithQuotaAbove50Percent: 3,
        modelsWithQuotaBetween20And50Percent: 0,
        modelsWithQuotaBetween0And20Percent: 0,
        modelsWithZeroQuota: 0,
        totalModelCount: 3,
      },
    }),
  )
  const { auth, provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }

  const usage = await auth.usage(async () => account)
  const models = await pluginProvider.models({ models: {} }, { auth: account })

  assert.deepEqual(Object.keys(models), [
    "qwen4-max",
    "qwen-mt-uni",
    "qwen3.8-omni-flash-realtime",
  ])
  assert.match(usage.windows[0].display, /有额度 3 个/)
  const listed = usage.windows.filter((window) => !window.aside && window.used !== undefined)
  assert.deepEqual(
    listed.map((window) => window.name.split(" · ")[0]),
    Object.keys(models),
  )
})

test("reads every page of the models catalog", async () => {
  const { provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }

  handler(API.quota, () =>
    gateway({
      freeTierQuotas: [
        {
          model: "qwen4-max",
          quotaInitTotal: 1_000_000,
          quotaTotal: 1_000_000,
          quotaValidityPeriod: 1_802_534_400_000,
          quotaStatus: "VALID",
          freeTierOnly: true,
        },
        {
          model: "glm-5.4",
          quotaInitTotal: 1_000_000,
          quotaTotal: 1_000_000,
          quotaValidityPeriod: 1_802_534_400_000,
          quotaStatus: "VALID",
          freeTierOnly: true,
        },
      ],
    }),
  )

  const models = await pluginProvider.models({ models: {} }, { auth: account })
  assert.deepEqual(Object.keys(models), ["qwen4-max", "glm-5.4"])
  assert.equal(models["qwen4-max"].limit.context, 131_072)
  assert.equal(models["glm-5.4"].limit.context, 262_144)
  const catalogPages = calls.filter((call) => call.url.pathname.endsWith("/models"))
  assert.ok(catalogPages.some((call) => call.url.searchParams.get("after") === "model-id-1"))
})

test("polls the async free-tier quota task and keeps only rows with remaining quota", async () => {
  const batches = new Map()
  handler(API.quota, ({ params }) => {
    const request = params.Data.queryFreeTierQuotaRequest
    if (request.taskId) {
      const rows = batches.get(request.taskId)
      return gateway({ freeTierQuotas: rows, taskId: request.taskId })
    }
    const taskId = `task-${request.modelType}`
    batches.set(taskId, [
      {
        model: request.modelType === "Text" ? "qwen4-max" : "qwen3.8-omni-flash",
        quotaInitTotal: 1_000_000,
        quotaTotal: request.modelType === "Text" ? 1_000_000 : 0,
        quotaTotalPercentage: request.modelType === "Text" ? 100 : 0,
        quotaValidityPeriod: 1_802_534_400_000,
        quotaStatus: request.modelType === "Text" ? "VALID" : "UNKNOWN",
        freeTierOnly: true,
      },
    ])
    return gateway({ taskId })
  })
  const { auth, provider: pluginProvider } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }

  const models = await pluginProvider.models({ models: {} }, { auth: account })
  assert.deepEqual(Object.keys(models), ["qwen4-max"])

  const quotaCalls = calls.filter((call) => call.url.searchParams.get("api") === API.quota)
  const submits = quotaCalls.filter((call) => {
    const request = paramsOf(call.init).Data.queryFreeTierQuotaRequest
    return !request.taskId
  })
  assert.deepEqual(
    submits.map((call) => paramsOf(call.init).Data.queryFreeTierQuotaRequest.modelType).sort(),
    ["Multimodal", "Text"],
  )
  assert.ok(
    quotaCalls.some((call) => paramsOf(call.init).Data.queryFreeTierQuotaRequest.taskId === "task-Text"),
  )
})

test("returns no models when unauthenticated instead of keeping the old list", async () => {
  const { provider: pluginProvider } = await hooks()
  const models = await pluginProvider.models(
    { models: { stale: { id: "stale" } } },
    { auth: null },
  )
  assert.deepEqual(models, {})
})

test("returns signIn expired when the console rejects the cookie", async () => {
  handler(API.quota, () => json({ code: "ConsoleNeedLogin", message: "请登录" }, 401))
  handler("refresh", () => new Response("", { status: 302, headers: { location: "https://login.aliyun.com/" } }))
  const { auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  const usage = await auth.usage(async () => account)
  assert.equal(usage.signIn, "expired")
  assert.match(usage.error, /重新登录/)
})

test("refreshes a changed cookie and writes it back to metadata", async () => {
  handler("refresh", () => {
    const headers = new Headers({ "content-type": "text/html" })
    headers.append("set-cookie", "test-placeholder-0002-2; Path=/; Domain=.console.aliyun.com")
    headers.append("set-cookie", "login_current_pk=fake-pk-2; Path=/; Domain=.console.aliyun.com")
    return new Response("<html>ok</html>", { status: 200, headers })
  })
  const { auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: "2020-01-01T00:00:00.000Z",
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  current = account
  const usage = await auth.usage(async () => account)

  assert.equal(usage.plan, "阿里百炼 · 免费额度")
  assert.equal(saved.at(-1).metadata.cookie, COOKIE_2)
  assert.ok(saved.at(-1).metadata.cookieUpdatedAt)
})

test("returns signIn expired when a refresh has no new cookie", async () => {
  handler(API.quota, () => json({ code: "ConsoleNeedLogin", message: "请登录" }, 401))
  handler("refresh", () => new Response("<html>still signed in</html>", { status: 200 }))
  const { auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  const usage = await auth.usage(async () => account)
  assert.equal(usage.signIn, "expired")
})

test("paginates keys by totalCount even when a page is shorter than the requested size", async () => {
  handler(API.keys, ({ params }) => {
    if (params.Data.reqDTO.pageNo === 1) {
      return gateway({
        apiKeys: [keyRow({ apikeyId: "1", apiKeyValue: FULL_KEY, description: "one" })],
        totalCount: 2,
      })
    }
    return gateway({
      apiKeys: [keyRow({ apikeyId: "2", apiKeyValue: FULL_KEY_2, description: "two" })],
      totalCount: 2,
    })
  })
  const { auth } = await hooks()
  const prompt = await auth.methods[0].ask({ cookie: COOKIE })

  assert.equal(prompt.type, "select")
  assert.deepEqual(
    prompt.options.map((option) => option.value),
    ["1", "2"],
  )
  const keyCalls = calls.filter((call) => call.url.searchParams.get("api") === API.keys)
  assert.equal(keyCalls.length, 2)
  assert.equal(keyCalls[0].url.searchParams.get("api"), API.keys)
  assert.equal(paramsOf(keyCalls[0].init).Data.reqDTO.pageNo, 1)
  assert.equal(paramsOf(keyCalls[1].init).Data.reqDTO.pageNo, 2)
})

test("loads the models catalog with the saved base URL and key", async () => {
  const { auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }
  const loader = await auth.loader(async () => account)

  assert.equal(loader.baseURL, `https://${ENDPOINT}/compatible-mode/v1`)
  assert.equal(loader.apiKey, FULL_KEY)
  assert.equal(loader.key, FULL_KEY)
  const response = await loader.fetch(`${loader.baseURL}/models`, {
    headers: { authorization: "Bearer ignored" },
  })
  assert.equal(response.status, 200)
})

test("rejects loader requests outside the workspace origin", async () => {
  const { auth } = await hooks()
  const loader = await auth.loader(async () => ({
    type: "api",
    key: FULL_KEY,
    metadata: {
      cookie: COOKIE,
      cookieCheckedAt: new Date(NOW).toISOString(),
      baseURL: `https://${ENDPOINT}/compatible-mode/v1`,
    },
  }))

  await assert.rejects(() => loader.fetch("https://example.com/v1/models"), /仅允许/)
})

test("deduplicates accounts by uid, keyId, then key", async () => {
  const { auth } = await hooks()
  assert.equal(
    auth.same(
      { type: "api", key: "a", metadata: { uid: "bailian:1" } },
      { type: "api", key: "b", metadata: { uid: "bailian:1" } },
    ),
    true,
  )
  assert.equal(
    auth.same(
      { type: "api", key: "a", metadata: { keyId: "1" } },
      { type: "api", key: "b", metadata: { keyId: "1" } },
    ),
    true,
  )
  assert.equal(auth.same({ type: "api", key: "same" }, { type: "api", key: "same" }), true)
  assert.equal(auth.same({ type: "api", key: "a" }, { type: "api", key: "b" }), false)
})

test("keeps the saved cookie alive with a light console call", async () => {
  handler(API.keepalive, () => gateway({ intercepted: false }))
  current = { type: "api", key: FULL_KEY, metadata: { cookie: COOKIE } }

  await hooks({ keepaliveFirstDelay: 5, keepaliveInterval: 60_000 })
  await new Promise((resolve) => setTimeout(resolve, 60))

  const call = calls.find((item) => item.url.searchParams.get("api") === API.keepalive)
  assert.ok(call, "expected a keepalive request")
  assert.equal(call.url.searchParams.get("action"), "BroadScopeAspnGateway")
})

test("leaves the cookie alone while keepalive is off", async () => {
  handler(API.keepalive, () => gateway({ intercepted: false }))
  current = { type: "api", key: FULL_KEY, metadata: { cookie: COOKIE } }

  await hooks({ keepalive: false, keepaliveFirstDelay: 5, keepaliveInterval: 60_000 })
  await new Promise((resolve) => setTimeout(resolve, 60))

  assert.equal(
    calls.some((item) => item.url.searchParams.get("api") === API.keepalive),
    false,
  )
})
