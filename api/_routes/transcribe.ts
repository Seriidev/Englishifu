import { readFile } from 'fs/promises'
import formidable from 'formidable'
import type { File as FormidableFile } from 'formidable'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from '../_lib/auth.js'
import { audioMimeType } from '../_lib/gemini.js'
import { AsrError, transcribeWithNvidia } from '../_lib/nvidiaAsr.js'
import { rejectIfLimited } from '../_lib/rateLimit.js'

export const config = {
  api: {
    bodyParser: false,
  },
}

/** ~2.5 min of 16 kHz mono WAV; Speaking answers are at most 45 s. */
const MAX_AUDIO_BYTES = 5 * 1024 * 1024

function firstFile(files: formidable.Files, key: string): FormidableFile | undefined {
  const value = files[key]
  if (!value) return undefined
  return Array.isArray(value) ? value[0] : value
}

function parseMultipart(req: VercelRequest): Promise<formidable.Files> {
  const form = formidable({ maxFileSize: MAX_AUDIO_BYTES, multiples: false })
  return new Promise((resolve, reject) => {
    form.parse(req, (err, _fields, files) => {
      if (err) reject(err)
      else resolve(files)
    })
  })
}

/** POST /api/transcribe (multipart `audio`) → `{ transcript, durationSec, model }` via NVIDIA ASR. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (await rejectIfLimited(req, res, 'transcribe', 15, 10 * 60 * 1000)) return

  let files: formidable.Files
  try {
    files = await parseMultipart(req)
  } catch (err) {
    const tooLarge = err instanceof Error && /maxFileSize|exceeded/i.test(err.message)
    return res.status(tooLarge ? 413 : 400).json({
      error: tooLarge ? 'Recording is too long' : 'Could not read the upload',
      code: 'bad_audio',
    })
  }

  const audio = firstFile(files, 'audio')
  if (!audio?.filepath || !audio.size) {
    return res.status(400).json({ error: 'No audio file provided', code: 'bad_audio' })
  }

  try {
    const buffer = await readFile(audio.filepath)
    const mimeType = audioMimeType(audio.mimetype, audio.originalFilename)
    const result = await transcribeWithNvidia(buffer, {
      mimeType,
      filename: audio.originalFilename || 'recording.wav',
    })
    return res.status(200).json({
      transcript: result.text,
      durationSec: result.durationSec,
      model: result.model,
    })
  } catch (err) {
    if (err instanceof AsrError) {
      console.error('[asr]', err.code, err.message)
      return res.status(err.status).json({ error: err.message, code: err.code })
    }
    console.error('[asr] unexpected', err)
    return res.status(500).json({ error: 'Speech recognition failed', code: 'upstream' })
  }
}
