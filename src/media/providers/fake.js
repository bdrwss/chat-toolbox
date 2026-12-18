// Explicit-opt-in fake provider for tests only; not advertised in normal lists.

import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { MEDIA_DEFAULTS } from '../contracts.js'
import { artifactFromPath, boundedError, sleep } from './_shared.js'
import { TINY_PNG_BASE64 } from './tiny-png.js'
const FAKE_MP4_BYTES = Buffer.from('FAKE-MP4-BYTES-NOT-PLAYABLE\n')

let counter = 0

export const fakeProvider = {
  id: 'fake',
  label: 'Fake (test only)',
  supports: { image: true, video: true, references: true },

  async generate(request = {}) {
    const kind = request.kind === 'video' ? 'video' : 'image'
    const outputDir = resolve(request.outputDir || MEDIA_DEFAULTS.mediaOutputDir)
    await mkdir(outputDir, { recursive: true })
    const remoteTaskId = `fake-${++counter}`
    request.onRemoteTask?.(remoteTaskId)

    const delay = Math.max(0, Number(request.fakeDelayMs) || 0)
    const steps = 3
    for (let i = 1; i <= steps; i += 1) {
      if (delay) await sleep(delay / steps, request.signal)
      request.onProgress?.({ status: 'running', progress: i / steps, remoteTaskId })
    }
    if (request.fakeFail) {
      throw boundedError(typeof request.fakeFail === 'string' ? request.fakeFail : 'fake failure requested', 'FAKE_FAILURE')
    }

    let filePath
    if (kind === 'image') {
      filePath = join(outputDir, `${request.filePrefix || 'fake'}-${remoteTaskId}.png`)
      await writeFile(filePath, Buffer.from(TINY_PNG_BASE64, 'base64'))
    } else {
      filePath = request.outputPath
        ? resolve(request.outputPath)
        : join(outputDir, `${request.filePrefix || 'fake'}-${remoteTaskId}.mp4`)
      await mkdir(dirname(filePath), { recursive: true })
      if (request.fakeVideoSource) {
        await copyFile(resolve(request.fakeVideoSource), filePath)
      } else {
        await writeFile(filePath, FAKE_MP4_BYTES)
      }
    }

    const artifact = await artifactFromPath(filePath, {
      mime: kind === 'image' ? 'image/png' : 'video/mp4',
    })
    request.onProgress?.({ status: 'completed', progress: 1, remoteTaskId })
    return { remoteTaskId, artifacts: [artifact] }
  },
}
