/**
 * Host half of the DSH Kettle conversion studio.
 *
 * The browser client (client.js) owns parsing, editing, validation and test
 * execution. This host half adds a small bridge so the assistant can read the
 * conversion currently open in the plugin and write edits back into it:
 *
 *  - `/kettle-bridge/state`  (POST) the client pushes `open` / `change` / `close`
 *  - `/kettle-bridge/sync`   (GET)  the client polls for assistant edits
 *  - tools `kettle_read` / `kettle_write` operate on the same state
 *
 * The bridge keeps the original XML captured at open time separate from the
 * current (edited) XML. Reading returns the edited version once the conversion
 * has been edited, and the untouched original otherwise.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const name = 'dsh-kettle'
export const inject = ['webServer', 'connection', 'tools']

const ROUTE = '/kettle-bridge'
const STATE_FILE = path.join(os.homedir(), '.dsh', 'kettle-last-open.json')
const MAX_BODY = 32 * 1024 * 1024

const bridge = {
  open: false,
  fileName: '',
  kind: 'transformation',
  originalXml: '',
  currentXml: '',
  dirty: false,
  version: 0,
  editRev: 0,
  updatedAt: 0,
  savedAt: 0,
}

function loadSavedState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8')
    const data = JSON.parse(raw)
    if (!data || typeof data.fileName !== 'string' || !data.fileName) return
    if (typeof data.originalXml !== 'string' || !data.originalXml) return
    bridge.fileName = data.fileName
    bridge.kind = data.kind === 'job' ? 'job' : 'transformation'
    bridge.originalXml = data.originalXml
    bridge.currentXml = typeof data.currentXml === 'string' && data.currentXml ? data.currentXml : data.originalXml
    bridge.dirty = data.dirty === true
    bridge.savedAt = typeof data.savedAt === 'number' ? data.savedAt : Date.now()
  } catch {
    /* no saved document yet */
  }
}

function persistSavedState() {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true })
    const data = {
      fileName: bridge.fileName,
      kind: bridge.kind,
      originalXml: bridge.originalXml,
      currentXml: bridge.currentXml || bridge.originalXml,
      dirty: bridge.dirty === true,
      savedAt: bridge.savedAt || Date.now(),
    }
    const tmp = STATE_FILE + '.tmp'
    fs.writeFileSync(tmp, JSON.stringify(data), 'utf8')
    fs.renameSync(tmp, STATE_FILE)
  } catch {
    /* persistence is best effort */
  }
}

loadSavedState()

function effectiveXml() {
  return bridge.dirty && bridge.currentXml ? bridge.currentXml : (bridge.originalXml || bridge.currentXml)
}

function effectiveSource() {
  return bridge.open && bridge.dirty ? 'edited' : 'original'
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function readBody(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('请求体过大'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function applyClientState(body) {
  const now = Date.now()
  const xml = typeof body.xml === 'string' ? body.xml : ''
  const fileName = typeof body.fileName === 'string' && body.fileName ? body.fileName : 'kettle.ktr'
  const kind = body.kind === 'job' ? 'job' : 'transformation'
  const type = body.type

  if (type === 'close') {
    bridge.open = false
    bridge.version += 1
    bridge.updatedAt = now
    return
  }

  if (type === 'open' || !bridge.open || fileName !== bridge.fileName || kind !== bridge.kind) {
    bridge.open = true
    bridge.fileName = fileName
    bridge.kind = kind
    bridge.originalXml = xml
    bridge.currentXml = xml
    bridge.dirty = false
  } else {
    bridge.currentXml = xml
    bridge.dirty = body.dirty === true
  }
  bridge.version += 1
  bridge.updatedAt = now
  bridge.savedAt = now
  persistSavedState()
}

function checkedXml(raw) {
  const xml = typeof raw === 'string' ? raw.replace(/^\uFEFF/, '') : ''
  if (!xml.trim()) throw new Error('xml 不能为空')
  const head = xml.trimStart()
  if (head.startsWith('<?xml') || head.startsWith('<')) {
    /* okay */
  } else {
    throw new Error('xml 必须以 XML 文本开头')
  }
  if (!/<(transformation|job)(\s|>)/.test(xml)) {
    throw new Error('xml 根元素必须是 <transformation> 或 <job>')
  }
  return typeof raw === 'string' ? raw : xml
}

function registerTools(ctx) {
  const readTool = {
    name: 'kettle_read',
    description:
      '读取 Kettle 插件里当前打开的转换/作业（.ktr/.job）内容。用户编辑过就返回编辑后的版本，没编辑过返回打开时的原版本（source 字段标明 edited/original）。返回完整 XML、文件名、类型和 version；修改前先用它读取，拿到 version 作为 kettle_write 的 expected_version。',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          open: { type: 'boolean' },
          fileName: { type: 'string' },
          kind: { type: 'string' },
          dirty: { type: 'boolean' },
          source: { type: 'string' },
          version: { type: 'integer' },
          editRev: { type: 'integer' },
          xml: { type: 'string' },
        },
        required: ['open', 'fileName', 'kind', 'dirty', 'source', 'version', 'editRev', 'xml'],
      },
      render(_args, v) {
        if (!v.open) return [{ type: 'text', text: 'Kettle 插件里当前没有打开转换/作业文件。' }]
        const state = v.dirty ? '用户/助手已编辑，返回编辑后的版本' : '未编辑，返回打开时的原版本'
        return [
          {
            type: 'text',
            text:
              '文件: ' + v.fileName + '（' + v.kind + '）\n' +
              '状态: ' + state + '\n' +
              'version: ' + v.version + ', editRev: ' + v.editRev + '\n\n' +
              v.xml,
          },
        ]
      },
    },
    async execute() {
      return {
        open: bridge.open,
        fileName: bridge.open ? bridge.fileName : '',
        kind: bridge.open ? bridge.kind : 'transformation',
        dirty: bridge.open && bridge.dirty,
        source: effectiveSource(),
        version: bridge.version,
        editRev: bridge.editRev,
        xml: bridge.open ? effectiveXml() : '',
      }
    },
  }

  const writeTool = {
    name: 'kettle_write',
    description:
      '用完整 XML 替换 Kettle 插件里当前打开的转换/作业内容。插件客户端约 1 秒内应用并显示为已编辑状态（用户可撤销）。先 kettle_read 拿到 version 并作为 expected_version 传入，避免覆盖用户同时做的修改；版本不一致会报冲突，重新读取后再写。写完后用 kettle_read 确认。',
    parameters: {
      type: 'object',
      properties: {
        xml: { type: 'string', description: '完整的转换（<transformation>）或作业（<job>）XML 文本。' },
        expected_version: { type: 'integer', description: '从 kettle_read 拿到的 version；不传则不校验。' },
      },
      required: ['xml'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean' },
          version: { type: 'integer' },
          editRev: { type: 'integer' },
          dirty: { type: 'boolean' },
        },
        required: ['ok', 'version', 'editRev', 'dirty'],
      },
      render(_args, v) {
        return [
          {
            type: 'text',
            text: '已写入插件（version ' + v.version + '，editRev ' + v.editRev + '），插件约 1 秒内刷新显示。',
          },
        ]
      },
    },
    async execute(args) {
      if (!bridge.open) throw new Error('Kettle 插件里当前没有打开转换/作业文件，无法写入。请先在插件里打开文件。')
      if (args.expected_version !== undefined && args.expected_version !== bridge.version) {
        throw new Error(
          '版本冲突：插件当前 version 为 ' + bridge.version + '，与传入的 expected_version ' +
          args.expected_version + ' 不一致。请重新 kettle_read 后再写。'
        )
      }
      const xml = checkedXml(args.xml)
      bridge.currentXml = xml
      bridge.dirty = xml !== bridge.originalXml
      bridge.version += 1
      bridge.editRev += 1
      bridge.updatedAt = Date.now()
      return { ok: true, version: bridge.version, editRev: bridge.editRev, dirty: bridge.dirty }
    },
  }

  ctx.tools.register(readTool)
  ctx.tools.register(writeTool)
}

