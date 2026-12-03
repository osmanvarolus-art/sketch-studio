import React, { useRef, useState, useEffect, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import { Excalidraw, convertToExcalidrawElements } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import { captureScene } from './capture.js'
import { sendCapture } from './handoff.js'

const KEY = 'sketch-to-build-scene'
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

async function imageElement(url, x, y) {
  const blob = await (await fetch(url + '?' + Date.now())).blob()
  const bmp = await createImageBitmap(blob)
  const dataURL = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob) })
  const scale = Math.min(1, 900 / bmp.width)
  const fileId = 'img-' + Date.now()
  return { file: { id: fileId, dataURL, mimeType: 'image/png', created: Date.now() }, el: { type: 'image', fileId, x, y, width: bmp.width * scale, height: bmp.height * scale, status: 'saved' } }
}

function App() {
  const api = useRef(null)
  const frame = useRef(null)
  const [status, setStatus] = useState('Draw freely, then press Enter to capture.')

  const capture = useCallback(async () => {
    const a = api.current
    if (!a) return
    const blob = await captureScene(a.getSceneElements(), a.getAppState(), a.getFiles())
    const { file, n } = await sendCapture(blob)
    const sum = a.getSceneElements().filter((e) => !e.isDeleted).map((e) => ({ id: e.id, type: e.type, x: Math.round(e.x), y: Math.round(e.y), w: Math.round(e.width), h: Math.round(e.height), text: e.text || undefined, color: e.strokeColor }))
    fetch('/api/scene', { method: 'POST', body: JSON.stringify(sum) })
    setStatus(`Capture ${n} saved: ${file}`)
  }, [])

  // Loop step: put the latest capture on a cleared canvas as the new base to draw on top of.
  const useAsBase = useCallback(async () => {
    const a = api.current
    const res = await fetch('/captures/latest.png?' + Date.now())
    const blob = await res.blob()
    if (!res.ok || blob.type !== 'image/png') { setStatus('No capture yet: press Enter on a drawing first.'); return }
    const bmp = await createImageBitmap(blob)
    const scale = Math.min(1, 900 / bmp.width)
    const dataURL = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob) })
    const fileId = 'base-' + Date.now()
    a.addFiles([{ id: fileId, dataURL, mimeType: 'image/png', created: Date.now() }])
    a.updateScene({ elements: convertToExcalidrawElements([{ type: 'image', fileId, x: 0, y: 0, width: bmp.width * scale, height: bmp.height * scale, status: 'saved', locked: true }]) })
    a.scrollToContent(undefined, { fitToViewport: true })
    setStatus('Latest capture is now the base (locked). Draw on top, press Enter.')
  }, [])

  // Agent drawing: poll the queue, append new shapes (never erase), then capture so the agent can look.
  useEffect(() => {
    const t = setInterval(async () => {
      const a = api.current
      if (!a) return
      try {
        const all = await (await fetch('/api/draw/next')).json()
        if (!all.length) return
        const els = []
        let view = null
        for (const it of all) {
          if (it.type === 'view') { view = it; continue }
          // Repair items: move an existing shape by id, or lock every shape inside a box against stray drags.
          if (it.type === 'move') { a.updateScene({ elements: a.getSceneElements().map((e) => (e.id === it.id ? { ...e, x: it.x, y: it.y, version: e.version + 1, versionNonce: Math.floor(Math.random() * 2 ** 31) } : e)) }); continue }
          if (it.type === 'lock') { a.updateScene({ elements: a.getSceneElements().map((e) => { const cx = e.x + e.width / 2, cy = e.y + e.height / 2; return cx >= it.x && cx <= it.x + it.w && cy >= it.y && cy <= it.y + it.h && !e.locked ? { ...e, locked: true, version: e.version + 1, versionNonce: Math.floor(Math.random() * 2 ** 31) } : e }) }); continue }
          if (it.type === 'picture') { const { file, el } = await imageElement(it.url, it.x || 0, it.y || 0); a.addFiles([file]); els.push(el) }
          else els.push(it)
        }
        const made = convertToExcalidrawElements(els)
        if (made.length) a.updateScene({ elements: [...a.getSceneElements(), ...made] })
        // Framing: {"type":"view","x","y","w","h"} fits the viewer's screen to that box (sticky for later rounds).
        if (view) frame.current = view
        const f = frame.current
        if (f) {
          const inBox = a.getSceneElements().filter((e) => !e.isDeleted && e.x + e.width / 2 >= f.x && e.x + e.width / 2 <= f.x + f.w && e.y + e.height / 2 >= f.y && e.y + e.height / 2 <= f.y + f.h)
          if (inBox.length) a.scrollToContent(inBox, { fitToViewport: true, viewportZoomFactor: 0.92, animate: true, duration: 600 })
        }
        setStatus(`Agent drew ${made.length} shapes`)
        setTimeout(capture, 500)
      } catch (e) { /* server restarting */ }
    }, 1000)
    return () => clearInterval(t)
  }, [capture])

  useEffect(() => {
    const onKey = (e) => {
      const t = e.target
      const typing = t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable)
      if (e.key === 'Enter' && !typing && !e.shiftKey) { e.preventDefault(); capture() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [capture])

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 8, font: '14px sans-serif', display: 'flex', gap: 12, alignItems: 'center' }}>
        <button onClick={capture}>Capture (Enter)</button>
        <button onClick={useAsBase}>Use last capture as base</button>
        <span>{status}</span>
      </div>
      <div style={{ flex: 1 }}><Excalidraw excalidrawAPI={(x) => (api.current = x)} initialData={loadSaved()} onChange={saveScene} /></div>
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
