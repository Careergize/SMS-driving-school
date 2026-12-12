import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { sealSession } from './staff-session.mjs'
import { handlePortal } from './staff-portal.mjs'

test('branch dashboard creates authenticated records and preserves rejected input', async () => {
  process.env.SMS_SESSION_SECRET = 'branch-test-secret-with-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const branches = []
  const writes = []
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith('/api/auth/me/')) return Response.json({ username: 'admin', role: 'manager' })
    assert.ok(String(url).includes('/api/branches/'))
    assert.equal(options.headers.Authorization, 'Token branch-token')
    if (options.method === 'PATCH') {
      const data = JSON.parse(options.body)
      assert.equal(data.code, undefined)
      Object.assign(branches[0], data)
      return Response.json(branches[0])
    }
    if (String(url).endsWith('/api/branches/B07/')) return Response.json(branches[0])
    if (options.method === 'POST') {
      const data = JSON.parse(options.body)
      writes.push(data)
      if (branches.some(branch => branch.code === data.code)) {
        return Response.json({ code: ['Branch with this code already exists.'] }, { status: 400 })
      }
      branches.push(data)
      return Response.json(data, { status: 201 })
    }
    return Response.json(branches)
  }
  const server = createServer((request, response) => {
    handlePortal('/dashboard', request, response).catch(error => response.writeHead(500).end(error.message))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}/dashboard?tab=branches`
  const headers = {
    Cookie: `sms_staff=${sealSession({ apiToken: 'branch-token', username: 'admin', expiry: Date.now() + 60_000 })}`,
    Origin: process.env.SMS_PUBLIC_ORIGIN,
    'Content-Type': 'application/x-www-form-urlencoded',
  }
  try {
    const unauthenticated = await realFetch(base + '&action=add', { method: 'POST', body: 'code=B07', redirect: 'manual' })
    assert.equal(unauthenticated.headers.get('location'), '/login')
    assert.equal(writes.length, 0)
    const form = await realFetch(base + '&action=add', { headers })
    assert.match(await form.text(), /pattern="\[A-Za-z0-9_-\]\+"/)
    const forbidden = await realFetch(base + '&action=add', { method: 'POST', headers: { ...headers, Origin: 'https://other.example' }, body: 'code=B07' })
    assert.equal(forbidden.status, 403)
    const body = new URLSearchParams({ code: ' B07 ', name: ' New & Central ', area: ' Town ', is_active: 'true' })
    const created = await realFetch(base + '&action=add', { method: 'POST', headers, body, redirect: 'manual' })
    assert.equal(created.status, 303)
    assert.equal(created.headers.get('location'), '/dashboard?tab=branches&saved=1')
    assert.deepEqual(writes[0], { code: 'B07', name: 'New & Central', area: 'Town', address: '', phone: '', whatsapp: '', map_query: '', contact_via: '', is_active: true })
    const directory = await realFetch(base + '&saved=1', { headers })
    const html = await directory.text()
    assert.match(html, /Branch added successfully/)
    assert.match(html, /New &amp; Central/)
    const duplicate = await realFetch(base + '&action=add', { method: 'POST', headers, body, redirect: 'manual' })
    assert.equal(duplicate.status, 400)
    const rejected = await duplicate.text()
    assert.match(rejected, /Branch with this code already exists/)
    assert.match(rejected, /value="New &amp; Central"/)
    assert.match(rejected, /value="true" selected/)
    const edit = await realFetch(base + '&action=edit&id=B07', { headers })
    assert.match(await edit.text(), /Save changes/)
    const updated = await realFetch(base + '&action=edit&id=B07', { method: 'POST', headers, body: new URLSearchParams({ name: 'Updated', address: 'New address', phone: '+919846024345', is_active: 'false' }), redirect: 'manual' })
    assert.equal(updated.status, 303)
    assert.equal(updated.headers.get('location'), '/dashboard?tab=branches')
    assert.equal(branches[0].address, 'New address')
    assert.equal(branches[0].is_active, false)
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
  }
})
