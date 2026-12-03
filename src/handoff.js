// Handoff module: PNG blob -> disk (captures/capture-NNN.png and captures/latest.png). Claude reads the file.
export async function sendCapture(blob) {
  const res = await fetch('/api/capture', { method: 'POST', body: blob })
  return res.json()
}
