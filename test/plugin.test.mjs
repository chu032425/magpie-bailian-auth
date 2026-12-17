import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { EventEmitter } from "node:events"
import path from "node:path"
import { BailianAuthPlugin, _internal } from "../index.mjs"

const NOW = Date.parse("2026-12-15T00:00:00Z")
const FULL_KEY = ["sk", "test", "key", "0001"].join("-")
const FULL_KEY_2 = ["sk", "test", "key", "0002"].join("-")
const MASKED_KEY = ["sk", "test", "****", "0003"].join("-")
const MASKED_KEY_2 = ["sk", "test", "****", "0002"].join("-")
const WORKSPACE_ID = "llm-test"
const ENDPOINT = `${WORKSPACE_ID}.cn-beijing.maas.aliyuncs.com`

const API = {
  keys: "zeldaEasy.bailian-dash-workspace.api-key.listApiKeys4Agent",
  key: "zeldaEasy.bailian-dash-workspace.api-key.getApiKey4Agent",
  create: "zeldaEasy.bailian-dash-workspace.api-key.createApiKey4AgentV4",
  workspaces: "zeldaEasy.bailian-dash-workspace.space.listMyWorkSpaces",
}

let calls
let loggedIn
let cliHandlers

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function gateway(payload) {
  return {
    data: {
      dataV2: {
        ret: ["SUCCESS::"],
        data: { data: payload, success: true, failed: false },
      },
      success: true,
      httpStatus: 200,
    },
  }
}

function keyRow(extra = {}) {
  return {
    id: "900001",
    key: MASKED_KEY,
    workspace_id: WORKSPACE_ID,
    description: "测试 Key",
    user_id: "1234567890123456",
    type: 0,
    blocked: 0,
    ...extra,
  }
}

function workspaceRow(extra = {}) {
  return {
    workspaceId: WORKSPACE_ID,
    name: "默认业务空间",
    default: true,
    ...extra,
  }
}

function quotaRow(extra = {}) {
  return {
    model: "qwen4-max",
    type: "Text",
    remaining: 750000,
    total: 1000000,
    remainingPercent: 75,
    expires: "2027-01-31",
    autoStop: true,
    ...extra,
  }
}

async function hooks(options = {}) {
  const saved = []
  const prompts = []
  const client = {
    auth: {
      async set({ body }) {
        saved.push(body)
        return { data: true }
      },
      async lock(_opts, fn) {
        return fn(saved.at(-1) ?? null)
      },
    },
  }
  const magpie = { option: () => true }
  const runCli = async (_file, args) => {
    calls.push(args)
    if (args.includes("--version")) return { code: 0, stdout: "2.22.0", stderr: "" }
    if (args.slice(0, 2).join(" ") === "auth login") {
      prompts.push(args)
      return {
        code: 1,
        stdout: "",
        stderr: "Open this login URL in a browser on your computer or phone:\nhttps://signin.aliyun.com/oauth2/v1/auth?client_id=test&state=state\n",
      }
    }
    const handler = cliHandlers.get(args.slice(0, 2).join(" "))
    if (!handler) return { code: 1, stdout: "", stderr: `unexpected: ${args.join(" ")}` }
    const value = await handler(args)
    return { code: 0, stdout: JSON.stringify(value), stderr: "" }
  }
  const plugin = await BailianAuthPlugin(
    { client, magpie },
    {
      now: () => NOW,
      runCli,
      cliCommand: "bl",
      spawn: fakeSpawn(prompts),
      listen: async () => true,
      openBrowser: async () => true,
      ...options,
    },
  )
  return { ...plugin, saved, prompts }
}

function fakeSpawn(prompts) {
  return (_file, args) => {
    prompts.push(args)
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    child.stdin = {
      writable: true,
      write(value) {
        child.callback = String(value).trim()
      },
      end() {},
    }
    child.kill = () => {}
    setTimeout(() => {
      child.stderr.emit(
        "data",
        Buffer.from(
          "Open this login URL in a browser on your computer or phone:\nhttps://signin.aliyun.com/oauth2/v1/auth?client_id=test&state=state&code_challenge=fixture&code_challenge_method=S2",
        ),
      )
      child.stdout.emit("data", Buffer.from("other stream\n"))
      child.stderr.emit("data", Buffer.from("56After authorizing, copy the callback URL.\n"))
    }, 0)
    return child
  }
}

