// v2 page: layered (z) agent drawing, round tags + undo, push events, preview, viewport capture, receipts.
import React, { useRef, useState, useEffect, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import { Excalidraw, convertToExcalidrawElements, exportToCanvas, getCommonBounds } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import { captureScene } from './capture.js'
import { sendCapture } from './handoff.js'

const KEY = 'sketch-to-build-v2-scene'
function loadSaved() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (d) return { elements: d.elements, files: d.files, scrollToContent: true }
  } catch (e) { /* no saved scene */ }
  return null
}
let saveTimer
function saveScene(elements, appState, files) {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ elements: elements.filter((e) => !e.isDeleted), files })) } catch (e) { /* quota */ }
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
  const frame = useRef(null)
  const [status, setStatus] = useState('v2: layered agent drawing with a pre-draw gate.')

  // What the owner's screen shows, in scene coordinates.
  const viewport = () => {
    const s = api.current.getAppState(), z = s.zoom.value
    return { x: -s.scrollX, y: -s.scrollY, w: s.width / z, h: s.height / z, zoom: z, screenW: s.width, screenH: s.height }
  }

  const captureAll = useCallback(async () => {
    const a = api.current
    if (!a) return
    const els = a.getSceneElements(), st = a.getAppState(), files = a.getFiles()
    const { file, n } = await sendCapture(await captureScene(els, st, files))
    const vp = viewport()
    fetch('/api/viewport', { method: 'POST', body: JSON.stringify(vp) })
    fetch('/api/view-capture', { method: 'POST', body: await pngOf(els, st, files, vp) })
    const sum = els.filter((e) => !e.isDeleted).map((e) => ({ id: e.id, type: e.type, x: Math.round(e.x), y: Math.round(e.y), w: Math.round(e.width), h: Math.round(e.height), z: zOf(e), round: e.customData?.round ?? null, part: e.customData?.part ?? null, text: e.text || undefined }))
    fetch('/api/scene', { method: 'POST', body: JSON.stringify(sum) })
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
    const batches = await (await fetch('/api/draw/next')).json()
    for (const { round, preview, items } of batches) {
      const shapes = items.filter((it) => !['view', 'lock', 'move', 'undo-round', 'preview'].includes(it.type))
      let els = a.getSceneElements()
      for (const it of items) {
        if (it.type === 'view') frame.current = it
        if (it.type === 'undo-round') els = els.filter((e) => e.customData?.round !== it.round)
        if (it.type === 'move') els = els.map((e) => (e.id === it.id ? bump(e, { x: it.x, y: it.y }) : e))
      }
      const made = build(shapes, round)
      const next = byLayer([...els, ...made])
      if (preview) {
        const blob = await pngOf(next, a.getAppState(), a.getFiles(), frame.current)
        await fetch('/api/preview-capture', { method: 'POST', body: blob })
        setStatus(`Preview of round ${round} ready (${made.length} shapes, not drawn)`)
        continue
      }
      a.updateScene({ elements: next })
      fit(a)
      await new Promise((ok) => setTimeout(ok, 300))
      await captureAll()
      await fetch('/api/applied', { method: 'POST', body: JSON.stringify({ round, ids: made.map((e) => e.id), count: made.length, drawn: made.map((e) => { const [a, b, c, d] = getCommonBounds([e]); return [Math.round(a), Math.round(b), Math.round(c - a), Math.round(d - b)] }), intended: shapes.length, viewport: viewport() }) })
      setStatus(`Round ${round}: ${made.length} shapes drawn`)
    }
  }, [captureAll])

  // Push, not poll: an EventSource is not throttled like timers in a background tab. Slow poll only as a fallback.
  useEffect(() => {
    let busy = false
    const run = async () => { if (busy) return; busy = true; try { await pull() } catch (e) { /* server restarting */ } busy = false }
    const es = new EventSource('/api/events')
    es.onmessage = (m) => { if (m.data === 'draw') run() }
    const t = setInterval(run, 5000)
    return () => { es.close(); clearInterval(t) }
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
      <div style={{ flex: 1 }}><Excalidraw excalidrawAPI={(x) => (api.current = x)} initialData={loadSaved()} onChange={saveScene} /></div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
