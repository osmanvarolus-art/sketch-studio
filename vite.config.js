// Sketch Studio server: many named canvases on one port. Every API call carries ?canvas=<name> (default "paris").
// Per canvas: canvases/<name>/{regions.json, scene-data.json, captures/, rounds/, briefs/, journal.md}
// POST /api/draw     {round, items}  -> checked by checker.js; rejected = 422 and nothing drawn; closed round = 409
// POST /api/preview  {round, items}  -> same check, painter page renders scene+items to captures/preview.png
// GET  /api/events?painter=1         -> server-sent events for the ONE painter page of a canvas ("draw")
// GET  /api/draw/next                -> painter page drains the canvas queue
// POST /api/applied  {round, ids}    -> receipt rounds/round-N.done.json, round history PNG, owner notification
// GET/POST /api/scene-data           -> full scene kept on the server (any browser can continue any canvas)
// GET  /api/canvases                 -> list for the gallery; POST /api/canvas-new {name, regions?}
// GET  /api/gallery-events           -> "updated" events for viewers (gallery, view-only canvas pages)
// GET  /c/<canvas>/<file>            -> files of a canvas (captures, receipts); /gallery.html = the owner's page
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { checkBrief, bbox, COMMANDS } from './checker.js'

const root = path.resolve('canvases')
const NAME = /^[a-z0-9][a-z0-9-]{0,40}$/
const state = new Map() // canvas -> {queue, pending, painters:Set}
const viewers = new Set()
const st = (c) => { if (!state.has(c)) state.set(c, { queue: [], pending: new Map(), painters: new Set() }); return state.get(c) }
const dirOf = (c, sub = '') => path.join(root, c, sub)
const exists = (c) => fs.existsSync(path.join(root, c, 'regions.json'))
const canvasOf = (req) => new URL(req.originalUrl || req.url, 'http://x').searchParams.get('canvas') || 'paris'
const ls = (d) => { try { return fs.readdirSync(d) } catch (e) { return [] } }
const closed = (c) => new Set(ls(dirOf(c, 'rounds')).map((f) => /^round-(\d+)\.done\.json$/.exec(f)).filter(Boolean).map((m) => +m[1]))
const body = (req) => new Promise((ok) => { const ch = []; req.on('data', (x) => ch.push(x)); req.on('end', () => ok(Buffer.concat(ch))) })
const json = (res, code, obj) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(obj)) }
const tell = (c) => { for (const p of st(c).painters) p.write('data: draw\n\n') }
const broadcast = (obj) => { for (const v of viewers) v.write(`data: ${JSON.stringify(obj)}\n\n`) }
const pad = (n) => String(n).padStart(2, '0')

function makeCanvas(c, regions) {
  for (const s of ['captures', 'rounds', 'briefs']) fs.mkdirSync(dirOf(c, s), { recursive: true })
  const def = { frame: [1400, 0, 900, 1050], maxCover: 0.04, regions: [], layers: {} }
  if (!fs.existsSync(dirOf(c, 'regions.json'))) fs.writeFileSync(dirOf(c, 'regions.json'), JSON.stringify(regions || def, null, 1))
  if (!fs.existsSync(dirOf(c, 'journal.md'))) fs.writeFileSync(dirOf(c, 'journal.md'), `# ${c} journal\n`)
}

// Owner ping after every round: tools/on-round.sh decides how (desktop notification, voice). Argv, never a shell string.
function notify(c, round, verified, count) {
  if (process.env.STUDIO_NOTIFY === '0') return
  try { spawn(path.resolve('tools/on-round.sh'), [c, String(round), String(verified), String(count)], { detached: true, stdio: 'ignore' }).unref() } catch (e) { /* notifier missing */ }
}