beforeEach(() => {
  calls = []
  loggedIn = true
  cliHandlers = new Map([
    [
      "auth status",
      () => ({
        authenticated: loggedIn,
        methods: { apiKey: true, console: loggedIn, openapi: loggedIn },
        config: "default",
      }),
    ],
    [
      "usage free",
      () => [
        quotaRow(),
        quotaRow({ model: "glm-5.4", remaining: 0, remainingPercent: 0 }),
        quotaRow({ model: "kimi-k3.1-pro", expires: "2020-01-01" }),
      ],
    ],
    [
      "workspace list",
      () => [workspaceRow()],
    ],
    [
      `console call`,
      (args) => {
        const api = args[args.indexOf("--api") + 1]
        const data = JSON.parse(args[args.indexOf("--data") + 1])
        if (api === API.keys) {
          if (data.reqDTO?.pageNo === 2) {
            return gateway({
              total: 2,
              last_id: 900002,
              page_no: 2,
              items: [keyRow({ id: "900002", key: ["sk", "test", "****", "0003"].join("-"), workspace_id: WORKSPACE_ID })],
              page_size: 100,
            })
          }
          return gateway({
            total: 2,
            last_id: 900001,
            page_no: 1,
            items: [keyRow()],
            page_size: 100,
          })
        }
        if (api === API.key) return gateway({ items: [keyRow({ token: FULL_KEY })] })
        if (api === API.workspaces) {
          return gateway({
            list: [{ workspaceId: WORKSPACE_ID, agentName: "默认业务空间", defaultAgent: true, tenantId: "12345" }],
            total: 1,
          })
        }
        if (api === API.create) {
          return gateway({ apikeyId: "900003", key: FULL_KEY_2, workspace_id: WORKSPACE_ID })
        }
        return gateway({})
      },
    ],
  ])
  globalThis.fetch = async (input, init = {}) => {
    const request = input instanceof Request ? input : new Request(String(input), init)
    const url = new URL(request.url)
    if (url.pathname.endsWith("/models")) {
      const key = request.headers.get("authorization")
      if (key === `Bearer ${FULL_KEY}` || key === `Bearer ${FULL_KEY_2}`) {
        if (url.searchParams.get("after") === "model-id-1") {
          return json({
            object: "list",
            data: [{ id: "glm-5.4", context_length: 262144 }],
            first_id: "model-id-2",
            last_id: "model-id-2",
            has_more: false,
          })
        }
        return json({
          object: "list",
          data: [{ id: "qwen4-max", context_length: 131072 }],
          first_id: "model-id-0",
          last_id: "model-id-1",
          has_more: true,
        })
      }
      return json({ error: "bad key" }, 401)
    }
    return json({})
  }
})

test("opens the OAuth page in the browser and waits on its own callback port", async () => {
  loggedIn = false
  const opened = []
  const listened = []
  const { auth, prompts } = await hooks({
    openBrowser: async (url) => {
      opened.push(url)
      return true
    },
    listen: async () => {
      listened.push(true)
      return true
    },
  })
  const method = auth.methods[0]

  const first = await method.ask({})
  assert.equal(first.type, "select")
  assert.equal(first.key, "oauthReady")
  assert.deepEqual(first.options.map((option) => option.value), ["done", "reopen", "paste"])
  assert.match(first.message, /oauth2\/v1\/auth|signin\.aliyun/)
  assert.match(first.message, /浏览器/)
  assert.equal(listened.length, 1)
  assert.equal(opened.length, 1)
  assert.match(opened[0], /^https:\/\//)
  assert.ok(prompts.some((args) => args.slice(0, 2).join(" ") === "auth login"))
  assert.ok(prompts.at(-1).includes("--no-browser"))
})

test("reopens the browser without starting a second login", async () => {
  loggedIn = false
  const opened = []
  const { auth, prompts } = await hooks({
    openBrowser: async (url) => {
      opened.push(url)
      return true
    },
  })
  const first = await auth.methods[0].ask({})
  assert.equal(first.key, "oauthReady")
  const spawned = prompts.length

  const again = await auth.methods[0].ask({ oauthReady: "reopen" })
  assert.equal(again.key, "oauthReady")
  assert.deepEqual(again.options.map((option) => option.value), ["done", "reopen", "paste"])
  assert.match(again.message, /重新尝试/)
  assert.equal(opened.length, 2)
  assert.equal(prompts.length, spawned)
})

test("passes Windows OAuth URLs as data, not shell code", () => {
  const url = "https://signin.aliyun.com/oauth2/v1/auth?scope=%2Finternal%2Fbailian&state=a-b_c&redirect_uri=http%3A%2F%2F127.0.0.1"
  const [primary, fallback] = _internal.browserCommands(url, "win32")
  assert.equal(primary.file, "powershell.exe")
  assert.equal(primary.env.MAGPIE_BAILIAN_LOGIN_URL, url)
  assert.ok(!primary.args.join(" ").includes(url))
  assert.deepEqual(fallback.args, ["url.dll,FileProtocolHandler", url])
})

test("container OAuth hands Magpie the URL and creates a key in one pass", async () => {
  loggedIn = false
  const { auth } = await hooks({
    listen: () => assert.fail("should not bind a container port"),
    openBrowser: () => assert.fail("should not launch a container browser"),
    inContainer: true,
  })
  const method = auth.methods.find((entry) => entry.type === "oauth")
  assert.equal(await method.ask({}), null)
  const flow = await method.authorize({})
  assert.equal(flow.method, "code")
  const entry = new URL(flow.url)
  assert.equal(entry.origin + entry.pathname, "https://account.aliyun.com/login/login.htm")
  assert.equal(entry.searchParams.get("oauth_callback"), "https://signin.aliyun.com/oauth2/v1/auth?client_id=test&state=state&code_challenge=fixture&code_challenge_method=S256")
  const callback = "http://127.0.0.1:12345/oauth/callback?code=sample&state="
  assert.equal((await flow.callback(callback + "wrong")).type, "failed")
  loggedIn = true
  const result = await flow.callback(callback + "state")
  assert.equal(result.type, "success")
  assert.equal(result.key, FULL_KEY_2)
  assert.equal(result.metadata.keyId, "900003")
  assert.equal(await method.ask({}), null)
})

test("client OAuth returns unclassified CLI diagnostics verbatim", async () => {
  loggedIn = false
  const { auth } = await hooks({ spawn(file, args) {
    const child = fakeSpawn([])(file, args)
    child.stdin.end = (line) => {
      assert.equal(line, "http://127.0.0.1:12345/oauth/callback?code=sample&state=state\n")
      child.stderr.emit("data", Buffer.from("private diagnostic"))
      child.emit("close", 9)
    }
    return child
  } })
  const flow = await auth.methods.find((entry) => entry.type === "oauth").authorize()
  const result = await flow.callback("http://127.0.0.1:12345/oauth/callback?code=sample&state=state")
  assert.equal(result.error, "private diagnostic")
})

test("preserves the complete CLI error, hint, line endings and exit code", async () => {
  loggedIn = false
  const diagnostic = "Error: OAuth session file access failed.\r\nHint: Use a private directory.\r\nExit code: 1\r\n"
  const { auth } = await hooks({ spawn(file, args) {
    const child = fakeSpawn([])(file, args)
    child.stdin.end = () => {
      child.stderr.emit("data", Buffer.from(diagnostic))
      child.emit("close", 1)
    }
    return child
  } })
  const flow = await auth.methods.find((entry) => entry.type === "oauth").authorize()
  const result = await flow.callback("http://127.0.0.1:12345/oauth/callback?code=sample&state=state")
  assert.equal(result.error, diagnostic)
})

test("client OAuth starts a fresh session, creates a key, and never imports an existing one", async () => {
  const key = FULL_KEY + "-long-enough"
  let fetched = false
  const original = cliHandlers.get("console call")
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.keys) return gateway({ total: 1, items: [keyRow({ key })] })
    return original(args)
  })
  const homes = []
  const { auth } = await hooks({
    bailianHome: "/legacy/bailian",
    spawn(file, args, options) {
      homes.push(options?.env?.BAILIAN_CONFIG_DIR || "")
      return fakeSpawn([])(file, args)
    },
    fetch: async (_url, init) => {
      fetched = true
      return json({ data: [] })
    },
  })
  const flow = await auth.methods.find((entry) => entry.type === "oauth").authorize()
  assert.equal(flow.method, "auto")
  assert.match(flow.url, /signin\.aliyun/)
  assert.equal(homes.length, 1)
  assert.notEqual(homes[0], "/legacy/bailian")
  assert.match(homes[0], /bailian-accounts/)
  const result = await flow.callback()
  assert.equal(result.type, "success")
  assert.equal(result.key, FULL_KEY_2)
  assert.equal(result.metadata.keyId, "900003")
  assert.equal(fetched, true)
  assert.equal(homes.length, 1)
  assert.equal(await auth.methods[1].ask({}), null)
})

