/** Download the canvas as a PNG. Returns false if the browser could not make the image. */
export function saveCanvas(canvas: HTMLCanvasElement, fileName: string): Promise<boolean> {
  return new Promise((resolve) => {
    const download = (href: string, done: () => void) => {
      const a = document.createElement('a')
      a.href = href
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      done()
      resolve(true)
    }
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(false)
          return
        }
        const url = URL.createObjectURL(blob)
        // Give the download a moment to start before the URL goes away.
        download(url, () => window.setTimeout(() => URL.revokeObjectURL(url), 1000))
      }, 'image/png')
    } catch {
      resolve(false)
    }
  })
}
