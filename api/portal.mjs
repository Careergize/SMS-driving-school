import { handlePortal } from '../staff-portal.mjs'
import { handlePublicApi } from '../public-api.mjs'

// Vercel invokes this handler; the local preview's listen() is not used here.
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  const url = new URL(request.url, 'http://localhost')
  const route = url.searchParams.get('__sms_route')
  url.searchParams.delete('__sms_route')
  if (route) url.pathname = '/' + route.replace(/^\/+/, '')
  request.url = url.pathname + url.search
  if (await handlePublicApi(request, response)) return
  if (await handlePortal(url.pathname.replace(/\/$/, ''), request, response)) return
  response.writeHead(404).end('Not found')
}
