// Capture module: canvas scene -> PNG blob. Swap this file to change how a capture is made.
import { exportToBlob } from '@excalidraw/excalidraw'

export async function captureScene(elements, appState, files) {
  return exportToBlob({
    elements: elements.filter((e) => !e.isDeleted),
    appState: { ...appState, exportBackground: true, viewBackgroundColor: '#ffffff' },
    files,
    mimeType: 'image/png',
  })
}
