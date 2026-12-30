import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { sealSession } from './staff-session.mjs'
import handler from './api/portal.mjs'
import { renderDashboard } from './crm-dashboard.mjs'
import { canAccessDashboard } from './staff-roles.mjs'
import { renderWinnerCards, startWinners } from './public/dricub-assets/sms-winners.mjs'

test('Today’s Winners has its own manager tab with upload and publication controls', async () => {
  const html = await renderDashboard(new URLSearchParams('tab=winners'), async path => {
    if (path === '/api/auth/me/') return { role: 'manager' }
    if (path === '/api/catalog/winners/') return [{ id: 7, name: '<Winner>', caption: 'Well done', is_active: true, display_order: 0, updated_at: '2026-12-20' }]
    throw new Error(path)
  }, 'manager')
  assert.match(html, /tab=winners" aria-current="page"/)
  assert.match(html, /enctype="multipart\/form-data"/)
  assert.match(html, /name="photo" accept="image\/jpeg,image\/png,image\/webp" required/)
  assert.match(html, /Published on the homepage/)
  assert.match(html, /&lt;Winner&gt;/)
  assert.equal(canAccessDashboard('reception', new URLSearchParams('tab=winners')), true)
  assert.equal(canAccessDashboard('instructor', new URLSearchParams('tab=winners')), false)
  assert.equal(canAccessDashboard('reception', new URLSearchParams('tab=winners&action=add'), 'POST'), true)
  for (const action of ['edit', 'delete']) assert.equal(canAccessDashboard('reception', new URLSearchParams(`tab=winners&action=${action}&id=7`), 'POST'), false)
})

test('reception sees the upload form without manager controls', async () => {
  const html = await renderDashboard(new URLSearchParams('tab=winners'), async path => {
    if (path === '/api/auth/me/') return { role: 'reception', branch_id: 1 }
    if (path === '/api/catalog/winners/') return [{ id: 7, name: 'Winner', is_active: true }]
    if (path.includes('staff-attendance')) return { records: [], today: '2026-12-28' }
    throw new Error(path)
  }, 'reception')
  assert.match(html, /Add winner/)
  assert.match(html, /tab=winners" aria-current="page"/)
  assert.doesNotMatch(html, /Delete winner|Edit photo, caption or publication/)
})

test('admin upload forwards the image; public listing and photos use same-origin routes', async () => {
  process.env.SMS_SESSION_SECRET = 'winner-test-secret-of-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  let uploaded
  const jpeg = new Uint8Array([255, 216, 255, 217])
  globalThis.fetch = async (url, options) => {
    const path = new URL(url).pathname
    if (path === '/api/auth/me/') return Response.json({ role: 'manager' })
    if (path === '/api/catalog/winners/') {
      assert.equal(options.headers.Authorization, 'Token manager-token')
      uploaded = options.body
      return Response.json({ id: 7 }, { status: 201 })
    }
    assert.equal(options.headers.Authorization, undefined)
    if (path === '/api/catalog/winners/public/') return Response.json([{ id: 7, name: 'Winner' }])
    if (path === '/api/catalog/winners/7/photo/') return new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg' } })
    throw new Error(path)
  }
  const server = createServer((request, response) => handler(request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}/api/portal?__sms_route=`
  try {
    const body = new FormData()
    body.set('name', 'Winner')
    body.set('caption', 'Well done')
    body.set('display_order', '0')
    body.set('is_active', 'true')
    body.set('photo', new Blob([jpeg], { type: 'image/jpeg' }), 'winner.jpg')
    const response = await realFetch(base + 'dashboard&tab=winners&action=add', { method: 'POST', redirect: 'manual', body,
      headers: { Origin: process.env.SMS_PUBLIC_ORIGIN, Cookie: `sms_staff=${sealSession({ apiToken: 'manager-token', username: 'manager', expiry: Date.now() + 60000 })}` } })
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('location'), '/dashboard?tab=winners&saved=1')
    assert.equal(uploaded.get('name'), 'Winner')
    assert.equal(uploaded.get('is_active'), 'true')
    assert.equal(uploaded.get('photo').name, 'winner.jpg')
    const listing = await realFetch(base + 'api/catalog/winners/public/')
    assert.equal(listing.status, 200)
    assert.equal(listing.headers.get('cache-control'), 'no-store')
    assert.equal((await listing.json())[0].id, 7)
    const image = await realFetch(base + 'api/catalog/winners/7/photo/')
    assert.equal(image.headers.get('content-type'), 'image/jpeg')
    assert.deepEqual(new Uint8Array(await image.arrayBuffer()), jpeg)
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})

test('homepage cards escape text and reject external photo URLs', () => {
  const html = renderWinnerCards([{ id: 7, name: '<img onerror=alert(1)>', caption: '<script>bad</script>', photo_url: '/api/catalog/winners/7/photo/?v=1.2' }, { id: 8, name: 'Bad URL', photo_url: 'https://other.example/photo.jpg' }])
  assert.match(html, /&lt;img onerror=alert\(1\)&gt;/)
  assert.doesNotMatch(html, /<script>|Bad URL|https:\/\/other/)
})

test('homepage refreshes uploaded winners, removes hidden winners and preserves the last feed on failure', async () => {
  const page = new EventTarget()
  page.hidden = false
  const grid = { innerHTML: 'Existing photos' }
  const section = { hidden: false, querySelector: () => grid }
  const clock = new EventTarget()
  clock.setTimeout = () => 1; clock.clearTimeout = () => {}
  clock.setInterval = () => 2; clock.clearInterval = () => {}
  let winners = [{ id: 7, name: 'New winner', caption: 'Congratulations', photo_url: '/api/catalog/winners/7/photo/?v=1' }]
  let failed = false
  const controller = startWinners(section, { page, clock, fetchWinners: async () => {
    if (failed) throw new Error('Offline')
    return Response.json(winners)
  } })
  await new Promise(resolve => setImmediate(resolve))
  assert.match(grid.innerHTML, /New winner/)
  failed = true
  await controller.refresh()
  assert.match(grid.innerHTML, /New winner/)
  failed = false
  winners = []
  await controller.refresh()
  assert.equal(section.hidden, true)
  winners = [{ id: 8, name: 'Next winner', photo_url: '/api/catalog/winners/8/photo/?v=2' }]
  await controller.refresh()
  assert.equal(section.hidden, false)
  assert.match(grid.innerHTML, /Next winner/)
  controller.stop()
})