test("client OAuth creates a key without an extra prompt or retry", async () => {
  const { auth, prompts } = await hooks()
  const oauth = auth.methods.find((entry) => entry.type === "oauth")
  assert.equal(oauth.prompts, undefined)
  assert.equal(await oauth.ask({}), null)
  const flow = await oauth.authorize({})
  assert.equal(flow.method, "auto")
  const spawned = prompts.length
  const completed = await flow.callback()
  assert.equal(completed.type, "success")
  assert.equal(completed.key, FULL_KEY_2)
  assert.equal(completed.metadata.keyId, "900003")
  assert.equal(prompts.length, spawned)
})

test("client OAuth retry finishes key creation without another authorization", async () => {
  const { auth, prompts } = await hooks({
    fetch: async () => json({ data: [] }),
  })
  const oauth = auth.methods.find((entry) => entry.type === "oauth")
  const flow = await oauth.authorize()
  const spawned = prompts.length
  const original = cliHandlers.get("console call")
  let failedOnce = false
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.create && !failedOnce) {
      failedOnce = true
      throw new Error("temporary create failure")
    }
    return original(args)
  })

  const first = await flow.callback("http://127.0.0.1:12345/oauth/callback?code=sample&state=state")
  assert.equal(first.type, "failed")
  assert.match(first.error, /temporary create failure/)

  const retry = await oauth.authorize({})
  assert.equal(retry.method, "auto")
  assert.equal(retry.url, "")
  const completed = await retry.callback()
  assert.equal(completed.type, "success")
  assert.equal(completed.key, FULL_KEY_2)
  assert.equal(prompts.length, spawned)
})

test("the API-key method can reauthorize another account and return to its key list", async () => {
  loggedIn = false
  const homes = []
  const { auth, prompts } = await hooks({
    spawn(file, args, options) {
      homes.push(options?.env?.BAILIAN_CONFIG_DIR || "")
      return fakeSpawn([])(file, args)
    },
  })
  const method = auth.methods[0]
  const first = await method.ask({ keyId: _internal.reauthId })
  assert.equal(first.key, "oauthReady")
  assert.equal(homes.length, 1)
  assert.match(homes[0], /bailian-accounts/)
  const spawned = prompts.length
  loggedIn = true
  const selection = await method.ask({ keyId: _internal.reauthId, oauthReady: "done" })
  assert.equal(selection.key, "keyId")
  assert.ok(selection.options.some((option) => option.value === "900001"))
  assert.equal(prompts.length, spawned)
})

test("still opens the browser when the callback port is taken", async () => {
  loggedIn = false
  const opened = []
  const { auth } = await hooks({ listen: async () => false, openBrowser: async (url) => { opened.push(url); return true } })
  const prompt = await auth.methods[0].ask({})
  assert.equal(opened.length, 1)
  assert.equal(prompt.type, "password")
  assert.equal(prompt.key, "oauthCallback")
  assert.match(prompt.message, /12345/)
})

