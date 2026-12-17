import { createHash, randomUUID } from "node:crypto"
import { spawn } from "node:child_process"
import { access, mkdir, readFile, writeFile } from "node:fs/promises"
import http from "node:http"
import os from "node:os"
import path from "node:path"

const PROVIDER = "bailian"
const PROVIDER_NAME = "阿里百炼"
const SDK = "@ai-sdk/openai-compatible"
const ICON =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAQKADAAQAAAABAAAAQAAAAABGUUKwAAAJQUlEQVR4Ae1bb0wcxxV/s7t33MHB3QEHxMQY4dixTQIGOTSOGtlJg63GlhtUGaeWUOw2ieumlU2ctiSqbFCU1o5JQtoq7Zc0rSJFbT4kVtWqSlVVVK6UVrWCSRRVlasGJ7V9+IwPODiO2z/Tt8DCcbe7N/vnLh/qs6yZefPmvTe/eW/m7ewCcOv3/40A+bym/50v0wqvDA8qFOJeCp+c+RP59POwpegAfP8h2iDx8CJO9kDmhCmF10ka+l4aJjcy6YWuFw0AXPESXPFeIPAjo0lRAIr/TnMALwz+kcwa8blJLwoAJ3bRx3Diz6Pha1mMRyD+iSD0D75H3mbhd8JTUACe2UXvogR+gQbeY9PIfyAQJ86+R87bHJ93WEEA6NtDw6IEr6L2nrwWsDBQeM3jgR+c/j2Js7Bb4XEZACo8vRuOoNCX0QivFUMYeNO4P/SleXjtJ38g8wz8TCyuAdDbSbs4AoMY601Mmm0yVa+F95vugRcPHCHnbIpYNcwxAN/tpBtkAmcIga5Vkl1ulAQg3tQOqWAN3LYk+qKoQOfBI86OTdsAqImMR4EBFHDc5bmuEkc4iK9thsSaO6FhVcdKY0gQYKDrMJlcIbHXLAPQ30+5xPvwdVQxgP/XsKuyzJmubYLp25vB7ymBsnyjMZE63P0k+WU+vux+SwBgnO/guIXdvTVbkJvtsiD8d+N9ECgpg5BFuRcV9Eor+wMTAAvpqwBncBd+1KJBltgFL9xYvw0gvAaqLQ3MZf4dhkUPS1jkBQCzuD5MZn6IjHl5c+1go+AGOosxHqvfAo3oYa798EHr6IEnyc/NBJpO6und9BVkKOgmV90A19e1QhlLnJtNxKgP8ez96hNkyKhfMOqo33y5Zzw1d7DO5zdicUT3l8N1PM/nyithnSNBeQZLCoyZsRh6gNB0aQSdfuvGQGB8R3XEXyrwFWaCWPswzqdwxSGyDoKsY2zyTeLqD5itvirXGID1l/ChbPGHGd7MtnB4qiNcGeEJsZXiqnFedwdM4bFWzgtQrskuRKmeBF4vDDnYBKkgrP+3mG2cl+MnO2si83cEArXZfWbtYC26ezt4bRxrZmL1+oYlCQ5/7SgZ0+vUoxl4gD4AmoCakpLortpaT5XXW6XR9Eqd9FWPzTENvWtMTYT2P0GGrQqzBcCSErG5oiJ2X2VVIHt/YEhfrdppxD+J7v4qJj79Rgz56E4AWJCthkVHOJRqD4VrcSVEK+lrPuPy9Dt6BtBkOwZAE1QueK48vq9momOjv0WjFagcRrkDdtxdzx7XAABKknXtvtLNEd9U95aQHPLxlXoK7dLUOJfxUtVKns+iy3UAlpQm728oi+3ZEFxXIhioYLFukWchzlmPNXaxi5wG1pmfArpKljwgs88ncNNdm4LJjvrSukw6ax139nPqqls51lhla3wFBUBTEvbxnxzaWlnTEPTmfa5fGjOMpWtxrtmhVxYFAE3x1jp/9Ct3Br0m+wNT+qrJc6M0fBhyQ3i2jIvRubqPY3OpBxvLr+1qqrgt89HXSvqaLddJu6gekGlomYe7sb85nGit9V22mr5mynFaL6oHZBqbKJG4l+4dK51rFeeACh44mtlbvHrRPYDykEjsTiYSD6ciWPcsTJUAvvSgPwZBeQHCbbZud3Mgi4+EIM0dB448gu9cz0GktT+HBwlFBSC5bX48vj/ppxVU/26BwjhwdACqW3+mZywzLTaKt1jkFPKHlsZMQqQlrDe+KACIdXI09tisoDRKrJedHwDPH4PK5r/qGW1Ii43sBOD7sX9HDk+kRXeuBd0DqI9OTnYn52e3z1tNhNpBls9D7KNfY3B8D+rv/ixnQpmEayON4OFP4a31oUwyS71QACRnvpS6ObU3WUV9y27IYk8WD30UX7HuRSAGQVYGoa519UcTK3F+DCevuXuWDPOmrlvgpqF7I2QqaikVnt8kjt/smS2RKxVbBpno+AwfuJ6BmrsXP5pQ3Z3wb+DEG03GrHQZhIBrANBaesVzRuZTm0Sr7r5iJEtNhHeBKF4QuD0s7Ms8BgA4DwG85VW+Kc4pB6V6eVlbASoKJGBamoYZaS9K90CAj0IFvv/hCOvGqmuUEwBEZZ98nX5bLMdjrbCrnpCiMC37MVeoX57FjFwHSSUFQeEqlPG2X9LaAoBuUaL0pKweaysGLVvmYiWlRGFSJCAZAKzgFhsX10BCmoCQZwp8XJNV7Zb2ABqiN5W+tEh3Kpauxa0aBTKdwonPwZxizbPK+CSEBBEIyX3pUj3hAfKAlG2LAQAAQsaLERDojNIjTymPi1XAgy9biGttGVILqzkrhXB3Z707yFafhrDnBpTyPOa5KwtlYxMcRsk7lYfkqHI87ccX1oV196Q8DnHJtyrOs6fG1vYuhcUMBD1x8HNqCjxqNNRwD6DN8utKr7SZ3mXRDY00GdFFOg4TacA4X1ktI14rdIkGFuQK+A1yrfcVo6GGIbAwIPbhu1g+YjTYEd1unFtXOgRtHb1Gw8w/R4i0dAGh3zIabIuuPvpOSVcgOi9Y3uSsKVS/O37WbPKqOHMP0BRevVANXu9ZFHhII9kq1TiflgR0d9N3irZkZw6i8BuYl/tg+/axTLJenQ0AbeTER52g0LPYbNVITKVIJyCeFiFtcJ4zCWFiGsVFOgbtHX9h4kYmawBoUq+P4tff5KfYDGgk3XIlfa3B/sXbH11Gh0QK14CnJ+Ffl9+A7m5LGbk9AFR7J/5WAZKvHzgud4MhhMK0iO6+kL7mJiUO55s1fAgCyinYcO90Fp2paR8ATXzsA8zDhbewuXgLo6avcUxfZZePNU2fVhLyDj6190Fb2yWNZKd0DoCmNTa6D25KxyEpP6CRClT+B+8rTkDbF865Id/8GLSiIdL6W7g6/TCAooYEZjYu/ziSQolPwaWxjW5NXrXQPQ/InO+H58Og+J7HtPapTLLtOqFvApc+Bi33x23LMBhYGAA0ZRcvfBGo8jI2bf/JDC7RYdja8bEm0u2ysABo1o78fT9WB9DhNmukPOWnGOcn0dV/lYfPcXdxAFDNHB0tAyX1HILwLLaM9Krp63PQNot/eZL77O54tjoCjAzRYXWJdAHTak4+jYnUN1ZJtJC+rhrnsFF8ADSDR0dvB3l+PT5shSFA/2w3kdHE3SpvIWAPgf8BknQD5+r0aV8AAAAASUVORK5CYII="
const DEFAULT_ENDPOINT = "dashscope.aliyuncs.com"
const DEFAULT_BASE_URL = `https://${DEFAULT_ENDPOINT}/compatible-mode/v1`
const LIST_KEYS_API = "zeldaEasy.bailian-dash-workspace.api-key.listApiKeys4Agent"
const GET_KEY_API = "zeldaEasy.bailian-dash-workspace.api-key.getApiKey4Agent"
const LIST_WORKSPACES_API = "zeldaEasy.bailian-dash-workspace.space.listMyWorkSpaces"
const CREATE_KEY_API = "zeldaEasy.bailian-dash-workspace.api-key.createApiKey4AgentV4"
const CREATE_KEY_DESCRIPTION = "Magpie"
const CLI_PACKAGE = "bailian-cli@2.22.0"
const CLI_VERSION = "2.22.0"
const CLI_TIMEOUT = 120_000
const CLI_INSTALL_TIMEOUT = 10 * 60 * 1000
const CLI_LOGIN_TIMEOUT = 10 * 60 * 1000
const CLI_LOGIN_URL_TIMEOUT = 20_000
const CLI_LOGIN_WAIT_TIMEOUT = 180_000
const LOGIN_SETTLE_GRACE = 15_000
const LOGIN_POLL_INTERVAL = 500
const CLIENT_CREATE_RETRY_TTL = 30 * 60 * 1000
const CALLBACK_HOST = "127.0.0.1"
const CALLBACK_PORT = 12345
const CALLBACK_PATH = "/oauth/callback"
const CALLBACK_ORIGIN = `http://${CALLBACK_HOST}:${CALLBACK_PORT}`
const TIMEOUT = 20_000
const KEYS_TTL = 5 * 60 * 1000
const QUOTA_TTL = 60 * 1000
const AUTO_STOP_ACTION = "enable-free-auto-stop"
const PAGE_SIZE = 100
const MAX_PAGES = 100
const CATALOG_PAGE_SIZE = 100
const CATALOG_MAX_PAGES = 10
const MODEL_TYPES_API =
  "zeldaHttp.dashscopeModel./zelda/api/v1/modelCenter/listFoundationModels"
const MODEL_TYPES_URL =
  `https://bailian-cs.console.aliyun.com/cli/api.json?action=BroadScopeAspnGateway&product=sfm_bailian&api=${encodeURIComponent(MODEL_TYPES_API)}`
const MODEL_TYPES_REGION = "cn-beijing"
const MODEL_TYPES_PAGE_SIZE = 50
const MODEL_TYPES_TIMEOUT = 10_000
const MODEL_TYPES_TTL = 6 * 60 * 60 * 1000
const MODEL_TYPES_RETRY = 5 * 60 * 1000
const MAX_USAGE_ROWS = 20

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
  }
}

function expired(message = "百炼登录已过期，请重新登录") {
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
  return !key || /[*•…]|\.{3,}/.test(key) || key.length < 16
}

