import { execFile } from 'node:child_process'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { app, clipboard, dialog, nativeImage, type BrowserWindow, type NativeImage } from 'electron'
import type { ImageSource } from '../../shared/workspaceTools'

const execute = promisify(execFile)
const maxImageBytes = 20 * 1024 ** 2
const maxImageSide = 4096
let busy = false

async function readImage(path: string): Promise<NativeImage> {
  if ((await stat(path)).size > maxImageBytes) throw new Error('Choose an image smaller than 20 MB.')
  const image = nativeImage.createFromPath(path)
  if (image.isEmpty()) throw new Error('This image couldn’t be read. Try a PNG or JPEG.')
  return image
}

async function captureRegion(window: BrowserWindow): Promise<NativeImage | null> {
  const folder = await mkdtemp(join(tmpdir(), 'jarvis-capture-'))
  const path = join(folder, 'region.png')

  try {
    window.hide()
    await execute('spectacle', ['--background', '--region', '--nonotify', '--release-capture', '--output', path], { timeout: 120000 })
    if (!(await stat(path).catch(() => null))) return null
    return await readImage(path)
  } catch (error) {
    const nativeError = error as NodeJS.ErrnoException & { killed?: boolean }
    if (nativeError.code === 'ENOENT') throw new Error('Screen capture needs KDE Spectacle. You can also choose an image.')
    if (nativeError.killed) throw new Error('Screen selection timed out.')
    throw new Error('Couldn’t capture the region. Try again or choose a screenshot.')
  } finally {
    if (!window.isDestroyed()) {
      window.show()
      window.focus()
    }
    await rm(folder, { recursive: true, force: true })
  }
}

async function selectImage(window: BrowserWindow, source: ImageSource): Promise<NativeImage | null> {
  if (source === 'capture') return captureRegion(window)
  if (source === 'clipboard') {
    for (const item of await clipboard.read()) {
      const type = item.types.find((format) => format === 'image/png' || format === 'image/jpeg')
      if (!type) continue
      const blob = await item.getType(type)
      if (blob.size > maxImageBytes) throw new Error('Use an image smaller than 20 MB.')
      const image = nativeImage.createFromBuffer(Buffer.from(await blob.arrayBuffer()))
      if (!image.isEmpty()) return image
    }
    throw new Error('Copy a screenshot or PNG or JPEG image first.')
  }

  const { filePaths } = await dialog.showOpenDialog(window, {
    title: 'Choose a screenshot',
    properties: ['openFile'],
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg'] }],
  })
  return filePaths[0] ? readImage(filePaths[0]) : null
}

export async function screenshotText(window: BrowserWindow, source: ImageSource): Promise<string | null> {
  if (busy) throw new Error('An image is already being processed.')
  busy = true
  try {
    let image = await selectImage(window, source)
    if (!image) return null

    const { width, height } = image.getSize()
    if (width > maxImageSide || height > maxImageSide) {
      image = image.resize(width >= height ? { width: maxImageSide } : { height: maxImageSide })
    }

    const { createWorker, OEM } = await import('tesseract.js')
    const worker = await createWorker('eng', OEM.LSTM_ONLY, {
      langPath: join(app.getAppPath(), 'node_modules', '@tesseract.js-data', 'eng', '4.0.0_best_int'),
      cacheMethod: 'none',
      errorHandler: () => undefined,
    })
    try {
      const { data } = await worker.recognize(image.toPNG())
      return data.text.trim()
    } catch {
      throw new Error('Couldn’t read the image. Try one with clearer text.')
    } finally {
      await worker.terminate()
    }
  } finally {
    busy = false
  }
}
