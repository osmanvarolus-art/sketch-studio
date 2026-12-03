// v2 page: layered (z) agent drawing, round tags + undo, push events, preview, viewport capture, receipts.
import React, { useRef, useState, useEffect, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import { Excalidraw, convertToExcalidrawElements, exportToCanvas, getCommonBounds } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import { captureScene } from './capture.js'
import { sendCapture } from './handoff.js'

// One port, many canvases: ?canvas=<name>. Only the page opened with ?painter=1 draws; every other page is view-only.
const params = new URLSearchParams(location.search)
const CANVAS = params.get('canvas') || 'paris'
const PAINTER = params.get('painter') === '1'
const LEGACY = params.get('import') || (CANVAS === 'paris' ? 'sketch-to-build-v2-scene' : null)
const q = (p) => p + (p.includes('?') ? '&' : '?') + 'canvas=' + encodeURIComponent(CANVAS)

// Scene lives on the server (scene-data.json per canvas). A legacy browser-only scene is uploaded once.
async function loadScene() {
  try {
    const d = await (await fetch(q('/api/scene-data'))).json()
    if (d && d.elements) return d
  } catch (e) { /* server restarting */ }
  try {
    const old = LEGACY && JSON.parse(localStorage.getItem(LEGACY) || 'null')
    if (old && old.elements && old.elements.length) {
      await fetch(q('/api/scene-data'), { method: 'POST', body: JSON.stringify({ elements: old.elements, files: old.files || {}, frame: null, imported_from: LEGACY }) })
      return old
    }
  } catch (e) { /* no legacy scene */ }
  return null
}
const initial = loadScene().then((d) => (d ? { elements: d.elements, files: d.files, scrollToContent: true, _frame: d.frame } : null))
let saveTimer
const frameRef = { current: null }
function saveScene(elements, appState, files) {
  if (!PAINTER) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    fetch(q('/api/scene-data'), { method: 'POST', body: JSON.stringify({ elements: elements.filter((e) => !e.isDeleted), files, frame: frameRef.current }) })
  }, 800)
}

const zOf = (e) => (e.customData && typeof e.customData.z === 'number' ? e.customData.z : 50)
// Stable sort by layer: the gate checks z, the page enforces it. Newest no longer means "in front".
const byLayer = (els) => els.map((e, i) => [e, i]).sort((a, b) => zOf(a[0]) - zOf(b[0]) || a[1] - b[1]).map((p) => p[0])
const bump = (e, patch) => ({ ...e, ...patch, version: e.version + 1, versionNonce: Math.floor(Math.random() * 2 ** 31) })

function build(items, round) {
  const out = []
  for (const it of items) {
    const { z, part, covers, id, ...skel } = it
    // Excalidraw needs the first point of a line at [0,0]; shift absolute points into x/y instead of losing them.
    if ((skel.type === 'line' || skel.type === 'arrow') && Array.isArray(skel.points) && skel.points.length) {
      const [px, py] = skel.points[0]
      skel.x = (skel.x || 0) + px; skel.y = (skel.y || 0) + py
      skel.points = skel.points.map(([a, b]) => [a - px, b - py])
    }
    for (const el of convertToExcalidrawElements([skel])) out.push({ ...el, locked: true, customData: { z: z ?? 50, round, part: part || null } })
  }
  return out
}

async function pngOf(elements, appState, files, crop) {
  const live = elements.filter((e) => !e.isDeleted)
  const canvas = await exportToCanvas({ elements: live, appState: { ...appState, exportBackground: true, viewBackgroundColor: '#ffffff' }, files, exportPadding: 0 })
  if (!crop) return new Promise((ok) => canvas.toBlob(ok, 'image/png'))
  const [minX, minY] = getCommonBounds(live)
  const out = document.createElement('canvas')
  out.width = Math.max(1, Math.round(crop.w)); out.height = Math.max(1, Math.round(crop.h))
  const g = out.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, out.width, out.height)
  g.drawImage(canvas, minX - crop.x, minY - crop.y)
  return new Promise((ok) => out.toBlob(ok, 'image/png'))
}

