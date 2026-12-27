import type { VercelRequest, VercelResponse } from '@vercel/node'
import { applyCors } from '../_lib/auth.js'

function allowedQuery(value: unknown) {
  if (typeof value !== 'string' || value.length > 400) return null
  if (!/^[A-Za-z0-9._~%=&+-]*$/.test(value)) return null
  return value
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const query = allowedQuery(
    typeof req.query.q === 'string' ? req.query.q : '',
  )
  if (query == null) return res.status(400).json({ error: 'Invalid catalog query' })

  try {
    const upstream = await fetch(`https://gutendex.com/books/?${query}`, {
      headers: { 'User-Agent': 'Englishcore/1.0 (library catalog)' },
    })
    if (!upstream.ok) {
      return res.status(502).json({ error: 'Could not load the catalog' })
    }
    const data = await upstream.json()
    res.setHeader('Cache-Control', 'public, max-age=300')
    return res.status(200).json(data)
  } catch {
    return res.status(502).json({ error: 'Could not load the catalog' })
  }
}