function maskKey(value) {
  const key = text(value)
  if (!key) return ""
  if (/[*•…]|\.{3,}/.test(key)) return key.replace(/\.{3,}/g, "…")
  if (key.length <= 12) return `${key.slice(0, 3)}****`
  return `${key.slice(0, 5)}****${key.slice(-4)}`
}

function maskedKeyMatches(fullKey, maskedKey) {
  const full = text(fullKey)
  const masked = text(maskedKey).replace(/\.{3,}/g, "…")
  if (!full || !masked) return false
  if (full === masked) return true
  const match = masked.match(/^([^*•…]*)[*•…]+(.*)$/)
  if (!match) return false
  const [, prefix, suffix] = match
  return (!prefix || full.startsWith(prefix)) && (!suffix || full.endsWith(suffix))
}

function combineSignals(signal) {
  const timeout = AbortSignal.timeout(TIMEOUT)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

function cliError(message, options = {}) {
  return Object.assign(new BailianError(message, options), {
    code: options.code,
    signIn: options.signIn,
    hint: options.hint,
  })
}

function bailianHome() {
  if (process.env.BAILIAN_CONFIG_DIR) return process.env.BAILIAN_CONFIG_DIR
  const home = process.env.USERPROFILE || process.env.HOME || ""
  return home ? path.join(home, ".bailian") : ""
}

function userHome() {
  return process.env.USERPROFILE || process.env.HOME || os.homedir() || ""
}

function cliInstallDir(home = userHome()) {
  return home ? path.join(home, ".magpie", "bailian-cli") : ""
}

function cliInstallDirs() {
  const dirs = []
  const add = (dir) => {
    const value = text(dir)
    if (value && !dirs.includes(value)) dirs.push(value)
  }
  add(process.env.BAILIAN_CLI_DIR)
  add(cliInstallDir())
  if (process.platform === "win32" && process.env.LOCALAPPDATA) {
    add(path.join(process.env.LOCALAPPDATA, "magpie", "bailian-cli"))
  }
  if (process.platform !== "win32" && process.env.XDG_DATA_HOME) {
    add(path.join(process.env.XDG_DATA_HOME, "magpie", "bailian-cli"))
  }
  return dirs
}

function installCandidates(dir, bunPath = "") {
  const list = []
  const add = (file, args, local = false) => {
    if (!file) return
    const key = `${file}\u0000${args.join("\u0000")}`
    if (list.some((item) => item.key === key)) return
    list.push({ key, file, args, local })
  }
  if (dir) {
    add("npm", ["install", "--prefix", dir, "--no-fund", "--no-audit", CLI_PACKAGE], true)
    add("pnpm", ["add", "--dir", dir, CLI_PACKAGE], true)
  }
  add("pnpm", ["add", "-g", CLI_PACKAGE])
  add("npm", ["install", "-g", CLI_PACKAGE])
  add(bunPath, ["add", "-g", CLI_PACKAGE])
  return list
}

function bundledBunPath(execPath = process.execPath) {
  const base = path.basename(String(execPath ?? "")).toLowerCase()
  if (!base.includes("bun")) return ""
  return String(execPath)
}

// Order matters: Magpie runs plugins on its own Bun, so installing through that
// runtime first means no system Node.js/npm is required. Only fall back to the
// system package managers (then a manual guide) when that is unavailable.
function buildInstallCandidates(dirs, bunPath = "", builtinBun = "") {
  const list = []
  const add = (file, args, local = false, dir = "") => {
    if (!file) return
    const key = `${file}\u0000${args.join("\u0000")}\u0000${dir}`
    if (list.some((item) => item.key === key)) return
    list.push({ key, file, args, local, dir })
  }
  const uniqueDirs = [...new Set((dirs || []).map((dir) => text(dir)).filter(Boolean))]
  for (const dir of uniqueDirs) {
    if (builtinBun) add(builtinBun, ["add", "--cwd", dir, "--ignore-scripts", CLI_PACKAGE], true, dir)
  }
  for (const dir of uniqueDirs) {
    add("npm", ["install", "--prefix", dir, "--no-fund", "--no-audit", CLI_PACKAGE], true, dir)
    add("pnpm", ["add", "--dir", dir, CLI_PACKAGE], true, dir)
  }
  for (const candidate of installCandidates("", bunPath)) add(candidate.file, candidate.args, false, "")
  add(bunPath || "bun", ["add", "-g", CLI_PACKAGE], false, "")
  return list
}

function installGuide(platform, container, dir, manager, executable) {
  const windows = platform === "win32"
  const system = windows ? "Windows PowerShell" : platform === "darwin" ? "macOS 终端" : "Linux 终端"
  const where = container ? `Magpie 容器内的 ${system}（不要在宿主机执行）` : `运行 Magpie 的 ${system}`
  const quote = (value) => `'${value.replaceAll("'", windows ? "''" : "'\\''")}'`
  const tool = executable ? `${windows ? "& " : ""}${quote(executable)}` : windows ? "npm.cmd" : "npm"
  const args = manager === "pnpm" ? "add --dir" : manager === "bun" ? "add --cwd" : "install --prefix"
  const prerequisite = manager ? "" : "未检测到 npm、pnpm 或 Bun。请先在该环境安装含 npm 的 Node.js LTS，再执行下列命令。\n"
  const prepare = dir && manager && manager !== "npm" ? (windows ? `New-Item -ItemType Directory -Force -Path ${quote(dir)} | Out-Null` : `mkdir -p ${quote(dir)}`) + "\n" : ""
  return `请在${where}手动安装：\n${prerequisite}${prepare}${tool} ${dir ? `${args} ${quote(dir)}` : manager === "pnpm" || manager === "bun" ? "add -g" : "install -g"} ${CLI_PACKAGE}`
}

function isCliMissing(error) {
  return Boolean(error) && error.code === "ENOENT"
}

function splitCliCommand(value) {
  const raw = text(value)
  if (!raw) return null
  if (/\.(?:mjs|cjs|js)$/i.test(raw)) {
    return { file: process.execPath, args: [raw] }
  }
  return { file: raw, args: [] }
}

async function fileExists(file) {
  try {
    await access(file)
    return true
  } catch {
    return false
  }
}

async function isContainerRuntime() {
  if (
    process.env.container ||
    process.env.CONTAINER_SANDBOX_MOUNT_POINT ||
    process.env.KUBERNETES_SERVICE_HOST
  ) {
    return true
  }
  if (process.platform !== "linux") return false
  if ((await fileExists("/.dockerenv")) || (await fileExists("/run/.containerenv"))) return true
  for (const file of ["/proc/1/cgroup", "/proc/self/cgroup"]) {
    try {
      if (/docker|containerd|kubepods|podman|lxc/i.test(await readFile(file, "utf8"))) return true
    } catch {}
  }
  return false
}

async function whichCommand(command, extraDirs = []) {
  const raw = text(command)
  if (!raw) return ""
  if (/[\\/]/.test(raw)) return (await fileExists(raw)) ? raw : ""

  const dirs = [...extraDirs, ...String(process.env.PATH ?? "").split(path.delimiter)]
  const pathExt = process.platform === "win32"
    ? String(process.env.PATHEXT || ".COM;.EXE;.BAT;.CMD").split(";").map((item) => item.trim().toLowerCase()).filter(Boolean)
    : []
  const extensions = process.platform === "win32" ? [...new Set([".exe", ".cmd", ".bat", ...pathExt, ""])] : [""]
  for (const dir of dirs) {
    if (!dir) continue
    for (const extension of extensions) {
      const candidate = path.join(dir, `${raw}${extension}`)
      if (await fileExists(candidate)) return candidate
    }
  }
  return ""
}

async function cliScriptFromShim(file) {
  if (process.platform !== "win32" || !/\.(?:cmd|bat)$/i.test(file)) return ""
  let raw
  try {
    raw = await readFile(file, "utf8")
  } catch {
    return ""
  }
  const base = path.dirname(file)
  const patterns = [
    /"?%~dp0([^"\r\n]+?\.(?:mjs|cjs|js))"?/gi,
    /"?%dp0%([^"\r\n]+?\.(?:mjs|cjs|js))"?/gi,
  ]
  for (const pattern of patterns) {
    for (const match of raw.matchAll(pattern)) {
      const relative = match[1].replace(/^[\\/]+/, "").replace(/[\\/]+/g, path.sep)
      const candidate = path.resolve(base, relative)
      if (await fileExists(candidate)) return candidate
    }
  }
  return ""
}

function isJsRuntime(file) {
  const base = path.basename(String(file ?? "")).toLowerCase()
  if (/bun/.test(base)) return true
  if (!/node/.test(base)) return false
  const major = Number(String(process.versions.node ?? "").split(".")[0])
  return !Number.isFinite(major) || major >= 18
}

async function cliInvocations(command, extraArgs = []) {
  const file = text(command?.file)
  const args = [...(Array.isArray(command?.args) ? command.args : []), ...extraArgs]
  if (!file) return []
  const list = []
  const add = (runtime, runtimeArgs, baseRuntimeArgs, extra = {}) => {
    if (!runtime) return
    const key = `${runtime}\u0000${runtimeArgs.join("\u0000")}\u0000${extra.windowsVerbatimArguments ? "v" : ""}`
    if (list.some((item) => item.key === key)) return
    list.push({ key, file: runtime, args: runtimeArgs, baseArgs: baseRuntimeArgs, ...extra })
  }
  if (/\.(?:mjs|cjs|js)$/i.test(file)) {
    const baseArgs = [file, ...(Array.isArray(command?.args) ? command.args : [])]
    if (isJsRuntime(process.execPath)) add(process.execPath, [file, ...args], baseArgs)
    for (const runtime of ["node", "bun"]) {
      const located = await whichCommand(runtime)
      if (located) add(located, [file, ...args], baseArgs)
    }
    if (!list.length) add(process.execPath, [file, ...args], baseArgs)
    return list.map(({ key, ...item }) => item)
  }
  if (process.platform === "win32" && /\.(?:cmd|bat)$/i.test(file)) {
    const script = await cliScriptFromShim(file)
    const base = Array.isArray(command?.args) ? command.args : []
    if (script) return cliInvocations({ file: script, args: base }, extraArgs)
    return []
  }
  add(file, args, Array.isArray(command?.args) ? command.args : [])
  return list.map(({ key, ...item }) => item)
}

async function runProcess(command, args, options = {}) {
  const timeout = Number.isFinite(options.timeout) ? options.timeout : CLI_TIMEOUT
  const { signal, input } = options
  const located = /[\\/]/.test(command) ? command : (await whichCommand(command)) || command
  const invocations = await cliInvocations({ file: located, args })
  let lastError = null
  for (const invocation of invocations) {
    try {
      return await runProcessOnce(invocation, { ...options, timeout, signal, input })
    } catch (error) {
      if (isCliMissing(error) || error?.code === "EINVAL") {
        lastError = error
        continue
      }
      throw error
    }
  }
  throw lastError ?? Object.assign(new Error(`无法启动 ${command}`), { code: "ENOENT" })
}