function App() {
  const api = useRef(null)
  const frame = frameRef
  const [status, setStatus] = useState(`${CANVAS}: ${PAINTER ? 'PAINTER page (draws)' : 'view-only (updates live)'}`)

  // What the owner's screen shows, in scene coordinates.
  const viewport = () => {
    const s = api.current.getAppState(), z = s.zoom.value
    return { x: -s.scrollX, y: -s.scrollY, w: s.width / z, h: s.height / z, zoom: z, screenW: s.width, screenH: s.height }
  }

  const captureAll = useCallback(async () => {
    const a = api.current
    if (!a) return
    const els = a.getSceneElements(), st = a.getAppState(), files = a.getFiles()
    const { file, n } = await sendCapture(await captureScene(els, st, files), q('/api/capture'))
    const vp = viewport()
    fetch(q('/api/viewport'), { method: 'POST', body: JSON.stringify(vp) })
    fetch(q('/api/view-capture'), { method: 'POST', body: await pngOf(els, st, files, vp) })
    if (frame.current) await fetch(q('/api/frame-capture'), { method: 'POST', body: await pngOf(els, st, files, frame.current) })
    const sum = els.filter((e) => !e.isDeleted).map((e) => ({ id: e.id, type: e.type, ...(([a, b, c, d]) => ({ x: Math.round(a), y: Math.round(b), w: Math.round(c - a), h: Math.round(d - b) }))(getCommonBounds([e])), z: zOf(e), round: e.customData?.round ?? null, part: e.customData?.part ?? null, text: e.text || undefined }))
    fetch(q('/api/scene'), { method: 'POST', body: JSON.stringify(sum) })
    setStatus(`Capture ${n} saved`)
  }, [])

  const fit = (a) => {
    const f = frame.current
    if (!f) return
    const inBox = a.getSceneElements().filter((e) => !e.isDeleted && e.x + e.width / 2 >= f.x && e.x + e.width / 2 <= f.x + f.w && e.y + e.height / 2 >= f.y && e.y + e.height / 2 <= f.y + f.h)
    if (inBox.length) a.scrollToContent(inBox, { fitToViewport: true, viewportZoomFactor: 0.92, animate: false })
  }

  const pull = useCallback(async () => {
    const a = api.current
    if (!a) return
    const batches = await (await fetch(q('/api/draw/next'))).json()
    for (const { round, preview, items } of batches) {
      const shapes = items.filter((it) => !['view', 'lock', 'move', 'undo-round', 'preview'].includes(it.type))
      let els = a.getSceneElements()
      for (const it of items) {
        if (it.type === 'view') frame.current = { x: it.x, y: it.y, w: it.w, h: it.h }
        if (it.type === 'undo-round') els = els.filter((e) => e.customData?.round !== it.round)
        if (it.type === 'move') els = els.map((e) => (e.id === it.id ? bump(e, { x: it.x, y: it.y }) : e))
      }
      const made = build(shapes, round)
      const next = byLayer([...els, ...made])
      if (preview) {
        const blob = await pngOf(next, a.getAppState(), a.getFiles(), frame.current)
        await fetch(q('/api/preview-capture'), { method: 'POST', body: blob })
        setStatus(`Preview of round ${round} ready (${made.length} shapes, not drawn)`)
        continue
      }
      a.updateScene({ elements: next })
      fit(a)
      await new Promise((ok) => setTimeout(ok, 300))
      await captureAll()
      await fetch(q('/api/applied'), { method: 'POST', body: JSON.stringify({ round, ids: made.map((e) => e.id), count: made.length, drawn: made.map((e) => { const [a, b, c, d] = getCommonBounds([e]); return [Math.round(a), Math.round(b), Math.round(c - a), Math.round(d - b)] }), intended: shapes.length, viewport: viewport() }) })
      setStatus(`Round ${round}: ${made.length} shapes drawn`)
    }
  }, [captureAll])

  // Painter: push, not poll (an EventSource is not throttled like timers in a background tab). Viewer: reload on "updated".
  useEffect(() => {
    if (PAINTER) {
      let busy = false
      const run = async () => { if (busy) return; busy = true; try { await pull() } catch (e) { /* server restarting */ } busy = false }
      const es = new EventSource(q('/api/events'))
      es.onmessage = (m) => { if (m.data === 'draw') run() }
      const t = setInterval(run, 5000)
      return () => { es.close(); clearInterval(t) }
    }
    const es = new EventSource('/api/gallery-events')
    es.onmessage = async (m) => {
      const ev = JSON.parse(m.data)
      if (ev.canvas !== CANVAS || !api.current) return
      const d = await (await fetch(q('/api/scene-data'))).json()
      if (d && d.elements) { frame.current = d.frame; api.current.updateScene({ elements: d.elements }); fit(api.current) }
    }
    return () => es.close()
  }, [pull])

  useEffect(() => {
    const onKey = (e) => {
      const t = e.target
      const typing = t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable)
      if (e.key === 'Enter' && !typing && !e.shiftKey) { e.preventDefault(); captureAll() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [captureAll])

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 8, font: '14px sans-serif', display: 'flex', gap: 12, alignItems: 'center' }}>
        <button onClick={captureAll}>Capture (Enter)</button>
        <span>{status}</span>
      </div>
      <div style={{ flex: 1 }}><Excalidraw excalidrawAPI={(x) => (api.current = x)} initialData={initial.then((d) => { if (d) frame.current = d._frame || null; return d })} onChange={saveScene} /></div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
