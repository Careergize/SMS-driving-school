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
  const pathname = /^\/(login|student-login|dashboard|logout)\/$/.test(url.pathname)
    ? url.pathname.slice(0, -1) : url.pathname
  if (await handlePortal(pathname, request, response)) return
  response.writeHead(404).end('Not found')
}