function runProcessOnce(invocation, options) {
  const timeout = Number.isFinite(options.timeout) ? options.timeout : CLI_TIMEOUT
  const { signal, input } = options
  return new Promise((resolve, reject) => {
    let child
    try {
      child = spawn(invocation.file, invocation.args, {
        cwd: options.cwd,
        env: options.env ?? process.env,
        windowsHide: true,
        windowsVerbatimArguments: invocation.windowsVerbatimArguments === true,
        stdio: ["pipe", "pipe", "pipe"],
      })
    } catch (error) {
      reject(error)
      return
    }
    const stdout = []
    const stderr = []
    let settled = false
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener?.("abort", onAbort)
      fn(value)
    }
    const kill = () => {
      try {
        child.kill("SIGKILL")
      } catch {
        // The process may have exited already.
      }
    }
    const onAbort = () => {
      kill()
      finish(reject, Object.assign(new Error("请求已取消"), { name: "AbortError" }))
    }
    const timer = setTimeout(() => {
      kill()
      finish(
        reject,
        cliError(`百炼 CLI 执行超时（${Math.round(timeout / 1000)} 秒）`, { code: "cli-timeout" }),
      )
    }, timeout)
    timer.unref?.()
    child.stdout?.on("data", (chunk) => stdout.push(chunk))
    child.stderr?.on("data", (chunk) => stderr.push(chunk))
    child.on("error", (error) => finish(reject, error))
    child.on("close", (code) => {
      finish(resolve, {
        code: code ?? 0,
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
      })
    })
    if (signal?.aborted) {
      onAbort()
      return
    }
    signal?.addEventListener?.("abort", onAbort, { once: true })
    if (input != null) child.stdin?.end(input)
    else child.stdin?.end()
  })
}

function parseCliJsonObjects(output) {
  const raw = String(output ?? "").trim()
  if (!raw) return []
  const tryParse = (value) => {
    try {
      const parsed = JSON.parse(value)
      return parsed && typeof parsed === "object" ? parsed : null
    } catch {
      return null
    }
  }
  const direct = tryParse(raw)
  if (direct) return [direct]
  const objects = []
  for (let start = 0; start < raw.length; start++) {
    if (raw[start] !== "{") continue
    let depth = 0
    let inString = false
    let escaped = false
    for (let end = start; end < raw.length; end++) {
      const char = raw[end]
      if (inString) {
        if (escaped) escaped = false
        else if (char === "\\") escaped = true
        else if (char === '"') inString = false
        continue
      }
      if (char === '"') inString = true
      else if (char === "{") depth++
      else if (char === "}") {
        depth--
        if (depth !== 0) continue
        const parsed = tryParse(raw.slice(start, end + 1))
        if (parsed) {
          objects.push(parsed)
          start = end
        }
        break
      }
    }
  }
  return objects
}

function parseCliJson(output) {
  const objects = parseCliJsonObjects(output)
  if (!objects.length) return null
  const result = objects.find(
    (item) => !(item && typeof item === "object" && !Array.isArray(item) && Object.keys(item).length === 1 && "warning" in item),
  )
  return result ?? objects[objects.length - 1]
}

