// Display dates consistently while keeping ISO values for forms and APIs.
const formatters = new Map()
export function formatDate(value, timeZone = 'Asia/Kolkata') {
  if (value == null || value === '') return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  const zone = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? 'UTC' : timeZone
  if (!formatters.has(zone)) formatters.set(zone, new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: zone,
  }))
  const parts = Object.fromEntries(formatters.get(zone).formatToParts(date).map(part => [part.type, part.value]))
  return `${parts.day}/${parts.month}/${parts.year.padStart(4, '0')}`
}

export function formatDateTime(value, timeZone = 'Asia/Kolkata') {
  if (value == null || value === '') return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return `${formatDate(date, timeZone)}, ${new Intl.DateTimeFormat('en-IN', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).format(date)}`
}

export function parseDateInput(value) {
  const text = String(value ?? '').trim()
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)
  const iso = match ? `${match[3]}-${match[2]}-${match[1]}` : text
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return null
  const date = new Date(iso + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null
}

export function dateInputValue(value) {
  const text = String(value ?? '')
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? formatDate(text) : text
}
