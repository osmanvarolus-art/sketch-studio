// Dev server plus one tiny endpoint: POST /api/capture saves the PNG so Claude can read it from disk.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

const dir = path.resolve('captures')
let queue = []
const handoff = () => ({
  name: 'handoff',
  configureServer(server) {
    server.middlewares.use('/api/capture', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; return res.end() }
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        const n = fs.readdirSync(dir).filter((f) => /^capture-\d+\.png$/.test(f)).length + 1
        const file = path.join(dir, `capture-${String(n).padStart(3, '0')}.png`)
        fs.writeFileSync(file, Buffer.concat(chunks))
        fs.copyFileSync(file, path.join(dir, 'latest.png'))
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ file, n }))
      })
    })
    // Agent draw endpoint: POST a JSON array of Excalidraw skeleton elements; the page polls /api/draw/next.
    server.middlewares.use('/api/draw/next', (req, res) => {
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(queue)); queue = []
    })
    server.middlewares.use('/api/draw', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; return res.end() }
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        try { const els = JSON.parse(Buffer.concat(chunks).toString()); queue.push(...els); res.end(JSON.stringify({ queued: els.length })) }
        catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: String(e) })) }
      })
    })
    // Scene summary written by the page on every capture, so an agent knows where things are.
    server.middlewares.use('/api/scene', (req, res) => {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => { fs.writeFileSync(path.join(dir, 'scene.json'), Buffer.concat(chunks)); res.end('{}') })
    })
    server.middlewares.use('/captures', (req, res, next) => {
      const f = path.join(dir, path.basename(req.url.split('?')[0]))
      if (!fs.existsSync(f)) return next()
      res.setHeader('content-type', 'image/png'); res.end(fs.readFileSync(f))
    })
  },
})
export default defineConfig({ plugins: [react(), handoff()] })
