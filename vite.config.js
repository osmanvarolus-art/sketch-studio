// v2 server: pre-draw gate, round receipts, push events, preview and viewport captures.
// POST /api/draw     {round, items}  -> checked by checker.js; rejected = 422 and nothing drawn; closed round = 409
// POST /api/preview  {round, items}  -> same check, page renders scene+items to captures/preview.png without adding
// GET  /api/events                   -> server-sent events: "draw" whenever the queue has work (no timer throttling)
// GET  /api/draw/next                -> page drains the queue
// POST /api/applied  {round, ids}    -> page receipt; writes rounds/round-N.done.json and closes the round
// POST /api/capture | /api/view-capture | /api/preview-capture -> PNGs in captures/
// POST /api/scene                    -> scene summary (id, type, bbox, z, round, part)
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { checkBrief, bbox, COMMANDS } from './checker.js'

const dir = path.resolve('captures')
const roundsDir = path.resolve('rounds')
const cfgFile = path.resolve('regions.json')
let queue = []
const pending = new Map()
const clients = new Set()
const loadCfg = () => JSON.parse(fs.readFileSync(cfgFile, 'utf8'))
const closed = () => new Set(fs.readdirSync(roundsDir).map((f) => /^round-(\d+)\.done\.json$/.exec(f)).filter(Boolean).map((m) => +m[1]))
const body = (req) => new Promise((ok) => { const c = []; req.on('data', (x) => c.push(x)); req.on('end', () => ok(Buffer.concat(c))) })
const json = (res, code, obj) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(obj)) }
const notify = () => { for (const c of clients) c.write('data: draw\n\n') }
const savePng = (name) => async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, {})
  const buf = await body(req)
  let file = path.join(dir, name), n = null
  if (name === 'capture') {
    n = fs.readdirSync(dir).filter((f) => /^capture-\d+\.png$/.test(f)).length + 1
    file = path.join(dir, `capture-${String(n).padStart(3, '0')}.png`)
    fs.writeFileSync(file, buf); fs.copyFileSync(file, path.join(dir, 'latest.png'))
  } else fs.writeFileSync(file, buf)
  json(res, 200, { file, n })
}

const handoff = () => ({
  name: 'handoff',
  configureServer(server) {
    fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(roundsDir, { recursive: true })
    const use = (p, f) => server.middlewares.use(p, (req, res, next) => (req.url === '/' || req.url.startsWith('/?') ? f(req, res, next) : next()))
    const gate = (preview) => async (req, res) => {
      if (req.method !== 'POST') return json(res, 405, {})
      let b
      try { b = JSON.parse((await body(req)).toString()) } catch (e) { return json(res, 400, { error: String(e) }) }
      const round = b.round, items = b.items
      if (!preview && closed().has(round)) return json(res, 409, { error: `round ${round} is closed (done file exists); send fixes as a new round or undo-round` })
      const r = checkBrief(round, items, loadCfg())
      if (!r.ok) return json(res, 422, { rejected: true, errors: r.errors })
      if (!preview) pending.set(round, items)
      queue.push({ round, preview, items }); notify()
      json(res, 200, { queued: items.length, round, preview })
    }
    use('/api/draw/next', (req, res) => { const q = queue; queue = []; json(res, 200, q) })
    use('/api/draw', gate(false))
    use('/api/preview', gate(true))
    use('/api/events', (req, res) => {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' })
      res.write('data: hello\n\n'); clients.add(res); if (queue.length) notify()
      req.on('close', () => clients.delete(res))
    })
    use('/api/applied', async (req, res) => {
      const b = JSON.parse((await body(req)).toString())
      const asked = (pending.get(b.round) || []).filter((it) => it.type && !COMMANDS.has(it.type))
      b.drift = []
      asked.forEach((it, i) => {
        const want = bbox(it), got = (b.drawn || [])[i]
        if (!got || Math.abs(got[0] - want[0]) > 12 || Math.abs(got[1] - want[1]) > 12) b.drift.push({ item: i, want: want.map(Math.round), got })
      })
      b.verified = b.drift.length === 0 && (b.drawn || []).length === asked.length
      pending.delete(b.round)
      fs.writeFileSync(path.join(roundsDir, `round-${b.round}.done.json`), JSON.stringify({ ...b, at: new Date().toISOString() }, null, 1))
      json(res, 200, {})
    })
    use('/api/scene', async (req, res) => { fs.writeFileSync(path.join(dir, 'scene.json'), await body(req)); json(res, 200, {}) })
    use('/api/viewport', async (req, res) => { fs.writeFileSync(path.join(dir, 'viewport.json'), await body(req)); json(res, 200, {}) })
    use('/api/capture', savePng('capture'))
    use('/api/view-capture', savePng('view.png'))
    use('/api/preview-capture', savePng('preview.png'))
    server.middlewares.use('/captures', (req, res, next) => {
      const f = path.join(dir, path.basename(req.url.split('?')[0]))
      if (!fs.existsSync(f)) return next()
      res.setHeader('content-type', 'image/png'); res.end(fs.readFileSync(f))
    })
  },
})
export default defineConfig({ plugins: [react(), handoff()], server: { watch: { ignored: ['**/captures/**', '**/rounds/**', '**/briefs/**', '**/tools/**'] } } })