test("keeps a manual callback fallback when the browser cannot be opened", async () => {
  loggedIn = false
  const { auth } = await hooks({ openBrowser: async () => false })
  const prompt = await auth.methods[0].ask({})
  assert.equal(prompt.type, "password")
  assert.equal(prompt.key, "oauthCallback")
  assert.match(prompt.message, /oauth2\/v1\/auth|signin\.aliyun/)
  assert.match(prompt.message, /手动/)
})

test("continues to key selection once the browser sign-in finished", async () => {
  loggedIn = false
  const { auth, prompts } = await hooks()
  const first = await auth.methods[0].ask({})
  assert.equal(first.key, "oauthReady")
  const spawned = prompts.length
  loggedIn = true
  const next = await auth.methods[0].ask({ oauthReady: "done" })
  assert.equal(next.type, "select")
  assert.equal(next.key, "keyId")
  assert.equal(prompts.length, spawned)
})

test("reuses a saved session when CLI status is pretty-printed with a warning", async () => {
  const { auth, prompts } = await hooks({
    runCli: async (_file, args) => {
      calls.push(args)
      if (args.includes("--version")) return { code: 0, stdout: "2.22.0", stderr: "" }
      const name = args.slice(0, 2).join(" ")
      if (name === "auth status") {
        return {
          code: 0,
          stdout: `${JSON.stringify({
            authenticated: true,
            console: { console_enabled: true },
            openapi: { openapi_enabled: true },
            aliyun_oauth: { console_enabled: true },
          }, null, 2)}\n${JSON.stringify({ warning: "update available" })}\n`,
          stderr: "",
        }
      }
      const handler = cliHandlers.get(name)
      if (!handler) return { code: 1, stdout: "", stderr: `unexpected: ${args.join(" ")}` }
      return { code: 0, stdout: JSON.stringify(await handler(args)), stderr: "" }
    },
  })
  const prompt = await auth.methods[0].ask({})
  assert.equal(prompt.type, "select")
  assert.equal(prompt.key, "keyId")
  assert.equal(prompts.length, 0)
})

test("lists keys through the CLI console call and selects one", async () => {
  const { auth } = await hooks()
  const prompt = await auth.methods[0].ask({})
  assert.equal(prompt.type, "select")
  assert.equal(prompt.options[0].value, "900001")
  assert.equal(prompt.options.length, 4)
  assert.equal(prompt.options.at(-2).value, _internal.createKeyId)
  assert.equal(prompt.options.at(-1).value, _internal.reauthId)
  assert.ok(calls.some((args) => args.includes("--api") && args.includes(API.keys)))
  assert.ok(calls.some((args) => args.includes(JSON.stringify({ reqDTO: { pageNo: 2, pageSize: 100 } }))))
})

test("offers to create the first API key when none exist", async () => {
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.keys) return gateway({ items: [], total: 0 })
    if (api === API.workspaces) return gateway({ list: [], total: 0 })
    return gateway({})
  })
  const { auth } = await hooks()
  const prompt = await auth.methods[0].ask({})
  assert.equal(prompt.type, "select")
  assert.equal(prompt.options.length, 2)
  assert.equal(prompt.options[0].value, _internal.createKeyId)
  assert.equal(prompt.options[1].value, _internal.reauthId)
  assert.match(prompt.message, /创建一个新 Key/)
})

test("creates a new API key and imports its one-time plaintext", async () => {
  let createArgs
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.keys) {
      return gateway({
        items: [keyRow({ id: "900003", key: MASKED_KEY_2, description: "Magpie" })],
        total: 1,
      })
    }
    if (api === API.workspaces) {
      return gateway({
        list: [{ workspaceId: WORKSPACE_ID, agentName: "默认业务空间", defaultAgent: true, tenantId: "12345" }],
        total: 1,
      })
    }
    if (api === API.create) {
      createArgs = args
      return gateway({ apikeyId: "900003", key: FULL_KEY_2, workspace_id: WORKSPACE_ID })
    }
    return gateway({})
  })
  const { auth } = await hooks()
  const prompt = await auth.methods[0].ask({ keyId: _internal.createKeyId })
  assert.equal(prompt, null)
  const result = await auth.methods[0].authorize({ keyId: _internal.createKeyId })
  assert.equal(result.type, "success")
  assert.equal(result.key, FULL_KEY_2)
  assert.equal(result.metadata.keyId, "900003")
  assert.ok(createArgs.includes("--console-switch-agent"))
  assert.equal(createArgs[createArgs.indexOf("--console-switch-agent") + 1], "12345")
  const data = JSON.parse(createArgs[createArgs.indexOf("--data") + 1])
  assert.deepEqual(data.reqDTO, {
    description: "Magpie",
    authSetModel: { authSetMode: "All" },
  })
})

test("rejects a create response without one-time plaintext", async () => {
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.workspaces) {
      return gateway({
        list: [{ workspaceId: WORKSPACE_ID, agentName: "默认业务空间", defaultAgent: true, tenantId: "12345" }],
        total: 1,
      })
    }
    if (api === API.create) {
      return gateway({ apikeyId: "900005", key: MASKED_KEY_2, workspace_id: WORKSPACE_ID })
    }
    return gateway({})
  })
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ keyId: _internal.createKeyId })
  assert.equal(result.type, "failed")
  assert.match(result.error, /完整明文/)
})

