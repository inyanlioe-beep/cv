import { copyFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorker } from 'tesseract.js'

type OcrRequest = { images: string[] }

process.once('message', async (request: OcrRequest) => {
  let worker: Awaited<ReturnType<typeof createWorker>> | undefined
  let languageDirectory: string | undefined
  let response: { pages?: { text: string; confidence: number }[]; error?: string } = { error: 'OCR gagal membaca dokumen.' }
  let exitCode = 0
  try {
    languageDirectory = await mkdtemp(join(tmpdir(), 'cv-atelier-tessdata-'))
    await Promise.all(['eng', 'ind'].map((language) => copyFile(
      join(process.cwd(), 'node_modules', '@tesseract.js-data', language, '4.0.0_best_int', `${language}.traineddata.gz`),
      join(languageDirectory!, `${language}.traineddata.gz`),
    )))
    worker = await createWorker('eng+ind', 1, { langPath: languageDirectory, cacheMethod: 'none' })
    const pages: { text: string; confidence: number }[] = []
    for (const image of request.images) {
      const result = await worker.recognize(Buffer.from(image, 'base64'))
      pages.push({ text: result.data.text, confidence: result.data.confidence })
    }
    response = { pages }
  } catch (error) {
    response = { error: error instanceof Error ? error.message : 'OCR gagal membaca dokumen.' }
    exitCode = 1
  } finally {
    if (worker) await worker.terminate()
    if (languageDirectory) await rm(languageDirectory, { recursive: true, force: true })
  }
  process.send?.(response, () => process.exit(exitCode))
})
