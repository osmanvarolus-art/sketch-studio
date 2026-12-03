// Handoff module: PNG blob -> disk (canvases/<name>/captures/capture-NNN.png). Claude reads the file.
export async function sendCapture(blob, url = '/api/capture') {
  const res = await fetch(url, { method: 'POST', body: blob })
  return res.json()
}