test("scopes a newly created API key to the selected workspace", async () => {
  let createArgs
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.keys) {
      return gateway({
        items: [keyRow({ id: "900004", key: MASKED_KEY_2, workspace_id: "ws-two", description: "Magpie" })],
        total: 1,
      })
    }
    if (api === API.workspaces) {
      return gateway({
        list: [
          { workspaceId: WORKSPACE_ID, agentName: "默认业务空间", defaultAgent: true, tenantId: "12345" },
          { workspaceId: "ws-two", agentName: "第二业务空间", defaultAgent: false, tenantId: "67890" },
        ],
        total: 2,
      })
    }
    if (api === API.create) {
      createArgs = args
      return gateway({ apikeyId: "900004", key: FULL_KEY_2, workspace_id: "ws-two" })
    }
    return gateway({})
  })
  const { auth } = await hooks()
  const workspacePrompt = await auth.methods[0].ask({ keyId: _internal.createKeyId })
  assert.equal(workspacePrompt.type, "select")
  assert.equal(workspacePrompt.key, "createWorkspaceId")
  assert.deepEqual(workspacePrompt.options.map((item) => item.value), [WORKSPACE_ID, "ws-two"])
  assert.equal(
    await auth.methods[0].ask({ keyId: _internal.createKeyId, createWorkspaceId: "ws-two" }),
    null,
  )
  const result = await auth.methods[0].authorize({
    keyId: _internal.createKeyId,
    createWorkspaceId: "ws-two",
  })
  assert.equal(result.type, "success")
  assert.equal(result.metadata.workspaceId, "ws-two")
  assert.equal(result.metadata.baseURL, "https://ws-two.cn-beijing.maas.aliyuncs.com/compatible-mode/v1")
  assert.equal(createArgs[createArgs.indexOf("--console-switch-agent") + 1], "67890")
})

test("matches API key masks without confusing similarly prefixed keys", () => {
  assert.equal(_internal.maskedKeyMatches(FULL_KEY_2, MASKED_KEY_2), true)
  assert.equal(_internal.maskedKeyMatches(FULL_KEY_2, ["sk", "test", "...", "0002"].join("-")), true)
  assert.equal(_internal.maskedKeyMatches(FULL_KEY_2, ["sk", "test", "****", "9999"].join("-")), false)
})

test("authorizes with the CLI workspace endpoint and verifies the key", async () => {
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  assert.equal(result.type, "success")
  assert.equal(result.key, FULL_KEY)
  assert.equal(result.metadata.baseURL, `https://${ENDPOINT}/compatible-mode/v1`)
  assert.equal(result.metadata.anthropicURL, `https://${ENDPOINT}/apps/anthropic`)
  assert.equal(result.metadata.loginMethod, "oauth")
  assert.equal(result.metadata.keyId, "900001")
})

test("keeps several keys from one account as separate logins", async () => {
  const { auth } = await hooks()
  const first = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  const second = await auth.methods[0].authorize({ keyId: "900002", fullKey: FULL_KEY_2 })
  assert.equal(first.type, "success")
  assert.equal(second.type, "success")
  assert.equal(first.metadata.uid, "bailian:900001")
  assert.equal(second.metadata.uid, "bailian:900002")
  assert.equal(first.metadata.cliHome, second.metadata.cliHome)
  assert.equal(auth.same(first, second), false)
})

test("key verification does not expose transport diagnostics in the login prompt", async () => {
  const { auth } = await hooks({ fetch: async () => { throw new Error(`private detail: ${FULL_KEY}`) } })
  const result = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  assert.equal(result.type, "failed")
  assert.match(result.error, /检查网络和代理/)
  assert.ok(!result.error.includes(FULL_KEY))
})

test("uses a full key from the key list without asking for another one", async () => {
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.keys) return gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY })] })
    return gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY })] })
  })
  const { auth } = await hooks()
  const prompt = await auth.methods[0].ask({})
  assert.equal(prompt.type, "select")
  assert.equal(prompt.key, "keyId")
})

test("falls back to the default endpoint when no workspace has one", async () => {
  cliHandlers.set("workspace list", () => [workspaceRow({ workspaceId: "", endpoint: "" })])
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.key) {
      return gateway({
        apiKeys: [keyRow({ apiKeyValue: FULL_KEY, workspace_id: "", endpoint: "" })],
      })
    }
    return gateway({ apiKeys: [keyRow({ apiKeyValue: FULL_KEY, workspace_id: "", endpoint: "" })] })
  })
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  assert.equal(result.type, "success")
  assert.equal(result.metadata.baseURL, "https://dashscope.aliyuncs.com/compatible-mode/v1")
})

test("tries the next key detail payload when the previous shape is rejected", async () => {
  cliHandlers.set("workspace list", () => [workspaceRow({ workspaceId: "", endpoint: "" })])
  let detailCalls = 0
  cliHandlers.set("console call", (args) => {
    const api = args[args.indexOf("--api") + 1]
    if (api === API.keys) return gateway({ items: [keyRow({ workspace_id: "", endpoint: "" })] })
    if (api === API.key) {
      detailCalls++
      if (detailCalls === 1) return gateway({})
      return gateway({
        items: [keyRow({ apiKeyValue: FULL_KEY, workspace_id: "", endpoint: "" })],
      })
    }
    return gateway({})
  })
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  assert.equal(result.type, "success")
  assert.equal(detailCalls, 2)
})

