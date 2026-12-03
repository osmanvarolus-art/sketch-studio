// Pre-draw gate: every shape is checked BEFORE it reaches the canvas. Rejected briefs draw nothing.
// Rules: (1) inside the frame box, (2) has round + z, (3) does not cover a protected region unless it declares covers:[name] or part:name.
export const COMMANDS = new Set(['view', 'lock', 'move', 'undo-round', 'preview'])

export function bbox(s) {
  if (s.type === 'line' || s.type === 'arrow') {
    const xs = (s.points || [[0, 0]]).map((p) => p[0]), ys = (s.points || [[0, 0]]).map((p) => p[1])
    return [s.x + Math.min(...xs), s.y + Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]
  }
  if (s.type === 'text') {
    const fs = s.fontSize || 20, lines = String(s.text || '').split('\n')
    return [s.x, s.y, Math.max(...lines.map((l) => l.length)) * fs * 0.55, lines.length * fs * 1.25]
  }
  return [s.x, s.y, s.width || 0, s.height || 0]
}

function overlap(a, b) {
  const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])
  const h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])
  return w > 0 && h > 0 ? w * h : 0
}

// cfg = { frame: [x,y,w,h], regions: [{name, box:[x,y,w,h], z}], maxCover: 0.04 }
export function checkBrief(round, items, cfg) {
  const errors = []
  if (!Number.isInteger(round) || round < 0) errors.push('round must be a non-negative integer')
  if (!Array.isArray(items) || !items.length) errors.push('items must be a non-empty array')
  const [fx, fy, fw, fh] = cfg.frame
  ;(items || []).forEach((s, i) => {
    if (COMMANDS.has(s.type)) return
    const tag = `item ${i} (${s.type})`
    const nums = ['x', 'y'].concat(s.type === 'line' || s.type === 'arrow' || s.type === 'text' ? [] : ['width', 'height'])
    const bad = nums.filter((k) => !Number.isFinite(s[k]))
    if (bad.length) { errors.push(`${tag}: missing or non-numeric ${bad.join(', ')}`); return }
    if ((s.type === 'line' || s.type === 'arrow') && !(Array.isArray(s.points) && s.points.length >= 2 && s.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))))
      { errors.push(`${tag}: line needs points [[x,y],...] with at least 2 numeric points`); return }
    if (typeof s.z !== 'number') errors.push(`${tag}: missing numeric z (layer)`)
    const b = bbox(s)
    if (b[0] < fx || b[1] < fy || b[0] + b[2] > fx + fw || b[1] + b[3] > fy + fh)
      errors.push(`${tag}: outside the frame (bbox ${b.map(Math.round)})`)
    for (const r of cfg.regions || []) {
      if (s.part === r.name || (s.covers || []).includes(r.name)) continue
      if (typeof s.z === 'number' && s.z <= r.z) continue // drawn behind the region: cannot cover it
      const area = r.box[2] * r.box[3]
      const frac = overlap(b, r.box) / area
      if (frac > (cfg.maxCover ?? 0.04)) errors.push(`${tag}: would cover "${r.name}" (${Math.round(frac * 100)}% of it, z ${s.z} > ${r.z}); lower z, move it, or declare covers:["${r.name}"]`)
    }
  })
  return { ok: errors.length === 0, errors }
}
