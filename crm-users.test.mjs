import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { sealSession } from './staff-session.mjs'
import { handlePortal } from './staff-portal.mjs'
import { renderDashboard } from './crm-dashboard.mjs'
import { canAccessDashboard } from './staff-roles.mjs'

test('Users remains manager-only and passwords are never populated in forms', async () => {
  for (const role of ['reception', 'instructor']) assert.equal(canAccessDashboard(role, new URLSearchParams('tab=users')), false)
  const api = async path => {
    if (path === '/api/auth/me/') return { role: 'manager' }
    if (path === '/api/auth/users/') return []
    if (path === '/api/branches/') return [{code: 'kulathoor', name: 'Kulathoor'}]
    if (path === '/api/instructors/') return [{id: 7, name: 'Vivek'}]
    throw new Error(path)
  }
  const html = await renderDashboard(new URLSearchParams('tab=users&action=add'), api, 'admin', { message: 'Invalid password', values: { username: 'staff', password: 'never-echo-this' } })
  assert.match(html, /Create staff user/)
  assert.match(html, /Assigned branch/)
  assert.match(html, /Linked instructor/)
  assert.match(html, /value="7">Vivek/)
  assert.match(html, /value="kulathoor"/)
  assert.match(html, /name="password" required minlength="8"/)
  assert.doesNotMatch(html, /never-echo-this/)
})

test('user management forwards account operations and requires matching passwords without reflecting secrets', async () => {
  process.env.SMS_SESSION_SECRET = 'user-test-secret-with-at-least-32-characters'
  process.env.SMS_PUBLIC_ORIGIN = 'https://www.smsdrivingschools.com'
  const realFetch = globalThis.fetch
  const writes = []
  const record = { id: 3, username: 'teacher', first_name: '', last_name: '', email: '', staff_role: 'instructor', is_active: true }
  globalThis.fetch = async (url, options) => {
    if (String(url).endsWith('/api/auth/me/')) return Response.json({ role: 'manager' })
    if (String(url).endsWith('/api/branches/')) return Response.json([{code: 'kulathoor', name: 'Kulathoor'}])
    if (String(url).endsWith('/api/instructors/')) return Response.json([{id: 7, name: 'Vivek'}])
    assert.ok(String(url).includes('/api/auth/users/'))
    if (options.method !== 'GET') {
      writes.push({ method: options.method, data: options.body ? JSON.parse(options.body) : null })
      return options.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json(record)
    }
    return Response.json(String(url).endsWith('/3/') ? record : [record])
  }
  const server = createServer((request, response) => handlePortal('/dashboard', request, response).catch(error => response.writeHead(500).end(error.message)))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}/dashboard?tab=users`
  const headers = { Cookie: `sms_staff=${sealSession({ apiToken: 'user-test-token', username: 'admin', expiry: Date.now() + 60000 })}`, Origin: process.env.SMS_PUBLIC_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded' }
  try {
    const fields = { username: 'teacher', role: 'instructor', branch: 'kulathoor', is_active: 'true', password: 'Private-Secret-586!', password_confirm: 'Private-Secret-586!' }
    const send = (query, values) => realFetch(base + query, { method: 'POST', headers, body: new URLSearchParams(values), redirect: 'manual' })
    const mismatch = await send('&action=add', { ...fields, password_confirm: 'different' })
    assert.equal(mismatch.status, 400)
    const html = await mismatch.text()
    assert.match(html, /Passwords do not match/)
    assert.doesNotMatch(html, /Private-Secret|different/)
    assert.equal(writes.length, 0)
    const created = await send('&action=add', fields)
    assert.equal(created.status, 303)
    assert.equal(created.headers.get('location'), '/dashboard?tab=users&saved=1')
    assert.equal(writes[0].method, 'POST')
    assert.equal(writes[0].data.branch, 'kulathoor')
    assert.equal(writes[0].data.password, fields.password)
    assert.equal(writes[0].data.password_confirm, undefined)
    assert.equal((await send('&action=password&user=3', fields)).status, 303)
    assert.deepEqual(writes[1], { method: 'PATCH', data: { password: fields.password } })
    assert.equal((await send('&action=edit&user=3', fields)).status, 303)
    assert.equal(writes[2].data.password, undefined)
    assert.equal((await send('&action=delete&user=3', {})).status, 303)
    assert.equal(writes[3].method, 'DELETE')
  } finally {
    globalThis.fetch = realFetch
    await new Promise(resolve => server.close(resolve))
    delete process.env.SMS_SESSION_SECRET
    delete process.env.SMS_PUBLIC_ORIGIN
  }
})