test("does not treat an API-key-only session as a console login", async () => {
  cliHandlers.set("auth status", () => ({
    authenticated: true,
    methods: { apiKey: true, console: false, openapi: true },
    config: "default",
  }))
  const { auth } = await hooks()
  const prompt = await auth.methods[0].ask({})
  assert.equal(prompt.type, "select")
  assert.equal(prompt.key, "oauthReady")
})

test("lists every model with balance and drops exhausted or expired rows", async () => {
  const { provider, auth } = await hooks()
  const result = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  const models = await provider.models({}, { auth: { ...result, type: "api", key: FULL_KEY } })
  assert.deepEqual(Object.keys(models), ["qwen4-max"])
  assert.equal(models["qwen4-max"].limit.context, 131072)
})

test("keeps the quota card in step with the model list", async () => {
  const { auth } = await hooks()
  const result = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  const card = await auth.usage(async () => ({ ...result, type: "api", key: FULL_KEY }))
  assert.equal(card.windows[0].display, "有额度 1 个 · 用尽/过期 2 个 · 仅限中国内地")
})

test("counts only chat models and ignores duplicate quota rows", async () => {
  cliHandlers.set("usage free", () => [
    quotaRow(),
    quotaRow(),
    quotaRow({ model: "qwen-image-2.1-pro", type: "Vision", remaining: 10, total: 10 }),
    quotaRow({ model: "sambrt-zhide-v1", type: "Audio", remaining: 30_000, total: 30_000 }),
    quotaRow({ model: "glm-5.4", remaining: 0, remainingPercent: 0 }),
  ])
  const { provider, auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` },
  }
  const card = await auth.usage(async () => account)
  assert.equal(card.windows[0].display, "有额度 1 个 · 用尽/过期 1 个 · 仅限中国内地")
  const models = await provider.models({}, { auth: account })
  assert.deepEqual(Object.keys(models), ["qwen4-max"])
})

test("prefers the quota row that still has balance for a duplicate model", async () => {
  cliHandlers.set("usage free", () => [
    quotaRow({ remaining: 0, remainingPercent: 0 }),
    quotaRow({ remaining: 420_000, remainingPercent: 42 }),
  ])
  const { provider, auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` },
  }
  const models = await provider.models({}, { auth: account })
  assert.deepEqual(Object.keys(models), ["qwen4-max"])
  const card = await auth.usage(async () => account)
  assert.equal(card.windows[0].display, "有额度 1 个 · 用尽/过期 0 个 · 仅限中国内地")
  assert.match(card.windows[1].display, /剩 420K/)
})

test("reads the quota fields the CLI actually prints", async () => {
  const states = [true, false, null]
  const { auth: stateAuth } = await hooks()
  cliHandlers.set("usage free", () => states.map((autoStop, index) => quotaRow({ model: `qwen-test-${index}`, autoStop })))
  const stateCard = await stateAuth.usage(async () => ({ key: FULL_KEY }))
  for (const [index, label] of ["是", "否", "未知"].entries()) {
    assert.ok(stateCard.windows.some((item) => item.name.startsWith(`qwen-test-${index} `) && item.name.endsWith(`用完即停：${label}`)))
  }
})

test("reads CLI quota totals, expiry and validity fields", async () => {
  cliHandlers.set("usage free", () => [
    {
      model: "qwen4-max",
      type: "Text",
      quotaInitTotal: 1_000_000,
      quotaTotal: 750_000,
      quotaStatus: "VALID",
      quotaValidityPeriod: "2027-01-31",
      autoStop: true,
    },
    {
      model: "glm-5.4",
      type: "Text",
      quotaInitTotal: 1_000_000,
      quotaTotal: 0,
      quotaStatus: "VALID",
      quotaValidityPeriod: "2027-01-31",
      autoStop: true,
    },
    {
      model: "kimi-k3.1-pro",
      type: "Text",
      quotaInitTotal: 1_000_000,
      quotaTotal: 500_000,
      quotaStatus: "EXPIRED",
      quotaValidityPeriod: "2020-01-01",
      autoStop: true,
    },
  ])
  const { provider, auth } = await hooks()
  const account = {
    type: "api",
    key: FULL_KEY,
    metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` },
  }
  const card = await auth.usage(async () => account)
  assert.equal(card.windows[0].display, "有额度 1 个 · 用尽/过期 2 个 · 仅限中国内地")
  assert.match(card.windows[1].display, /剩 750K \/ 共 1M/)
  const models = await provider.models({}, { auth: account })
  assert.deepEqual(Object.keys(models), ["qwen4-max"])
})

test("parses millisecond quota expiry timestamps", async () => {
  const expires = Date.parse("2027-01-31T00:00:00Z")
  cliHandlers.set("usage free", () => [
    {
      model: "qwen4-max",
      type: "Text",
      quotaInitTotal: 1_000_000,
      quotaTotal: 750_000,
      quotaStatus: "VALID",
      quotaValidityPeriod: expires,
      autoStop: true,
    },
  ])
  const { auth } = await hooks()
  const card = await auth.usage(async () => ({
    type: "api",
    key: FULL_KEY,
    metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` },
  }))
  assert.equal(card.windows[0].display, "有额度 1 个 · 用尽/过期 0 个 · 仅限中国内地")
  assert.match(card.windows[1].display, /到期 2027\/01\/31/)
})

