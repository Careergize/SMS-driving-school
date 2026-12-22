import { backendFetch, isAllowedOrigin } from './backend-api.mjs'
import { handleGoogleReviews } from './google-reviews.mjs'

export async function handlePublicApi(request, response) {
  if (await handleGoogleReviews(request, response)) return true
  const url = new URL(request.url, 'http://localhost')
  const winnerPhoto = /^\/api\/catalog\/winners\/[1-9]\d{0,17}\/photo\/$/.test(url.pathname)
  const publicWinners = url.pathname === '/api/catalog/winners/public/'
  const methods = { '/api/branches/public/': 'GET', '/api/catalog/': 'GET', '/api/enquiries/': 'POST' }
  const method = winnerPhoto || publicWinners ? 'GET' : Object.hasOwn(methods, url.pathname) && methods[url.pathname]
  if (!method) return false

  if (request.method !== method) {
    response.writeHead(405, { Allow: method }).end()
    return true
  }
  if (method === 'POST' && !isAllowedOrigin(request)) {
    response.writeHead(403).end()
    return true
  }

  let body
  try {
    if (method === 'POST') {
      const chunks = []
      let length = 0
      for await (const chunk of request) {
        length += chunk.length
        if (length > 16_384) {
          response.writeHead(413).end()
          return true
        }
        chunks.push(chunk)
      }
      body = Buffer.concat(chunks)
    }

    const headers = { Accept: 'application/json' }
    if (body) headers['Content-Type'] = 'application/json'
    const upstream = await backendFetch(url.pathname + url.search, { method, body, headers })
    if (winnerPhoto) {
      const payload = Buffer.from(await upstream.arrayBuffer())
      response.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      }).end(payload)
      return true
    }
    const payload = await upstream.text()
    response.writeHead(upstream.status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    }).end(payload)
  } catch {
    response.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' })
      .end(JSON.stringify({ detail: 'The school API is currently unavailable. Please try again later.' }))
  }
  return true
}