function cliFailure(output) {
  const json = parseCliJson(output)
  const error = json?.error
  if (!error || typeof error !== "object") return null
  const code = text(error.code)
  const message = text(error.message) || "百炼 CLI 执行失败"
  const loggedOut = /No console access token|not authenticated|Not authenticated|sign in again/i.test(message)
  const requiresLogin = loggedOut || isLoginCode(code)
  return cliError(output, {
    code: requiresLogin ? "cli-not-logged-in" : "cli-failed",
    ...(loggedOut ? { signIn: "expired" } : {}),
  })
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


function isLoginCode(value) {
  const code = text(value)
  return LOGIN_CODES.has(code) || /Login\.(?:NotLogined|Inconsistent|Expired)|ConsoleNeedLogin/i.test(code)
}

function isLoginError(error) {
  if (!error) return false
  if (error.signIn === "expired") return true
  if (error.code === "cli-not-logged-in") return true
  if (error.status === 401 || error.status === 403) return true
  if (isLoginCode(error.code)) return true
  if (error.code === "cli-timeout" || error.code === "cli-not-found" || error.code === "cli-install-failed") {
    return false
  }
  return /登录|login|not logged|未登录|session expired/i.test(String(error.message ?? ""))
}

function hasConsoleAuth(status) {
  if (!status || typeof status !== "object") return false
  if (status.authenticated === false) return false
  const methods = status.methods
  if (methods && typeof methods === "object") {
    return methods.console === true
  }
  if (status.console === true) return true
  if (status.console && typeof status.console === "object") return true
  if (status.aliyun_oauth?.console_enabled === true) return true
  if (status.console_enabled === true) return true
  return false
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


function firstText(node, keys) {
  for (const key of keys) {
    const raw = node?.[key]
    const value = text(raw) || (typeof raw === "number" && Number.isFinite(raw) ? String(raw) : "")
    if (value) return value
  }
  return ""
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



function mapKey(item) {
  const ext = parseJsonObject(item?.extData)
  const id = String(
    item?.apikeyId ?? item?.apiKeyId ?? item?.keyId ?? item?.id ?? item?.tokenId ?? "",
  )
  const workspaceId = String(
    item?.workspaceId ?? item?.workspace_id ?? item?.workspaceID ?? ext.workspaceId ?? "",
  )
  const key = text(item?.apiKeyValue ?? item?.apiKey ?? item?.token ?? item?.key)
  return {
    id,
    key,
    masked: isMaskedKey(key),
    maskedKey: maskKey(text(item?.apiKeyMask ?? item?.maskedKey ?? key)),
    description: firstText(item, ["description", "desc", "name"]),
    workspaceId,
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
    endpoint:
      firstText(item, ["endpoint", "workspaceEndpoint", "dashscopeEndpoint", "apiEndpoint"]) ||
      text(ext.endpoint) ||
      endpointFromWorkspaceId(workspaceId),
  }
}

function createdKeyInfo(json) {
  const payload = businessPayload(json)
  let node = payload
  if (!firstText(payload, ["key", "apiKeyValue", "apiKey", "token"])) {
    walk(payload, (candidate) => {
      if (
        node === payload &&
        candidate &&
        typeof candidate === "object" &&
        !Array.isArray(candidate) &&
        firstText(candidate, ["key", "apiKeyValue", "apiKey", "token"])
      ) {
        node = candidate
      }
    })
  }
  return {
    key: firstText(node, ["key", "apiKeyValue", "apiKey", "token"]),
    id: firstText(node, ["apikeyId", "apiKeyId", "keyId", "id", "tokenId"]),
    workspaceId: firstText(node, ["workspace_id", "workspaceId", "workspaceID"]),
    description: firstText(node, ["description", "desc", "name"]),
  }
}

function mapWorkspace(item) {
  const workspaceId = String(
    item?.workspaceId ?? item?.workspace_id ?? item?.spaceId ?? item?.id ?? "",
  )
  const endpoint =
    firstText(item, [
      "endpoint",
      "workspaceEndpoint",
      "dashscopeEndpoint",
      "apiEndpoint",
      "compatibleEndpoint",
    ]) || endpointFromWorkspaceId(workspaceId)
  return {
    workspaceId,
    workspaceName: firstText(item, ["workspaceName", "name", "agentName"]),
    endpoint,
    tenantId: String(item?.tenantId ?? ""),
    default: item?.defaultAgent === true || item?.default === true,
  }
}

function endpointFromWorkspaceId(workspaceId) {
  const id = text(workspaceId)
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return ""
  return `${id}.cn-beijing.maas.aliyuncs.com`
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

const MODEL_TYPE_KINDS = [
  [/^(?:asr|realtime-asr)$|transcri|speech[-_ ]?to[-_ ]?text|语音识别|语音转文字/, "asr"],
  [/^(?:tts|realtime-text-to-speech)$|text[-_ ]?to[-_ ]?speech|speech[-_ ]?synth|语音合成|文字转语音/, "tts"],
  [/rerank|重排|重排序/, "rerank"],
  [/^(?:me|tr)$|embedding|embedder|vector|嵌入|向量/, "embedding"],
  [/^(?:vg|video)$|video|视频|文生视频|text[-_ ]?to[-_ ]?video/, "video"],
  [/^(?:ig|image)$|image|图像|图片|文生图|text[-_ ]?to[-_ ]?image/, "image"],
  [/multimodal|omni|多模态/, "multimodal"],
  [/^(?:vu|vision)$|vision|visual|视觉|图像理解|看图/, "vision"],
  [/^(?:audio|speech|voice)$|audio|speech|voice|语音|音频/, "audio"],
  [/^(?:tg|text|reasoning|chat)$|text|文本|语言|对话|reasoning/, "text"],
]

function normalizeModalities(values) {
  const result = new Set()
  for (const value of Array.isArray(values) ? values : []) {
    const key = text(value).toLowerCase()
    if (["text", "image", "audio", "video", "pdf"].includes(key)) result.add(key)
  }
  return result
}

function officialModelKind(info) {
  const capabilities = new Set(
    (Array.isArray(info?.capabilities) ? info.capabilities : [])
      .map((value) => text(value).toLowerCase())
      .filter(Boolean),
  )
  const has = (...values) => values.some((value) => capabilities.has(value))
  if (has("asr", "realtime-asr")) return "asr"
  if (
    has("tts", "realtime-text-to-speech", "voice-replication", "realtime-voice-replication")
  ) {
    return "tts"
  }
  if (has("me", "tr")) return "embedding"
  if (has("ig")) return "image"
  if (has("vg")) return "video"
  if (has("multimodal-omni", "realtime-omni")) return "multimodal"
  if (has("vu")) return "vision"
  if (has("tg", "reasoning")) return "text"
  if (has("realtime-chatting", "realtime-audio-translate")) return "audio"

  const input = info?.input instanceof Set ? info.input : new Set()
  const output = info?.output instanceof Set ? info.output : new Set()
  if (output.has("image")) return "image"
  if (output.has("video")) return "video"
  if (output.has("audio") && !output.has("text")) return "tts"
  if (output.has("text")) return input.has("audio") && !input.has("text") ? "asr" : "text"
  if (output.size === 0 && input.size > 0) return "embedding"
  return ""
}

function officialModelCapabilities(info) {
  if (!info || typeof info !== "object") return null
  const kind = officialModelKind(info)
  const input = { text: false, image: false, audio: false, video: false, pdf: false }
  const output = { text: false, image: false, audio: false, video: false, pdf: false }
  for (const key of info.input instanceof Set ? info.input : []) {
    if (key in input) input[key] = true
  }
  for (const key of info.output instanceof Set ? info.output : []) {
    if (key in output) output[key] = true
  }
  const hasModalities =
    Object.values(input).some(Boolean) || Object.values(output).some(Boolean)
  if (!kind && !hasModalities) return null

  const capabilities = new Set(
    (Array.isArray(info.capabilities) ? info.capabilities : [])
      .map((value) => text(value).toLowerCase())
      .filter(Boolean),
  )
  const features = (Array.isArray(info.features) ? info.features : []).map((value) =>
    text(value).toLowerCase(),
  )
  const chat = ["text", "vision", "multimodal", "audio"].includes(kind)
  const textOutput =
    kind === "text" ||
    kind === "vision" ||
    kind === "multimodal" ||
    (kind === "audio" && (output.text || output.size === 0))
  let temperature = false
  let reasoning = capabilities.has("reasoning")
  let toolcall = features.some((feature) => /function[-_ ]?call|tool[-_ ]?call/.test(feature))
  if (chat) {
    temperature = true
    toolcall ||= capabilities.has("tg")
    if (!input.text && !input.image && !input.audio && !input.video) input.text = true
  }
  if (textOutput) output.text = true
  if (["image", "video", "embedding", "tts"].includes(kind)) {
    if (!input.text && !input.image && !input.audio && !input.video) input.text = true
  }
  if (kind === "asr") {
    input.audio = true
    for (const key of Object.keys(output)) output[key] = false
  } else if (kind === "tts") {
    for (const key of ["text", "image", "video", "pdf"]) output[key] = false
    output.audio = true
  } else if (kind === "embedding") {
    for (const key of Object.keys(output)) output[key] = false
  } else if (kind === "image") {
    for (const key of ["text", "audio", "video", "pdf"]) output[key] = false
    output.image = true
  } else if (kind === "video") {
    for (const key of ["text", "image", "pdf"]) output[key] = false
    output.video = true
  }
  return { kind, input, output, temperature, reasoning, toolcall }
}

function fallbackModelCapabilities(kind) {
  const input = { text: false, image: false, audio: false, video: false, pdf: false }
  const output = { text: false, image: false, audio: false, video: false, pdf: false }
  let temperature = false
  let reasoning = false
  let toolcall = false

  if (kind === "text") {
    temperature = true
    reasoning = true
    toolcall = true
    input.text = true
    output.text = true
  } else if (kind === "vision") {
    temperature = true
    reasoning = true
    toolcall = true
    input.text = true
    input.image = true
    output.text = true
    output.image = true
    output.video = true
  } else if (kind === "multimodal") {
    temperature = true
    reasoning = true
    toolcall = true
    input.text = true
    input.image = true
    input.audio = true
    input.video = true
    output.text = true
    output.audio = true
  } else if (kind === "image") {
    input.text = true
    input.image = true
    output.image = true
  } else if (kind === "video") {
    input.text = true
    input.image = true
    input.audio = true
    output.video = true
  } else if (kind === "embedding" || kind === "rerank") {
    input.text = true
  } else if (kind === "audio") {
    temperature = true
    input.text = true
    input.audio = true
    output.text = true
    output.audio = true
  } else if (kind === "tts") {
    input.text = true
    output.audio = true
  } else if (kind === "asr") {
    input.audio = true
  }
  return { kind, input, output, temperature, reasoning, toolcall }
}

function modelKind(row) {
  const official = officialModelKind(row?.official)
  if (official) return official
  const type = text(row.modelType).toLowerCase()
  if (!type || type === "-") return "text"
  for (const [pattern, kind] of MODEL_TYPE_KINDS) {
    if (pattern.test(type)) return kind
  }
  return "text"
}

function modelTypeLabel(row) {
  const official = row?.official
  const kind = officialModelKind(official)
  if (kind) {
    const labels = {
      text: "文本模型",
      vision: "视觉理解",
      multimodal: "多模态",
      image: "图像生成",
      video: "视频生成",
      embedding: "向量/重排",
      tts: "语音合成",
      asr: "语音识别",
      audio: "语音模型",
    }
    return labels[kind] || text(official?.category) || text(row?.modelType)
  }
  const fallback = modelKind(row)
  const labels = {
    text: "文本模型",
    vision: "视觉/图像/视频",
    multimodal: "多模态",
    image: "图像生成",
    video: "视频生成",
    embedding: "向量/重排",
    rerank: "重排序",
    tts: "语音合成",
    asr: "语音识别",
    audio: "语音模型",
  }
  return labels[fallback] || text(row?.modelType)
}

function modelRows(rows, now = Date.now()) {
  const unique = new Map()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== "object") continue
    const id = text(row.modelCode)
    if (!id) continue
    const current = unique.get(id)
    if (!current) {
      unique.set(id, row)
      continue
    }
    const currentAvailable = isAvailableRow(current, now) ? 1 : 0
    const nextAvailable = isAvailableRow(row, now) ? 1 : 0
    const currentRemaining = rowRemaining(current) ?? -1
    const nextRemaining = rowRemaining(row) ?? -1
    if (
      nextAvailable > currentAvailable ||
      (nextAvailable === currentAvailable && nextRemaining > currentRemaining)
    ) {
      unique.set(id, row)
    }
  }
  return [...unique.values()]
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
  "qwen4-max": { context: 1_000_000, output: 262_144 },
  "qwen4-35b-a3b": { context: 1_000_000, output: 65_536 },
  "qwen3.7-plus": { context: 1_000_000, output: 65_536 },
  "qwen3.7-max": { context: 1_000_000, output: 65_536 },
  "glm-5.4": { context: 1_000_000, output: 131_072 },
  "glm-5.3": { context: 1_000_000, output: 131_072 },
  "kimi-k3.1-pro": { context: 256_000, output: 32_000 },
  "deepseek-v4.1-flash": { context: 384_000, output: 384_000 },
  "deepseek-v4.1-flash-1017": { context: 384_000, output: 384_000 },
  "qwen-mt-uni": { context: 128_000, output: 8_192 },
  "decision-model": { context: 128_000, output: 8_192 },
}

function makeModel(id, row, baseURL, catalog) {
  const known = MODEL_INFO[id] ?? {}
  const kind = modelKind(row)
  const official = officialModelCapabilities(row?.official)
  const caps = official ?? fallbackModelCapabilities(kind)
  const attachment = caps.input.image
  return {
    id,
    name: text(row?.official?.name) || text(catalog?.name) || prettyModelName(id),
    api: { id, url: baseURL, npm: SDK },
    limit: {
      context:
        finite(catalog?.context_length) ??
        finite(row?.official?.context) ??
        known.context ??
        256_000,
      output: known.output ?? finite(row?.official?.outputLimit) ?? 32_000,
    },
    capabilities: {
      temperature: caps.temperature,
      reasoning: caps.reasoning,
      attachment,
      toolcall: caps.toolcall,
      input: caps.input,
      output: caps.output,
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
  if (error?.code === "cli-failed" || error?.code === "cli-not-logged-in") return error.message
  if (error?.name === "AbortError") return "请求已取消"
  const message = text(error?.message)
  if (isLoginError(error)) return message || "百炼登录已过期，请重新登录"
  if (message) return message
  if (text(error?.hint)) return error.hint
  return text(error?.message) || "请求失败"
}

function installFailureText(failures) {
  const output = failures.filter(Boolean).join("\n")
  if (/EACCES|EPERM|permission denied/i.test(output)) {
    return "自动安装 bailian CLI 失败：当前用户没有写入安装目录的权限"
  }
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network|socket hang up/i.test(output)) {
    return "自动安装 bailian CLI 失败：无法连接 npm registry，请检查网络或代理"
  }
  return "自动安装 bailian CLI 失败，请检查安装目录和包管理器。"
}

function debugLog(scope, error) {
  if (!process.env.MAGPIE_BAILIAN_DEBUG) return
  const detail = ["ENOENT", "EACCES", "EPERM", "ECONNREFUSED", "ETIMEDOUT", "cli-timeout", "cli-failed"].includes(error?.code) ? error.code : "操作失败"
  console.error(`[bailian] ${scope}: ${detail}`)
}

function accountLabel(key, workspaceName) {
  return [key.description, key.alias, workspaceName, key.maskedKey].filter(Boolean).join(" · ") || `百炼 API Key ${key.id}`
}

export async function BailianAuthPlugin({ client, magpie } = {}, options = {}) {
  const fetchImpl = typeof options.fetch === "function" ? options.fetch : (...args) => globalThis.fetch(...args)
  const now = typeof options.now === "function" ? options.now : () => Date.now()
  const homeDir = text(options.bailianHome) || bailianHome()
  const accountsHome =
    options.accountsHome === false ? "" : text(options.accountsHome) || userHome()
  const explicitCli = text(options.cliCommand) || text(process.env.BAILIAN_CLI)
  const cliCommand = explicitCli || "bl"
  const cliWorkdir = text(options.cliWorkdir) || undefined
  const keysCache = new Map()
  const workspacesCache = new Map()
  const workspaceScopesCache = new Map()
  const quotaCache = new Map()
  const modelTypesCache = { at: 0, map: new Map() }
  let modelTypesFailedAt = 0
  let modelTypesLoading = null
  let autoStopRunning = false
  let autoStopResult = null

  const cliRunner = typeof options.runCli === "function" ? options.runCli : runProcess
  const injectedRunner = typeof options.runCli === "function"
  const spawnCli = typeof options.spawn === "function" ? options.spawn : spawn
  const listenImpl = typeof options.listen === "function" ? options.listen : listenForCallback
  const inContainer =
    typeof options.inContainer === "boolean" ? options.inContainer : await isContainerRuntime()
  const cli = { path: null, installing: null, installError: null }
  const lastHomeFile =
    !injectedRunner && userHome() ? path.join(userHome(), ".magpie", "bailian-last-home") : ""
  let lastLoginHome = homeDir
  let clientCreateHome = ""
  let clientCreateAt = 0
  if (lastHomeFile) {
    try {
      lastLoginHome = text(await readFile(lastHomeFile, "utf8")) || homeDir
    } catch {
      // No previous login home.
    }
  }
  const login = {
    child: null,
    url: "",
    pending: false,
    generation: 0,
    output: "",
    exitCode: null,
    exited: false,
    callbackError: "",
    home: homeDir,
  }

  function accountHome(auth) {
    return text(auth?.metadata?.cliHome) || homeDir
  }

  // Each sign-in gets its own CLI config dir, so adding an account never
  // reuses the previous account's OAuth session.
  async function newLoginHome() {
    const base = accountsHome
    if (!base) return homeDir
    const dir = path.join(base, ".magpie", "bailian-accounts", randomUUID())
    await mkdir(dir, { recursive: true, mode: 0o700 })
    return dir
  }

  // The API-key method reuses the most recent sign-in, so remember it across
  // restarts and an account can keep adding more of its own keys.
  async function rememberLoginHome(home) {
    lastLoginHome = home
    if (!lastHomeFile) return
    try {
      await mkdir(path.dirname(lastHomeFile), { recursive: true })
      await writeFile(lastHomeFile, `${home}\n`, "utf8")
    } catch {
      // Remembering the home is best-effort.
    }
  }

  // The client-browser OAuth flow ends in a callback, after which Magpie
  // cannot show another prompt. Keep the CLI session in memory so a Retry
  // can finish creating the key without authorizing the account again.
  function clearClientCreateHome(home = clientCreateHome) {
    if (!clientCreateHome || !home || clientCreateHome === home) {
      clientCreateHome = ""
      clientCreateAt = 0
    }
  }

  function pendingClientCreateHome() {
    if (!clientCreateHome) return ""
    if (now() - clientCreateAt <= CLIENT_CREATE_RETRY_TTL) return clientCreateHome
    clearClientCreateHome()
    return ""
  }

  function cliEnv(home = homeDir) {
    const env = { ...process.env }
    if (home) env.BAILIAN_CONFIG_DIR = home
    return env
  }

  async function runCli(args, runOptions = {}) {
    const command = await cliPath(runOptions.signal)
    const result = await cliRunner(command.file, [...command.args, ...args], {
      cwd: cliWorkdir,
      env: cliEnv(runOptions.home),
      timeout: runOptions.timeout ?? CLI_TIMEOUT,
      signal: runOptions.signal,
      input: runOptions.input,
    })
    if (!result) throw cliError("无法启动 bailian CLI", { code: "cli-not-found" })
    const failure = cliFailure(result.stderr) || cliFailure(result.stdout)
    if (failure) throw failure
    if (result.code !== 0) {
      throw cliError(
        result.stderr || result.stdout || `百炼 CLI 执行失败（退出码 ${result.code}）`,
        { code: "cli-failed" },
      )
    }
    return result.stdout ?? ""
  }

  async function runCliJson(args, runOptions = {}) {
    const output = await runCli([...args, "--output", "json"], runOptions)
    const json = parseCliJson(output)
    if (json == null) throw cliError("百炼 CLI 返回了无法解析的 JSON", { code: "cli-bad-json" })
    return json
  }

  async function findCli(signal) {
    const base = splitCliCommand(cliCommand)
    if (!base) return null
    const candidates = []
    const add = (file, args = []) => {
      if (!file || candidates.some((item) => item.file === file && item.args.join("\u0000") === args.join("\u0000"))) return
      candidates.push({ file, args })
    }
    if (base.args.length) {
      add(base.file, base.args)
    } else if (injectedRunner) {
      add(base.file)
    } else if (explicitCli) {
      const located = await whichCommand(base.file, cliSearchDirs())
      if (located) add(located)
    } else {
      for (const script of await managedCliScripts()) add(script)
      const located = await whichCommand(base.file, cliSearchDirs())
      if (located) add(located)
    }
    for (const candidate of candidates) {
      for (const invocation of await cliInvocations(candidate, ["--version"])) {
        signal?.throwIfAborted()
        try {
          const result = await cliRunner(invocation.file, invocation.args, {
            cwd: cliWorkdir,
            env: cliEnv(),
            timeout: 30_000,
            signal,
          })
          if (result.code !== 0) continue
          const version = text(result.stdout).match(/\d+\.\d+\.\d+/)?.[0] ?? ""
          return { file: invocation.file, args: invocation.baseArgs, version }
        } catch (error) {
          if (error?.name === "AbortError") throw error
          debugLog("cli.find", error)
        }
      }
    }
    return null
  }

  async function managedCliScripts() {
    if (injectedRunner) return []
    const scripts = []
    for (const dir of cliInstallDirs()) {
      const script = cliInstallScript(dir)
      if (script && !scripts.includes(script) && (await fileExists(script))) scripts.push(script)
    }
    return scripts
  }

  function cliSearchDirs() {
    const dirs = []
    const add = (dir) => {
      if (dir && !dirs.includes(dir)) dirs.push(dir)
    }
    for (const installDir of cliInstallDirs()) {
      add(path.join(installDir, "node_modules", ".bin"))
      add(path.join(installDir, "node_modules", "bailian-cli", "dist"))
    }
    if (process.env.PNPM_HOME) add(process.env.PNPM_HOME)
    if (process.env.LOCALAPPDATA) {
      add(path.join(process.env.LOCALAPPDATA, "pnpm"))
      add(path.join(process.env.LOCALAPPDATA, "pnpm", "bin"))
      add(path.join(process.env.LOCALAPPDATA, "npm"))
    }
    if (process.env.APPDATA) {
      add(path.join(process.env.APPDATA, "npm"))
      add(path.join(process.env.APPDATA, "pnpm"))
    }
    if (process.env.BUN_INSTALL) add(path.join(process.env.BUN_INSTALL, "bin"))
    const home = userHome()
    if (home) {
      add(path.join(home, ".bun", "bin"))
      add(path.join(home, ".local", "bin"))
      add(path.join(home, ".npm-global", "bin"))
    }
    if (process.env.VOLTA_HOME) add(path.join(process.env.VOLTA_HOME, "bin"))
    if (process.env.NVM_SYMLINK) add(process.env.NVM_SYMLINK)
    return dirs
  }

  function cliInstallScript(dir = cliInstallDir()) {
    return dir ? path.join(dir, "node_modules", "bailian-cli", "dist", "bailian.mjs") : ""
  }

  function installEnv(local, dir = cliInstallDir()) {
    const env = cliEnv()
    if (local && dir) {
      env.NPM_CONFIG_PREFIX = dir
      env.NPM_CONFIG_CACHE = path.join(dir, ".npm-cache")
      env.npm_config_prefix = dir
      env.npm_config_cache = path.join(dir, ".npm-cache")
    }
    return env
  }

  async function installCli() {
    const failures = []
    const bun = text(process.env.BUN_INSTALL)
      ? path.join(process.env.BUN_INSTALL, "bin", process.platform === "win32" ? "bun.exe" : "bun")
      : ""
    const candidates = buildInstallCandidates(cliInstallDirs(), bun, bundledBunPath())
    for (const candidate of candidates) {
      try {
        cli.installTarget = candidate.dir || "全局安装目录"
        if (candidate.local && candidate.dir) {
          await mkdir(candidate.dir, { recursive: true })
          await ensurePackageManifest(candidate.dir)
        }
        const located =
          (await whichCommand(candidate.file, cliSearchDirs())) || (injectedRunner ? candidate.file : "")
        if (!located) continue
        for (const invocation of await cliInvocations({ file: located, args: candidate.args })) {
          try {
            const result = await cliRunner(invocation.file, invocation.args, {
              cwd: cliWorkdir,
              env: installEnv(candidate.local, candidate.dir),
              timeout: CLI_INSTALL_TIMEOUT,
            })
            if (result.code !== 0) {
              failures.push(text(result.stderr) || text(result.stdout))
              continue
            }
            const found = await findCli()
            if (found) {
              cli.path = found
              return true
            }
            failures.push(`安装命令已结束，但没有找到可运行的 bailian CLI（${candidate.dir || "全局安装"}）`)
          } catch (error) {
            if (isCliMissing(error)) continue
            failures.push(error?.message ?? String(error))
          }
        }
      } catch (error) {
        if (isCliMissing(error)) continue
        failures.push(error?.message ?? String(error))
      }
    }
    throw cliError(installFailureText(failures), { code: "cli-install-failed" })
  }

  async function cliPath(signal) {
    signal?.throwIfAborted()
    if (cli.path) return cli.path
    const found = await findCli(signal)
    if (!found) {
      throw (
        cli.installError ??
        cliError(
          `没有找到 bailian CLI。${await manualInstallGuide()}`,
          { code: "cli-not-found" },
        )
      )
    }
    cli.path = found
    return found
  }

  function beginInstall() {
    if (!cli.installing) {
      cli.installError = null
      cli.installStartedAt = now()
      cli.installing = installCli().then(() => cli.path)
        .then((found) => {
          if (found) cli.path = found
          else if (!cli.installError) {
            cli.installError = cliError(
              "安装完成但没有找到 bailian CLI。",
              { code: "cli-install-failed" },
            )
          }
          return found
        })
        .catch((error) => {
          cli.installError = error
          return null
        })
        .finally(() => {
          cli.installing = null
        })
    }
    return cli.installing
  }

  async function cliReady() {
    if (cli.path) return true
    if (cli.installing) return false
    const deadline = AbortSignal.timeout(10_000)
    let found
    try {
      found = await findCli(deadline)
    } catch (error) {
      if (deadline.aborted) throw cliError("检查百炼 CLI 版本超时，请在运行 Magpie 的环境执行 bl --version。", { code: "cli-timeout" })
      throw error
    }
    if (!found) return false
    cli.path = found
    return true
  }

  async function manualInstallGuide() {
    const container = await isContainerRuntime()
    const dir = cliInstallDirs()[0]
    for (const manager of ["npm", "pnpm", "bun"]) {
      const executable = await whichCommand(manager, cliSearchDirs())
      if (executable) return installGuide(process.platform, container, dir, manager, executable)
    }
    return installGuide(process.platform, container, dir)
  }

  async function ensurePackageManifest(dir) {
    const manifest = path.join(dir, "package.json")
    if (await fileExists(manifest)) return
    await writeFile(
      manifest,
      `${JSON.stringify({ name: "magpie-bailian-cli", private: true, version: "0.0.0" }, null, 2)}\n`,
      "utf8",
    )
  }

  async function authStatus(signal, timeout, home = lastLoginHome) {
    try {
      return await runCliJson(["auth", "status"], { signal, timeout, home })
    } catch (error) {
      if (isLoginError(error)) return { authenticated: false }
      throw error
    }
  }

  // The CLI prints the authorize page first and the loopback redirect
  // second; only the former is a page to open.
  function oauthUrlOf(output) {
    for (const match of String(output ?? "").matchAll(/https:\/\/[^\s"'<>]+/g)) {
      const raw = match[0].replace(/([?&]code_challenge_method=S256)After$/, "$1")
      if (!raw.startsWith("https://signin.aliyun.com/oauth2/v1/auth?")) continue
      const params = new URL(raw).searchParams
      if (params.get("state") && params.get("code_challenge") && params.getAll("code_challenge_method").length === 1 && params.get("code_challenge_method") === "S256") return raw
    }
    return ""
  }

  function accountLoginUrl() {
    const entry = new URL("https://account.aliyun.com/login/login.htm")
    entry.searchParams.set("oauth_callback", login.url)
    return entry.href
  }

  async function startLogin(fresh = false, signal, home = lastLoginHome) {
    if (login.pending && login.child && !fresh) return true
    if (login.child) {
      closeCallbackServer()
      try {
        login.child.kill("SIGKILL")
      } catch {
        // The process may have exited already.
      }
    }
    const command = await cliPath(signal)
    signal?.throwIfAborted()
    login.pending = true
    login.url = ""
    login.output = ""
    login.exitCode = null
    login.exited = false
    login.callbackError = ""
    login.inputFailed = false
    login.home = text(home) || homeDir
    const generation = ++login.generation
    let child
    try {
      child = spawnCli(command.file, [...command.args, "auth", "login", "--oauth", "--no-browser", "--output", "text"], {
        cwd: cliWorkdir,
        env: cliEnv(login.home),
        windowsHide: true,
        stdio: ["pipe", "pipe", "pipe"],
      })
    } catch (error) {
      login.pending = false
      debugLog("login.spawn", error)
      throw cliError("无法启动百炼 CLI 登录进程", { code: "cli-login-failed" })
    }
    login.child = child
    const collect = () => {
      let buffer = ""
      return (chunk) => {
        if (generation !== login.generation) return
        const part = chunk.toString()
        login.output += part
        if (!login.url) {
          buffer = (buffer + part).slice(-32_768)
          login.url = oauthUrlOf(buffer)
        }
      }
    }
    child.stdout?.on("data", collect())
    child.stderr?.on("data", collect())
    child.stdin?.on?.("error", () => {
      if (generation === login.generation) login.inputFailed = true
    })
    const finish = (code) => {
      if (generation !== login.generation) return
      login.exitCode = typeof code === "number" ? code : null
      login.exited = true
      login.pending = false
      login.child = null
      closeCallbackServer()
    }
    child.on("error", (error) => {
      debugLog("login.error", error)
      finish()
    })
    child.on("close", finish)
    setTimeout(() => {
      if (generation === login.generation && login.child === child) {
        try {
          child.kill("SIGKILL")
        } catch {
          // The process may have exited already.
        }
      }
    }, CLI_LOGIN_TIMEOUT).unref?.()
    return true
  }

  function cliLoginErrorText(output) {
    if (login.callbackError) return login.callbackError
    if (output.trim()) return output
    if (login.inputFailed) return "CLI 输入管道已关闭，回调未能送达。"
    if (login.exited && login.exitCode === 0) return "CLI 已正常退出，但 auth status 未确认控制台会话。请在 Magpie 所在环境检查 bl auth status --output json。"
    if (login.exited) return `CLI ${login.exitCode == null ? "被中断" : `退出码为 ${login.exitCode}`}，没有确认授权成功。`
    return "回调已提交，但等待 CLI 确认登录超时。请检查 Magpie 所在环境能否连接阿里云授权服务。"
  }

  function submitLoginUrl(value) {
    const url = text(value)
    const child = login.child
    if (!url || !child?.stdin?.writable) return false
    if (child.stdin.writableEnded || child.stdin.destroyed) return false
    try {
      login.output = ""
      child.stdin.end(`${url}\n`)
    } catch {
      login.inputFailed = true
      return false
    }
    return true
  }

  function closeCallbackServer() {
    const server = login.server
    login.server = null
    if (!server) return
    try {
      server.close()
    } catch {
      // The server may not be listening.
    }
  }

  async function ensureLogin(signal, home = lastLoginHome) {
    if (await signedIn(home)) return
    throw expired("百炼登录已过期，请重新登录")
  }

  async function signedIn(home = lastLoginHome) {
    const status = await authStatus(undefined, undefined, home)
    return hasConsoleAuth(status)
  }

  async function waitForLogin(signal, timeout = CLI_LOGIN_WAIT_TIMEOUT) {
    const started = Date.now()
    let closedAt = 0
    for (;;) {
      const status = await authStatus(signal, undefined, login.home).catch(() => null)
      signal?.throwIfAborted()
      if (hasConsoleAuth(status)) return true
      if (login.callbackError || login.inputFailed || (login.exited && login.exitCode !== 0)) return false
      if (!login.pending) {
        closedAt ||= Date.now()
        const grace = login.exitCode === 0 ? LOGIN_SETTLE_GRACE : Math.min(LOGIN_SETTLE_GRACE, 5_000)
        if (Date.now() - closedAt >= grace) return false
      }
      if (Date.now() - started >= timeout) return false
      await sleep(LOGIN_POLL_INTERVAL, signal)
    }
  }

  async function waitForLoginUrl(signal) {
    const child = login.child
    const deadline = Date.now() + CLI_LOGIN_URL_TIMEOUT
    try {
      while (!login.url && child && child === login.child && Date.now() < deadline) {
        await sleep(LOGIN_POLL_INTERVAL, signal)
      }
      return Boolean(child && child === login.child && login.url)
    } finally {
      if (child && child === login.child && (!login.url || signal?.aborted)) child.kill()
    }
  }

  async function listenForCallback() {
    if (login.server) return true
    const server = http.createServer((request, response) => {
      const url = new URL(request.url ?? "/", CALLBACK_ORIGIN)
      if (url.pathname !== CALLBACK_PATH) {
        response.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found")
        return
      }
      const query = url.searchParams
      const code = text(query.get("code"))
      const state = text(query.get("state"))
      const error = text(query.get("error_description")) || text(query.get("error"))
      let expectedState = ""
      try {
        expectedState = new URL(login.url).searchParams.get("state") || ""
      } catch {}
      const escape = (value) =>
        String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
      const page = (title, detail) =>
        `<!doctype html><meta charset="utf-8"><title>${title}</title>` +
        `<body style="font:16px/1.6 system-ui;padding:40px">` +
        `<h2>${title}</h2><p>${escape(detail)}</p></body>`
      if (!expectedState || state !== expectedState) {
        response.writeHead(400, { "content-type": "text/html; charset=utf-8" }).end(
          page("回调不属于本次登录", "请回到 Magpie 重新发起登录。"),
        )
        return
      }
      if (error) {
        login.callbackError = error
        response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
          page("登录失败", error),
        )
        return
      }
      if (!code || !state) {
        response.writeHead(400, { "content-type": "text/html; charset=utf-8" }).end(
          page("回调缺少参数", "请重新发起登录。"),
        )
        return
      }
      const callback = new URLSearchParams({ code, state })
      const submitted = submitLoginUrl(`${CALLBACK_ORIGIN}${CALLBACK_PATH}?${callback}`)
      if (!submitted) login.callbackError = cliLoginErrorText(login.output)
      response
        .writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" })
        .end(
          page(
            submitted ? "已收到授权" : "登录进程已结束",
            submitted ? "可以关闭此页面，回到 Magpie 继续。" : "请回到 Magpie 重新发起登录。",
          ),
        )
    })
    try {
      await new Promise((resolve, reject) => {
        server.once("error", reject)
        server.listen(CALLBACK_PORT, CALLBACK_HOST, () => {
          server.off("error", reject)
          resolve()
        })
      })
    } catch (error) {
      debugLog("login.listen", error)
      return false
    }
    login.server = server
    return true
  }

  async function installPrompt() {
    const target = cli.installing ? cli.installTarget || cliInstallDirs()[0] : cliInstallDirs()[0]
    const startedAt = cli.installStartedAt
    const installing = Boolean(cli.installing)
    const seconds = startedAt ? Math.max(0, Math.round((now() - startedAt) / 1000)) : 0
    const message = cli.installError
      ? `${failureMessage(cli.installError)}\n${await manualInstallGuide()}\n完成后点击“检查手动安装结果”。`
      : installing
        ? `安装中… 已用时 ${seconds} 秒。当前目标：${target}。点击“查看安装结果”可检查进度，不会重复安装。`
        : `首次登录需要安装 bailian CLI。优先安装到 ${target}，点“开始安装”即可。`
    return {
      type: "select",
      key: installing ? "installStatus" : "installCli",
      message,
      messages: { zh: message },
      options: cli.installError ? [
        { value: "manual-check", label: "检查手动安装结果", hint: "只检查，不重新下载" },
        { value: "retry", label: "重试安装", hint: "再次尝试自动安装" },
      ] : [
          installing
            ? { value: "check", label: "查看安装结果", hint: "刷新安装状态" }
            : { value: "install", label: "开始安装", hint: "下载 bailian-cli 2.22.0" },
      ],
    }
  }

  async function fetchModelTypes(signal) {
    const page = async (pageNo) => {
      const params = JSON.stringify({
        Api: MODEL_TYPES_API,
        V: "1.0",
        Data: {
          input: {
            pageNo,
            pageSize: MODEL_TYPES_PAGE_SIZE,
            group: false,
          },
          cornerstoneParam: {
            protocol: "V2",
            console: "ONE_CONSOLE",
            productCode: "p_efm",
            switchUserType: 3,
            consoleSite: "BAILIAN_ALIYUN",
          },
        },
      })
      const timeout = AbortSignal.timeout(MODEL_TYPES_TIMEOUT)
      const response = await fetchImpl(MODEL_TYPES_URL, {
        method: "POST",
        headers: {
          accept: "*/*",
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ params, region: MODEL_TYPES_REGION }).toString(),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      })
      if (!response.ok) throw new Error(`模型目录请求失败（HTTP ${response.status}）`)
      let json
      try {
        json = await response.json()
      } catch {
        throw new Error("模型目录返回了无效 JSON")
      }
      const payload = json?.data?.DataV2?.data ?? json?.data?.dataV2?.data
      if (!payload?.success) throw new Error(text(payload?.message) || "模型目录请求失败")
      return payload.data ?? {}
    }

    const first = await page(1)
    const total = finite(first?.total) ?? 0
    const pageCount =
      total > 0 ? Math.min(Math.ceil(total / MODEL_TYPES_PAGE_SIZE), 50) : 1
    const pages = [first]
    if (pageCount > 1) {
      const rest = await Promise.all(
        Array.from({ length: pageCount - 1 }, (_, index) => page(index + 2)),
      )
      pages.push(...rest)
    }

    const map = new Map()
    for (const data of pages) {
      for (const item of Array.isArray(data?.list) ? data.list : []) {
        const id = text(item?.model).toLowerCase()
        if (!id) continue
        map.set(id, {
          category: text(item.category),
          capabilities: Array.isArray(item.capabilities)
            ? item.capabilities.map((value) => text(value)).filter(Boolean)
            : [],
          features: Array.isArray(item.features)
            ? item.features.map((value) => text(value)).filter(Boolean)
            : [],
          input: normalizeModalities(item?.inferenceMetadata?.request_modality),
          output: normalizeModalities(item?.inferenceMetadata?.response_modality),
          name: text(item.name),
          context: finite(item.contextWindow) ?? finite(item.modelInfo?.contextWindow),
          outputLimit: finite(item.maxOutputTokens) ?? finite(item.modelInfo?.maxOutputTokens),
        })
      }
    }
    if (!map.size) throw new Error("模型目录为空")
    return map
  }

  async function loadModelTypes(signal) {
    if (modelTypesCache.map.size && now() - modelTypesCache.at <= MODEL_TYPES_TTL) {
      return modelTypesCache.map
    }
    if (modelTypesFailedAt && now() - modelTypesFailedAt <= MODEL_TYPES_RETRY) {
      return modelTypesCache.map
    }
    if (modelTypesLoading) return modelTypesLoading
    modelTypesLoading = (async () => {
      try {
        const map = await fetchModelTypes(signal)
        modelTypesCache.at = now()
        modelTypesCache.map = map
        modelTypesFailedAt = 0
        return map
      } catch (error) {
        if (error?.name !== "AbortError") modelTypesFailedAt = now()
        debugLog("modelTypes", error)
        return modelTypesCache.map
      } finally {
        modelTypesLoading = null
      }
    })()
    return modelTypesLoading
  }

  async function listQuotaRows(signal, home = lastLoginHome) {
    const json = await runCliJson(["usage", "free", "--all"], { signal, home })
    const list = Array.isArray(json) ? json : Array.isArray(json?.quotas) ? json.quotas : []
    const rows = []
    for (const item of list) {
      if (!item || typeof item !== "object") continue
      const modelCode = firstText(item, ["model", "modelCode", "modelName", "name"])
      const autoStop = String(item.autoStop ?? item.freeTierOnly ?? item.free_tier_only ?? "").trim().toLowerCase()
      if (!modelCode) continue
      const total =
        finite(item.total) ??
        finite(item.quotaInitTotal) ??
        finite(item.quota_total) ??
        finite(item.quotaInit)
      const remaining =
        finite(item.remaining) ??
        finite(item.quotaTotal) ??
        finite(item.quota_remaining) ??
        finite(item.quotaRemaining)
      const usagePercent = finite(item.usagePercent)
      const remainingPercent = finite(item.remainingPercent)
      const used =
        total != null && remaining != null
          ? Math.max(0, total - remaining)
          : total != null && usagePercent != null
            ? (total * usagePercent) / 100
            : null
      rows.push({
        modelCode,
        modelType: firstText(item, ["type", "modelType"]),
        total,
        used,
        remaining:
          remaining ??
          (total != null && remainingPercent != null ? (total * remainingPercent) / 100 : null),
        expiresAt: firstDateText(item, [
          "expires",
          "expireTime",
          "expiresAt",
          "quotaValidityPeriod",
          "quota_validity_period",
        ]),
        status:
          firstText(item, ["quotaStatus", "quota_status"]) ||
          (item.autoStop === true ? "auto-stop" : item.autoStop === false ? "no-auto-stop" : ""),
        freeTierOnly: ["true", "1", "on", "enabled"].includes(autoStop) ? "true"
          : ["false", "0", "off", "disabled"].includes(autoStop) ? "false" : "",
      })
    }
    return rows
  }

  async function loadQuota(auth, signal) {
    const cacheKey = digest(JSON.stringify([auth?.key ?? "", auth?.metadata?.keyId ?? ""]))
    const hit = quotaCache.get(cacheKey)
    if (hit && now() - hit.at < QUOTA_TTL) return { auth, rows: hit.rows }

    const home = accountHome(auth)
    await ensureLogin(signal, home)
    const rows = await listQuotaRows(signal, home)
    const types = await loadModelTypes(signal)
    if (types.size) {
      for (const row of rows) {
        const info = types.get(text(row.modelCode).toLowerCase())
        if (info) row.official = info
      }
    }
    quotaCache.set(cacheKey, { at: now(), rows })
    return { auth, rows }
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
      throw new BailianError("无法连接模型接口验证 API Key，请检查网络和代理。")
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
    const candidates = modelRows(rows, now())
    const available = candidates.filter((row) => isAvailableRow(row, now()))
    const exhaustedModels = candidates.length - available.length
    const availableCount = available.length
    const overview = [
      `有额度 ${availableCount} 个`,
      `用尽/过期 ${exhaustedModels} 个`,
      "仅限中国内地",
    ]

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
    if (autoStopResult && autoStopResult.keyId === auth?.metadata?.keyId) {
      windows.push({ name: "用完即停设置", display: autoStopResult.message, aside: true })
    }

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
      const stopLabel = row.freeTierOnly === "true" ? "是" : row.freeTierOnly === "false" ? "否" : "未知"
      const typeLabel = modelTypeLabel(row)
      windows.push({
        name: `${row.modelCode}${typeLabel ? ` · ${typeLabel}` : ""} · 用完即停：${stopLabel}`,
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
      actions: [{
        id: AUTO_STOP_ACTION,
        label: "用完即停",
      }],
      user: text(auth?.metadata?.name) || text(auth?.metadata?.email) || "阿里百炼",
      renew: "off",
      windows,
    }
  }

  async function listWorkspaces(signal, home = lastLoginHome) {
    const json = await runCliJson(["workspace", "list"], { signal, home })
    const list = Array.isArray(json) ? json : Array.isArray(json?.workspaces) ? json.workspaces : []
    return list.map(mapWorkspace).filter((item) => item.workspaceId || item.endpoint)
  }

  async function getWorkspaces(signal, force = false, home = lastLoginHome) {
    const cacheKey = `workspaces:${home}`
    const hit = workspacesCache.get(cacheKey)
    if (!force && hit && now() - hit.at < KEYS_TTL) return hit.value
    const value = await listWorkspaces(signal, home)
    workspacesCache.set(cacheKey, { at: now(), value })
    return value
  }

  async function listWorkspaceScopes(signal, home = lastLoginHome) {
    const collected = []
    const seen = new Set()
    for (let page = 1; page <= MAX_PAGES; page++) {
      const data = { reqDTO: { pageNo: page, pageSize: PAGE_SIZE } }
      const json = await runCliJson(
        ["console", "call", "--api", LIST_WORKSPACES_API, "--data", JSON.stringify(data)],
        { signal, home },
      )
      const payload = businessPayload(json)
      const pageItems = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.list)
          ? payload.list
          : findArray(payload, (items) => items.some((item) => item?.workspaceId != null))
      const list = Array.isArray(pageItems) ? pageItems : []
      let added = 0
      for (const item of list) {
        const workspace = mapWorkspace(item)
        if (!workspace.workspaceId || seen.has(workspace.workspaceId)) continue
        seen.add(workspace.workspaceId)
        collected.push(workspace)
        added++
      }
      const total = findNumber(payload, ["total", "totalCount"])
      if (!list.length || !added) break
      if (total != null) {
        if (collected.length >= total) break
      } else if (list.length < PAGE_SIZE) {
        break
      }
    }
    return collected
  }

  async function getWorkspaceScopes(signal, force = false, home = lastLoginHome) {
    const cacheKey = `workspace-scopes:${home}`
    const hit = workspaceScopesCache.get(cacheKey)
    if (!force && hit && now() - hit.at < KEYS_TTL) return hit.value
    const value = await listWorkspaceScopes(signal, home)
    workspaceScopesCache.set(cacheKey, { at: now(), value })
    return value
  }

  async function createApiKey(signal, home = lastLoginHome) {
    let scopes = []
    try {
      scopes = await getWorkspaceScopes(signal, false, home)
    } catch (error) {
      debugLog("createWorkspaceScopes", error)
    }

    const target =
      scopes.find((workspace) => workspace.default) || (scopes.length === 1 ? scopes[0] : undefined)

    const args = [
      "console",
      "call",
      "--api",
      CREATE_KEY_API,
      "--data",
      JSON.stringify({
        reqDTO: {
          description: CREATE_KEY_DESCRIPTION,
          authSetModel: { authSetMode: "All" },
        },
      }),
    ]
    if (target?.tenantId) args.push("--console-switch-agent", target.tenantId)
    const json = await runCliJson(args, { signal, home })
    const created = createdKeyInfo(json)
    if (!created.key || isMaskedKey(created.key)) {
      throw new BailianError("百炼未返回新 Key 的完整明文，请到控制台确认后重试")
    }
    const fullKey = cleanKey(created.key)
    const workspaceId = created.workspaceId || target?.workspaceId

    let keys = []
    try {
      keys = await getKeys(signal, true, home)
    } catch (error) {
      if (isLoginError(error)) throw error
      debugLog("createdKeyLookup", error)
    }
    let key =
      (created.id && keys.find((item) => item.id === created.id)) ||
      keys.find((item) => {
        if (workspaceId && item.workspaceId && item.workspaceId !== workspaceId) return false
        return maskedKeyMatches(fullKey, item.maskedKey || item.key)
      })
    if (!key) {
      key = mapKey({
        id: created.id || `created-${digest(fullKey).slice(0, 16)}`,
        apiKeyValue: fullKey,
        workspace_id: workspaceId,
        description: created.description || CREATE_KEY_DESCRIPTION,
      })
    }
    return {
      key: { ...key, key: fullKey, masked: false, maskedKey: maskKey(fullKey) },
      fullKey,
    }
  }

  async function listKeys(signal, home = lastLoginHome) {
    await ensureLogin(signal, home)
    const items = []
    const seen = new Set()
    for (let page = 1; page <= MAX_PAGES; page++) {
      const data = { reqDTO: { pageNo: page, pageSize: PAGE_SIZE } }
      const json = await runCliJson(
        ["console", "call", "--api", LIST_KEYS_API, "--data", JSON.stringify(data)],
        { signal, home },
      )
      const payload = businessPayload(json)
      const pageItems = keyItems(payload)
      let added = 0
      for (const item of pageItems) {
        const key = mapKey(item)
        if (!key.id || seen.has(key.id)) continue
        seen.add(key.id)
        items.push(key)
        added++
      }
      const total = findNumber(payload, ["total", "totalCount"])
      if (!pageItems.length || !added) break
      if (total != null) {
        if (items.length >= total) break
      } else if (pageItems.length < PAGE_SIZE) {
        break
      }
    }
    return items
  }

  async function getKeys(signal, force = false, home = lastLoginHome) {
    const cacheKey = `keys:${home}`
    const hit = keysCache.get(cacheKey)
    if (!force && hit && now() - hit.at < KEYS_TTL) return hit.value
    const value = await listKeys(signal, home)
    keysCache.set(cacheKey, { at: now(), value })
    return value
  }

  async function getKeyDetail(keyId, signal, home = lastLoginHome) {
    for (const data of [
      { reqDTO: { apiKeyId: keyId } },
      { reqDTO: { id: keyId } },
      { apiKeyId: keyId },
      { id: keyId },
    ]) {
      try {
        const json = await runCliJson(
          ["console", "call", "--api", GET_KEY_API, "--data", JSON.stringify(data)],
          { signal, home },
        )
        const item = keyItems(businessPayload(json))[0]
        if (item) return mapKey(item)
      } catch (error) {
        if (isLoginError(error)) throw error
      }
    }
    return null
  }

  async function resolveBaseURL(key, signal, home = lastLoginHome) {
    let endpoint = key.endpoint
    let workspaceName = key.workspaceName
    let workspaces = []
    try {
      workspaces = await getWorkspaces(signal, false, home)
    } catch (error) {
      if (isLoginError(error)) throw error
      debugLog("workspaces", error)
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
      const detail = await getKeyDetail(key.id, signal, home)
      if (detail) {
        endpoint = detail.endpoint
        workspaceName = workspaceName || detail.workspaceName
      }
    }
    if (!endpoint) endpoint = DEFAULT_ENDPOINT
    return {
      endpoint: endpointOrigin(endpoint),
      workspaceName,
      baseURL: baseURLFromEndpoint(endpoint),
      anthropicURL: anthropicURLFromEndpoint(endpoint),
    }
  }

  async function authorize({ signal } = {}, home = lastLoginHome) {
    try {
      await ensureLogin(signal, home)
      const created = await createApiKey(signal, home)
      const key = created.key
      const fullKey = created.fullKey
      const resolved = await resolveBaseURL(key, signal, home)
      await verifyApiKey(resolved.baseURL, fullKey, signal)

      const label = accountLabel(key, resolved.workspaceName)
      const uid = `bailian:${key.id}`
      const stamp = new Date(now()).toISOString()
      const result = {
        type: "success",
        key: fullKey,
        accountId: label,
        uid,
        metadata: {
          keyId: key.id,
          keyMasked: maskKey(fullKey),
          keyDescription: key.description,
          keyAlias: key.alias,
          workspaceId: key.workspaceId,
          workspaceName: resolved.workspaceName,
          endpoint: resolved.endpoint,
          baseURL: resolved.baseURL,
          anthropicURL: resolved.anthropicURL,
          cliHome: home,
          uid,
          parentUid: key.parentUid,
          name: label,
          email: label,
          loginMethod: "oauth",
          cliVersion: cli.path?.version ?? CLI_VERSION,
          signedInAt: stamp,
        },
      }
      clearClientCreateHome(home)
      return result
    } catch (error) {
      return { type: "failed", error: failureMessage(error) }
    }
  }

  async function askInstall(inputs = {}) {
    if (cli.installing) return installPrompt()
    if (await cliReady()) {
      if ((inputs.installCli || inputs.installStatus) && inputs.installDone !== "continue") {
        return {
          type: "select", key: "installDone",
          message: `安装完成：百炼 CLI ${cli.path.version || ""} 已通过验证，可以继续登录。`,
          options: [{ value: "continue", label: "继续登录" }],
        }
      }
      return null
    }
    const choice = text(inputs.installCli)
    if (choice === "retry" || (choice === "install" && !cli.installError)) beginInstall()
    return installPrompt()
  }

  async function finishClientLogin(home, { signal } = {}) {
    const dir = text(home)
    if (!dir) return { type: "failed", error: "阿里云授权已保存，但找不到本次登录的 CLI 会话。" }
    clientCreateHome = dir
    clientCreateAt = now()
    return authorize({ signal }, dir)
  }

  async function finishClientCallback(value, { expectedState = "", child, home, signal } = {}) {
    const pasted = text(value)
    if (pasted) {
      let callback
      try {
        callback = new URL(pasted)
      } catch {}
      const state = callback?.searchParams.get("state") || ""
      if (
        callback?.origin === CALLBACK_ORIGIN &&
        callback.pathname === CALLBACK_PATH &&
        expectedState &&
        callback.searchParams.getAll("state").length === 1 &&
        state === expectedState &&
        callback.searchParams.has("error")
      ) {
        return {
          type: "failed",
          error: callback.searchParams.get("error_description") || callback.searchParams.get("error") || "阿里云未批准本次授权。",
        }
      }
      if (
        callback?.origin !== CALLBACK_ORIGIN ||
        callback.pathname !== CALLBACK_PATH ||
        !expectedState ||
        callback.searchParams.getAll("state").length !== 1 ||
        state !== expectedState ||
        callback.searchParams.getAll("code").length !== 1 ||
        !callback.searchParams.get("code")?.trim()
      ) {
        return { type: "failed", error: "回调地址无效或不属于本次登录。请重新授权，并粘贴含 code 和 state 的完整回调地址。" }
      }
      if (login.child && child !== login.child) return { type: "failed", error: "本次登录进程已结束，请用新授权页面生成的回调地址重试。" }
      const query = new URLSearchParams({ code: callback.searchParams.get("code"), state })
      if (!submitLoginUrl(`${CALLBACK_ORIGIN}${CALLBACK_PATH}?${query}`)) {
        return { type: "failed", error: cliLoginErrorText(login.output) }
      }
    }
    if (login.child && child !== login.child) return { type: "failed", error: "本次登录进程已结束，请重新授权。" }
    if (!(await waitForLogin(signal))) return { type: "failed", error: cliLoginErrorText(login.output) }
    if (login.child && child !== login.child) return { type: "failed", error: "本次登录进程已结束，请重新授权。" }
    return finishClientLogin(home, { signal })
  }

  const clientBrowserMethod = {
    type: "oauth",
    label: inContainer ? "阿里云登录（容器内粘贴回调，自动创建 Key）" : "阿里云登录（自动创建 Key）",
    labels: {
      zh: inContainer ? "阿里云登录（容器内粘贴回调，自动创建 Key）" : "阿里云登录（自动创建 Key）",
      "zh-TW": inContainer ? "阿里雲登入（容器內貼上回呼，自動建立 Key）" : "阿里雲登入（自動建立 Key）",
    },
    async ask(inputs = {}) {
      const install = await askInstall(inputs)
      if (install) return install
      return null
    },
    async authorize(_inputs = {}, { signal } = {}) {
      if (cli.installing) return { type: "failed", error: "百炼 CLI 正在安装，请返回查看安装结果。" }
      const pendingHome = pendingClientCreateHome()
      if (pendingHome) {
        let ready = false
        try {
          ready = await signedIn(pendingHome)
        } catch (error) {
          if (!isLoginError(error)) throw error
        }
        if (ready) {
          return {
            url: "",
            instructions: "授权已保存，正在自动新建百炼 API Key…",
            method: "auto",
            async callback(_value, { signal } = {}) {
              return finishClientLogin(pendingHome, { signal })
            },
          }
        }
        clearClientCreateHome(pendingHome)
      }
      const deadline = AbortSignal.timeout(15_000)
      const startup = signal ? AbortSignal.any([signal, deadline]) : deadline
      let stage = "获取阿里云授权链接"
      let home
      try {
        home = await newLoginHome()
        await rememberLoginHome(home)
        await startLogin(true, startup, home)
        if (!(await waitForLoginUrl(startup))) return { type: "failed", error: login.exited && !login.url ? cliLoginErrorText(login.output) : "百炼 CLI 未返回可用的授权链接。请在 Magpie 所在环境运行 bl auth login --oauth --no-browser 检查登录后重试。" }
      } catch (error) {
        if (signal?.aborted) throw error
        if (deadline.aborted || error?.code === "cli-timeout") return { type: "failed", error: `${stage}超时。请在运行 Magpie 的环境检查 bl --version 和 bl auth status --output json；若均正常，可运行 bl auth login --oauth --no-browser 完成授权。` }
        return { type: "failed", error: failureMessage(error) }
      }
      const target = new URL(login.url)
      if (target.origin !== "https://signin.aliyun.com" || !target.searchParams.get("state")) {
        return { type: "failed", error: "未收到有效的阿里云授权链接，请重新登录。" }
      }
      const child = login.child
      if (!child) return { type: "failed", error: "百炼 CLI 登录进程已结束，请重新授权。" }
      let listening = false
      if (!inContainer) {
        try {
          listening = Boolean(await listenImpl())
        } catch (error) {
          debugLog("login.listen", error)
        }
      }
      if (listening) {
        return {
          url: accountLoginUrl(),
          instructions: "已打开阿里云授权页。完成登录后，插件会自动新建一个百炼 API Key 并直接完成登录，不需要粘贴回调地址或再点重试。",
          method: "auto",
          async callback(value, { signal } = {}) {
            return finishClientCallback(value, {
              expectedState: target.searchParams.get("state"),
              child,
              home,
              signal,
            })
          },
        }
      }
      return {
        url: accountLoginUrl(),
        instructions: inContainer
          ? "Magpie 运行在容器中，客户端浏览器打不开容器的 127.0.0.1 回调。请在下方输入框粘贴完整回调地址（界面可能标为“验证码”，不要只填 code）；完成后插件会自动新建一个百炼 API Key。"
          : "本地回调端口不可用，请在下方输入框粘贴完整回调地址（含 code 和 state）；完成后插件会自动新建一个百炼 API Key。",
        method: "code",
        async callback(value, { signal } = {}) {
          return finishClientCallback(value, {
            expectedState: target.searchParams.get("state"),
            child,
            home,
            signal,
          })
        },
      }
    },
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
          let catalog = null
          const apiKey = text(data.auth?.key)
          if (apiKey) {
            catalog = await listCatalog(baseURL, apiKey, signal).catch((error) => {
              if (isLoginError(error)) throw error
              debugLog("listCatalog", error)
              return null
            })
          }
          const models = {}
          for (const row of modelRows(data.rows, now())) {
            if (!isAvailableRow(row, now())) continue
            models[row.modelCode] = makeModel(row.modelCode, row, baseURL, catalog?.get(row.modelCode))
          }
          return models
        } catch (error) {
          if (isLoginError(error)) return {}
          debugLog("models", error)
          return {}
        }
      },
    },
    auth: {
      provider: PROVIDER,
      icon: ICON,
      maxConcurrency: 8,
      methods: [clientBrowserMethod],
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
              error: failureMessage(error),
              signIn: "expired",
              user: text(auth?.metadata?.name) || text(auth?.metadata?.email) || "阿里百炼",
            }
          }
          debugLog("usage", error)
          return {
            error: failureMessage(error),
            signIn: "kept",
            user: text(auth?.metadata?.name) || text(auth?.metadata?.email) || "阿里百炼",
          }
        }
      },
      async action(getAuth, _provider, { id } = {}) {
        if (id !== AUTO_STOP_ACTION) throw new BailianError("未知的额度卡片操作")
        const auth = await getAuth()
        if (!auth?.metadata?.keyId) throw new BailianError("未能确认卡片账号，请重新登录。")
        if (autoStopRunning) return { message: "上一次设置仍在执行，本次点击已忽略。" }
        autoStopRunning = true
        const status = { keyId: auth.metadata.keyId, message: "正在后台设置用完即停。" }
        autoStopResult = status
        void (async () => {
          try {
            const home = accountHome(auth)
            await ensureLogin(undefined, home)
            const keys = await getKeys(undefined, true, home)
            const key = keys.find((item) => item.id === auth.metadata.keyId)
            if (!key || (auth.metadata.workspaceId && key.workspaceId !== auth.metadata.workspaceId)) {
              status.message = "当前 CLI 账号与卡片不匹配，未修改设置。"
              return
            }
            const args = ["usage", "freetier", "--all", "--on", "--yes"]
            if (key.workspaceId) args.push("--workspace-id", key.workspaceId)
            const results = await runCliJson(args, { timeout: 10 * 60_000, home })
            status.message = Array.isArray(results) && !results.length ? "没有需要设置的免费模型。" : "用完即停已设置完成。"
          } catch (error) {
            status.message = failureMessage(error)
            debugLog("autoStop", error)
          } finally {
            quotaCache.clear()
            autoStopRunning = false
          }
        })()
        return { message: "已开始后台设置用完即停，稍后刷新可查看结果。" }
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

export const _internal = {
  installGuide,
  cliInstallDir,
  cliInstallDirs,
  cliInvocations,
  cliScriptFromShim,
  hasConsoleAuth,
  installCandidates,
  buildInstallCandidates,
  bundledBunPath,
  installFailureText,
  parseCliJson,
  maskedKeyMatches,
  createdKeyInfo,
}