test("keeps vision chat models but drops image generation models", async () => {
  cliHandlers.set("usage free", () => [
    quotaRow({ model: "qwen3-vl-plus", type: "Vision" }),
    quotaRow({ model: "qwen-image-2.1-pro", type: "Vision" }),
    quotaRow({ model: "wan2.1-t2v-plus", type: "Video" }),
  ])
  const { provider, auth } = await hooks()
  const models = await provider.models({}, {
    auth: {
      type: "api",
      key: FULL_KEY,
      metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` },
    },
  })
  assert.deepEqual(Object.keys(models), ["qwen3-vl-plus"])
})

test("reads every page of the models catalog", async () => {
  const { provider, auth } = await hooks()
  const result = await auth.methods[0].authorize({ keyId: "900001", fullKey: FULL_KEY })
  const models = await provider.models({}, { auth: { ...result, type: "api", key: FULL_KEY } })
  assert.ok(models["qwen4-max"])
  const catalogCalls = calls.filter((args) => args[0] === "console" && args.includes("--api"))
  assert.ok(catalogCalls.length >= 1)
})

test("returns no models when unauthenticated instead of keeping the old list", async () => {
  loggedIn = false
  const { provider } = await hooks()
  const models = await provider.models({}, { auth: { type: "api", key: FULL_KEY, metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` } } })
  assert.deepEqual(models, {})
})

test("returns signIn expired when the CLI reports a logged-out session", async () => {
  loggedIn = false
  const { auth } = await hooks()
  const card = await auth.usage(async () => ({ type: "api", key: FULL_KEY, metadata: {} }))
  assert.equal(card.signIn, "expired")
})

test("reads quota through the account's own CLI home", async () => {
  const homes = []
  const { auth } = await hooks({ runCli: async (_file, args, options) => {
    calls.push(args)
    if (args.includes("--version")) return { code: 0, stdout: "2.22.0", stderr: "" }
    const name = args.slice(0, 2).join(" ")
    if (name === "auth status" || name === "usage free") homes.push(options?.env?.BAILIAN_CONFIG_DIR || "")
    const handler = cliHandlers.get(name)
    if (!handler) return { code: 1, stdout: "", stderr: `unexpected: ${args.join(" ")}` }
    return { code: 0, stdout: JSON.stringify(await handler(args)), stderr: "" }
  } })
  const account = { type: "api", key: FULL_KEY, metadata: { keyId: "900001", cliHome: "/accounts/bailian-b" } }
  const card = await auth.usage(async () => account)
  assert.ok(card.windows.length)
  assert.deepEqual([...new Set(homes)], ["/accounts/bailian-b"])
})