function createFence(ctx) {
  let admitThroughProvider
  ctx.inject(['connection.authentication'], (providerCtx) => {
    const connection = providerCtx.connection
    const admit = connection?.admit
    if (typeof admit !== 'function') return
    admitThroughProvider = (req) => {
      const verdict = admit.call(connection, req)
      return !(verdict !== null && typeof verdict === 'object' && 'rejection' in verdict)
    }
  })
  return (req) => {
    const connection = ctx.connection
    if (!connection) return false
    if (typeof connection.requestRejection === 'function') {
      return connection.requestRejection.call(connection, req) === undefined
    }
    if (admitThroughProvider !== undefined) return admitThroughProvider(req)
    if (typeof connection.admit === 'function') {
      const verdict = connection.admit.call(connection, req)
      return !(verdict !== null && typeof verdict === 'object' && 'rejection' in verdict)
    }
    return false
  }
}

export function apply(ctx) {
  registerTools(ctx)

  const fence = createFence(ctx)
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'prefix',
        path: ROUTE,
        handler: async (req, res) => {
          try {
            if (!fence(req)) {
              sendJson(res, 403, { ok: false, error: 'forbidden' })
              return
            }
            const url = new URL(req.url ?? '/', 'http://dsh.internal')
            const sub = url.pathname.startsWith(ROUTE) ? url.pathname.slice(ROUTE.length) : url.pathname

            if (sub === '/state' && req.method === 'POST') {
              const body = JSON.parse((await readBody(req)) || '{}')
              applyClientState(body)
              sendJson(res, 200, { ok: true, version: bridge.version, editRev: bridge.editRev })
              return
            }

            if (sub === '/sync' && (req.method === 'GET' || req.method === 'HEAD')) {
              const since = Number(url.searchParams.get('since')) || 0
              const hasEdit = bridge.open && bridge.editRev > since
              sendJson(res, 200, {
                ok: true,
                open: bridge.open,
                fileName: bridge.open ? bridge.fileName : '',
                kind: bridge.open ? bridge.kind : 'transformation',
                version: bridge.version,
                editRev: bridge.editRev,
                edit: hasEdit ? { rev: bridge.editRev, xml: bridge.currentXml } : null,
                saved:
                  bridge.fileName && bridge.originalXml
                    ? {
                        fileName: bridge.fileName,
                        kind: bridge.kind,
                        originalXml: bridge.originalXml,
                        currentXml: bridge.currentXml || bridge.originalXml,
                        dirty: bridge.dirty === true,
                        savedAt: bridge.savedAt || 0,
                      }
                    : null,
              })
              return
            }

            sendJson(res, 404, { ok: false, error: 'not found' })
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err && err.message ? err.message : String(err) })
          }
        },
      }),
    'kettle.bridge'
  )
}
