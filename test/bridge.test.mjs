import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { apply } from '../index.js'

const KTR = `<?xml version="1.0" encoding="UTF-8"?>
<transformation>
  <name>t</name>
  <step><name>a</name><type>Dummy</type></step>
</transformation>`

const KTR_EDITED = KTR.replace('<type>Dummy</type>', '<type>Constant</type>')
const KTR_AGENT = KTR.replace('<name>t</name>', '<name>agent</name>')

function makeHarness() {
  const tools = new Map()
  let handler = null
  const ctx = {
    connection: {
      requestRejection() {
        return undefined
      },
      admit() {
        return {}
      },
    },
    inject(_deps, cb) {
      cb({ connection: ctx.connection })
    },
    effect(fn) {
      return fn()
    },
    tools: {
      register(def) {
        tools.set(def.name, def)
        return () => tools.delete(def.name)
      },
    },
    webServer: {
      register(route) {
        handler = route.handler
        return () => {}
      },
    },
  }
  apply(ctx)
  assert.ok(handler, 'route registered')
  return {
    tools,
    request(method, url, body) {
      const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
      req.method = method
      req.url = url
      req.headers = {}
      let status = 0
      let text = ''
      const res = {
        writeHead(code) {
          status = code
        },
        end(chunk) {
          if (chunk) text += chunk.toString()
        },
      }
      return Promise.resolve(handler(req, res)).then(() => ({ status, body: JSON.parse(text) }))
    },
  }
}

test('bridge: read before open, original vs edited, agent write, sync', async () => {
  const h = makeHarness()
  const read = h.tools.get('kettle_read')
  const write = h.tools.get('kettle_write')
  assert.ok(read && write)

  let v = await read.execute({})
  assert.equal(v.open, false)

  // user opens a file
  let r = await h.request('POST', '/kettle-bridge/state', {
    type: 'open', fileName: 'a.ktr', kind: 'transformation', xml: KTR, dirty: false,
  })
  assert.equal(r.status, 200)
  assert.equal(r.body.ok, true)
  v = await read.execute({})
  assert.equal(v.open, true)
  assert.equal(v.fileName, 'a.ktr')
  assert.equal(v.dirty, false)
  assert.equal(v.source, 'original')
  assert.equal(v.xml, KTR)

  // user edits
  r = await h.request('POST', '/kettle-bridge/state', {
    type: 'change', fileName: 'a.ktr', kind: 'transformation', xml: KTR_EDITED, dirty: true,
  })
  assert.equal(r.status, 200)
  v = await read.execute({})
  assert.equal(v.dirty, true)
  assert.equal(v.source, 'edited')
  assert.equal(v.xml, KTR_EDITED)

  // agent writes back
  const before = await read.execute({})
  const w = await write.execute({ xml: KTR_AGENT, expected_version: before.version })
  assert.equal(w.ok, true)
  assert.ok(w.editRev > 0)
  v = await read.execute({})
  assert.equal(v.xml, KTR_AGENT)
  assert.equal(v.source, 'edited')

  // client sync sees the edit
  const s = await h.request('GET', '/kettle-bridge/sync?since=0')
  assert.equal(s.body.ok, true)
  assert.ok(s.body.edit)
  assert.equal(s.body.edit.xml, KTR_AGENT)
  const s2 = await h.request('GET', '/kettle-bridge/sync?since=' + s.body.editRev)
  assert.equal(s2.body.edit, null)

  // stale version is rejected
  await assert.rejects(() => write.execute({ xml: KTR, expected_version: 1 }), /版本冲突/)

  // client applies agent xml then edits again
  r = await h.request('POST', '/kettle-bridge/state', {
    type: 'change', fileName: 'a.ktr', kind: 'transformation', xml: KTR_EDITED, dirty: true,
  })
  v = await read.execute({})
  assert.equal(v.xml, KTR_EDITED)

  // closing
  r = await h.request('POST', '/kettle-bridge/state', { type: 'close' })
  assert.equal(r.status, 200)
  v = await read.execute({})
  assert.equal(v.open, false)
})

test('bridge: fence rejects, bad xml rejected', async () => {
  const h = makeHarness()
  const write = h.tools.get('kettle_write')
  await h.request('POST', '/kettle-bridge/state', {
    type: 'open', fileName: 'a.ktr', kind: 'transformation', xml: KTR, dirty: false,
  })
  await assert.rejects(() => write.execute({ xml: 'not xml at all' }), /根元素|XML/)
  await assert.rejects(() => write.execute({ xml: '' }), /不能为空/)
})

test('bridge: original preserved when dirty flips back', async () => {
  const h = makeHarness()
  const read = h.tools.get('kettle_read')
  await h.request('POST', '/kettle-bridge/state', {
    type: 'open', fileName: 'a.ktr', kind: 'transformation', xml: KTR, dirty: false,
  })
  await h.request('POST', '/kettle-bridge/state', {
    type: 'change', fileName: 'a.ktr', kind: 'transformation', xml: KTR_EDITED, dirty: true,
  })
  await h.request('POST', '/kettle-bridge/state', {
    type: 'change', fileName: 'a.ktr', kind: 'transformation', xml: KTR, dirty: false,
  })
  const v = await read.execute({})
  assert.equal(v.source, 'original')
  assert.equal(v.xml, KTR)
})