test("loads the models catalog with the saved base URL and key", async () => {
  const { provider } = await hooks()
  const models = await provider.models({}, {
    auth: { type: "api", key: FULL_KEY, metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` } },
  })
  assert.ok(models["qwen4-max"])
})

test("rejects loader requests outside the workspace origin", async () => {
  const { auth } = await hooks()
  const loader = await auth.loader(async () => ({
    type: "api",
    key: FULL_KEY,
    metadata: { baseURL: `https://${ENDPOINT}/compatible-mode/v1` },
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

test("card enables free-tier auto-stop only on click and for the selected workspace", async () => {
  const { auth } = await hooks()
  const getAuth = async () => ({ key: FULL_KEY, metadata: { keyId: "900001", workspaceId: WORKSPACE_ID } })
  const card = await auth.usage(getAuth)
  const [button] = card.actions
  assert.equal(button.confirm, undefined)
  assert.ok(!calls.some((args) => args.includes("freetier")))
  let finish
  const pending = new Promise((resolve) => { finish = resolve })
  cliHandlers.set("usage freetier", () => pending)
  assert.match((await auth.action(getAuth, null, { id: button.id })).message, /后台/)
  assert.match((await auth.action(getAuth, null, { id: button.id })).message, /忽略/)
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(calls.filter((args) => args.includes("freetier")).length, 1)
  finish([{}])
  await new Promise((resolve) => setImmediate(resolve))
  assert.ok((await auth.usage(getAuth)).windows.some((row) => row.display.includes("设置完成")))
  assert.deepEqual(calls.find((args) => args.includes("freetier")), ["usage", "freetier", "--all", "--on", "--yes", "--workspace-id", WORKSPACE_ID, "--output", "json"])
})

test("manual install guidance matches the host shell, package manager and container", () => {
  const windows = _internal.installGuide("win32", false, "C:\\User Data\\CLI", "npm", "C:\\Program Files\\nodejs\\npm.cmd")
  assert.match(windows, /Windows PowerShell/)
  assert.ok(windows.includes("& 'C:\\Program Files\\nodejs\\npm.cmd' install --prefix 'C:\\User Data\\CLI'"))
  const linux = _internal.installGuide("linux", true, "/data/cli", "pnpm", "/usr/bin/pnpm")
  assert.match(linux, /容器内的 Linux 终端/)
  assert.match(linux, /add --dir '\/data\/cli'/)
  assert.match(_internal.installGuide("darwin", false, "/data/cli", "bun", "/opt/bin/bun"), /macOS 终端[\s\S]+add --cwd/)
  assert.match(_internal.installGuide("linux", false, "/data/cli"), /未检测到[\s\S]+Node\.js LTS/)
})

test("installs the CLI under the user's home, not the global npm prefix", () => {
  const dir = _internal.cliInstallDir("/home/tester")
  assert.equal(dir, path.join("/home/tester", ".magpie", "bailian-cli"))
  const candidates = _internal.installCandidates(dir)
  assert.equal(candidates[0].local, true)
  assert.deepEqual(candidates[0].args.slice(0, 2), ["install", "--prefix"])
  assert.equal(candidates[0].args[2], dir)
  assert.ok(candidates.some((item) => item.args.includes("-g") && !item.local))
})

test("keeps the global install as a fallback after both user-level candidates", () => {
  const candidates = _internal.installCandidates(_internal.cliInstallDir("/home/tester"))
  const local = candidates.filter((item) => item.local)
  const global = candidates.filter((item) => !item.local)
  assert.equal(local.length, 2)
  assert.ok(global.length >= 2)
  const lastLocal = candidates.lastIndexOf(local.at(-1))
  const firstGlobal = candidates.indexOf(global[0])
  assert.ok(firstGlobal > lastLocal)
  assert.ok(candidates.some((item) => item.file === "npm" && item.args.includes("-g")))
})

test("detects the bundled Bun runtime from the plugin's own executable", () => {
  const windowsBun = "C:\\Users\\me\\AppData\\Local\\magpie\\bun\\1.4.5\\magpie-bun.exe"
  assert.equal(_internal.bundledBunPath(windowsBun), windowsBun)
  assert.equal(_internal.bundledBunPath("/opt/magpie/bun"), "/opt/magpie/bun")
  assert.equal(_internal.bundledBunPath("/usr/bin/node"), "")
  assert.equal(_internal.bundledBunPath("C:\\Program Files\\nodejs\\node.exe"), "")
})

test("installs through the bundled Bun before any system package manager", () => {
  const dir = _internal.cliInstallDir("/home/tester")
  const builtin = "/opt/magpie/bun"
  const candidates = _internal.buildInstallCandidates([dir], "", builtin)
  assert.equal(candidates[0].file, builtin)
  assert.deepEqual(candidates[0].args.slice(0, 3), ["add", "--cwd", dir])
  assert.equal(candidates[0].local, true)
  assert.equal(candidates[0].dir, dir)
  const firstSystem = candidates.findIndex((item) => item.file === "npm" && item.local)
  assert.ok(firstSystem > 0)
  assert.ok(candidates.some((item) => !item.local && item.args.includes("-g")))
  // Without a bundled Bun the plan falls back to the system managers (npm first).
  assert.equal(_internal.buildInstallCandidates([dir], "", "")[0].file, "npm")
})

test("does not echo unclassified installer output containing private data", () => {
  const marker = "private-test-marker"
  assert.doesNotMatch(_internal.installFailureText([`unexpected response: ${marker}`]), /private-test-marker/)
})

test("summarizes EACCES install failures instead of dumping the npm log", () => {
  const message = _internal.installFailureText([
    "npm error code EACCES\nnpm error syscall mkdir\nnpm error path /usr/local/lib/node_modules/bailian-cli\n" +
      "npm error Error: EACCES: permission denied, mkdir '/usr/local/lib/node_modules/bailian-cli'",
  ])
  assert.match(message, /权限/)
  assert.ok(message.length < 200)
  assert.doesNotMatch(message, /npm error path/)
})

test("asks to install the CLI before starting OAuth when it is missing", async () => {
  const { auth } = await hooks({
    cliCommand: "bl",
    runCli: async (_file, args) => {
      if (args.includes("--version")) throw Object.assign(new Error("missing"), { code: "ENOENT" })
      throw new Error(`unexpected: ${args.join(" ")}`)
    },
  })
  const prompt = await auth.methods[0].ask({})
  assert.equal(prompt.type, "select")
  assert.equal(prompt.key, "installCli")
  assert.equal(prompt.options[0].value, "install")
  assert.match(prompt.message, /安装/)
  assert.ok(prompt.message.includes(_internal.cliInstallDirs()[0]))
  const direct = await auth.methods.find((method) => method.type === "oauth").authorize()
  assert.equal(direct.type, "failed")
  assert.match(direct.error, /没有找到 bailian CLI/)
})

test("cancelling while waiting for a browser URL stops the CLI", async () => {
  loggedIn = false
  let killed = false
  const controller = new AbortController()
  const { auth } = await hooks({ spawn() {
    const child = new EventEmitter()
    child.kill = () => { killed = true; child.emit("close", null) }
    setImmediate(() => controller.abort())
    return child
  } })
  const method = auth.methods.find((entry) => entry.type === "oauth")
  await assert.rejects(method.authorize(undefined, { signal: controller.signal }), { name: "AbortError" })
  assert.equal(killed, true)
})

test("OAuth startup skips the old session probe and starts a fresh login", async () => {
  const seen = []
  const { auth } = await hooks({ runCli: async (_file, args) => {
    seen.push(args)
    if (args.includes("--version")) return { code: 0, stdout: "2.22.0" }
    return { code: 0, stdout: JSON.stringify({ authenticated: true, methods: { console: true } }) }
  } })
  const flow = await auth.methods.find((entry) => entry.type === "oauth").authorize()
  assert.equal(flow.method, "auto")
  assert.ok(!seen.some((args) => args.slice(0, 2).join(" ") === "auth status"))
})

test("client OAuth retry replaces the old CLI session", async () => {
  loggedIn = false
  const { auth, prompts } = await hooks()
  const method = auth.methods.find((entry) => entry.type === "oauth")
  const first = await method.authorize()
  const second = await method.authorize()
  assert.equal(prompts.length, 2)
  assert.equal(second.method, "auto")
  const stale = await first.callback("http://127.0.0.1:12345/oauth/callback?code=sample&state=state")
  assert.equal(stale.type, "failed")
  assert.match(stale.error, /登录进程已结束/)
})