const studio = () => ({
  name: 'studio',
  configureServer(server) {
    fs.mkdirSync(root, { recursive: true })
    const use = (p, f) => server.middlewares.use(p, (req, res, next) => (req.url === '/' || req.url.startsWith('/?') ? f(req, res, next) : next()))
    // Every canvas route: validate the name first (it becomes a directory and a notifier argument).
    const per = (f, { create = false } = {}) => async (req, res, next) => {
      const c = canvasOf(req)
      if (!NAME.test(c)) return json(res, 400, { error: `bad canvas name "${c}" (a-z, 0-9, -)` })
      if (!exists(c)) { if (create) makeCanvas(c); else return json(res, 404, { error: `no canvas "${c}"; create it with POST /api/canvas-new` }) }
      return f(req, res, c, next)
    }
    const gate = (preview) => per(async (req, res, c) => {
      if (req.method !== 'POST') return json(res, 405, {})
      let b
      try { b = JSON.parse((await body(req)).toString()) } catch (e) { return json(res, 400, { error: String(e) }) }
      const { round, items } = b
      if (!preview && closed(c).has(round)) return json(res, 409, { error: `round ${round} of ${c} is closed (done file exists); send fixes as a new round or undo-round` })
      const r = checkBrief(round, items, JSON.parse(fs.readFileSync(dirOf(c, 'regions.json'), 'utf8')))
      if (!r.ok) return json(res, 422, { rejected: true, errors: r.errors })
      const s = st(c)
      if (!preview) s.pending.set(round, items)
      s.queue.push({ round, preview, items }); tell(c)
      json(res, 200, { canvas: c, queued: items.length, round, preview, painter_online: s.painters.size > 0 })
    })
    use('/api/draw/next', per((req, res, c) => { const s = st(c); const q = s.queue; s.queue = []; json(res, 200, q) }))
    use('/api/draw', gate(false))
    use('/api/preview', gate(true))
    use('/api/events', per((req, res, c) => {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' })
      res.write('data: hello\n\n'); const s = st(c); s.painters.add(res); if (s.queue.length) tell(c)
      req.on('close', () => s.painters.delete(res))
    }))
    use('/api/gallery-events', (req, res) => {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' })
      res.write('data: {"hello":true}\n\n'); viewers.add(res)
      const ping = setInterval(() => res.write(': ping\n\n'), 25000)
      req.on('close', () => { clearInterval(ping); viewers.delete(res) })
    })
    use('/api/applied', per(async (req, res, c) => {
      const b = JSON.parse((await body(req)).toString())
      const s = st(c)
      const asked = (s.pending.get(b.round) || []).filter((it) => it.type && !COMMANDS.has(it.type))
      b.drift = []
      asked.forEach((it, i) => {
        const want = bbox(it), got = (b.drawn || [])[i]
        if (!got || Math.abs(got[0] - want[0]) > 12 || Math.abs(got[1] - want[1]) > 12) b.drift.push({ item: i, want: want.map(Math.round), got })
      })
      b.verified = b.drift.length === 0 && (b.drawn || []).length === asked.length
      s.pending.delete(b.round)
      fs.writeFileSync(dirOf(c, `rounds/round-${b.round}.done.json`), JSON.stringify({ canvas: c, ...b, at: new Date().toISOString() }, null, 1))
      const frame = dirOf(c, 'captures/frame.png')
      fs.mkdirSync(dirOf(c, 'rounds'), { recursive: true })
      if (fs.existsSync(frame)) fs.copyFileSync(frame, dirOf(c, `captures/round-${pad(b.round)}.png`))
      broadcast({ canvas: c, round: b.round, verified: b.verified, at: Date.now() })
      notify(c, b.round, b.verified, b.count)
      json(res, 200, {})
    }))
    use('/api/scene-data', per(async (req, res, c) => {
      const f = dirOf(c, 'scene-data.json')
      if (req.method === 'POST') { fs.writeFileSync(f + '.tmp', await body(req)); fs.renameSync(f + '.tmp', f); return json(res, 200, {}) }
      res.setHeader('content-type', 'application/json'); res.end(fs.existsSync(f) ? fs.readFileSync(f) : 'null')
    }))
    use('/api/canvases', (req, res) => {
      const list = fs.readdirSync(root).filter((c) => NAME.test(c) && exists(c)).map((c) => {
        const rounds = [...closed(c)].sort((a, b) => a - b)
        const last = rounds.length ? JSON.parse(fs.readFileSync(dirOf(c, `rounds/round-${rounds.at(-1)}.done.json`), 'utf8')) : null
        const history = ls(dirOf(c, 'captures')).filter((f) => /^round-\d+\.png$/.test(f)).sort()
        return { name: c, rounds, last_at: last?.at || null, last_verified: last?.verified ?? null, history, painter_online: st(c).painters.size > 0 }
      }).sort((a, b) => String(b.last_at).localeCompare(String(a.last_at)))
      json(res, 200, list)
    })
    use('/api/canvas-new', async (req, res) => {
      if (req.method !== 'POST') return json(res, 405, {})
      const b = JSON.parse((await body(req)).toString() || '{}')
      if (!NAME.test(b.name || '')) return json(res, 400, { error: 'name must match a-z, 0-9, -' })
      if (exists(b.name)) return json(res, 409, { error: `canvas ${b.name} exists` })
      makeCanvas(b.name, b.regions); broadcast({ canvas: b.name, created: true }); json(res, 200, { created: b.name })
    })
    const save = (name) => per(async (req, res, c) => {
      if (req.method !== 'POST') return json(res, 405, {})
      const buf = await body(req)
      fs.mkdirSync(dirOf(c, 'captures'), { recursive: true })
      if (name === 'capture') {
        const n = ls(dirOf(c, 'captures')).filter((f) => /^capture-\d+\.png$/.test(f)).length + 1
        const file = dirOf(c, `captures/capture-${String(n).padStart(3, '0')}.png`)
        fs.writeFileSync(file, buf); fs.copyFileSync(file, dirOf(c, 'captures/latest.png')); return json(res, 200, { file, n })
      }
      fs.writeFileSync(dirOf(c, `captures/${name}`), buf); json(res, 200, { file: name })
    })
    use('/api/scene', save('scene.json'))
    use('/api/viewport', save('viewport.json'))
    use('/api/capture', save('capture'))
    use('/api/view-capture', save('view.png'))
    use('/api/frame-capture', save('frame.png'))
    use('/api/preview-capture', save('preview.png'))
    server.middlewares.use('/c', (req, res, next) => {
      const [c, ...rest] = decodeURIComponent(req.url.split('?')[0]).split('/').filter(Boolean)
      if (!NAME.test(c || '') || !exists(c)) return next()
      const name = path.basename(rest.join('/'))
      const f = [dirOf(c, `captures/${name}`), dirOf(c, `rounds/${name}`), dirOf(c, name)].find((p) => fs.existsSync(p) && fs.statSync(p).isFile())
      if (!f) return next()
      const type = { '.png': 'image/png', '.json': 'application/json', '.md': 'text/plain; charset=utf-8' }[path.extname(f)] || 'application/octet-stream'
      res.setHeader('content-type', type); res.setHeader('cache-control', 'no-store'); res.end(fs.readFileSync(f))
    })
    // Old v2 URL kept working: /captures/<file> = canvas "paris".
    server.middlewares.use('/captures', (req, res, next) => {
      const f = dirOf('paris', `captures/${path.basename(req.url.split('?')[0])}`)
      if (!fs.existsSync(f)) return next()
      res.setHeader('content-type', 'image/png'); res.end(fs.readFileSync(f))
    })
  },
})
export default defineConfig({ plugins: [react(), studio()], server: { watch: { ignored: ['**/canvases/**', '**/tools/**', '**/public/**'] } } })
