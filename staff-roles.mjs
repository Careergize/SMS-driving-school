export const staffRoles = { manager: 'Manager', reception: 'Reception', instructor: 'Instructor' }

export function canAccessDashboard(role, filters, method = 'GET') {
  if (!Object.hasOwn(staffRoles, role)) return false
  if (role === 'manager') return true
  const tab = filters.get('tab') || 'overview'
  if (tab === 'payment-reviews') return role === 'reception' && (method === 'GET' || (method === 'POST' && /^[1-9]\d{0,17}$/.test(filters.get('review') ?? '')))
  if (role === 'reception' && tab === 'winners') return method === 'GET' ? !filters.has('action') : method === 'POST' && filters.get('action') === 'add'
  if (tab === 'messages') return method === 'GET' || (method === 'POST' && filters.get('action') === 'send')
  if (tab === 'staff-attendance') return method === 'GET' || (method === 'POST' && (role === 'manager' ? filters.get('action') === 'review' : filters.get('action') === 'submit'))
  if (role === 'reception' && tab === 'branches') return method === 'GET' && !filters.has('action')
  if (role === 'reception' && tab === 'finance') return !filters.has('action') && !filters.has('assistant') &&
    (method === 'GET' || (method === 'POST' && /^[1-9]\d{0,17}$/.test(filters.get('fee-student') ?? '')))
  if (filters.has('assistant') || ['reports', 'operations', 'finance', 'assistant'].includes(tab)) return false
  if (tab === 'vehicles' && ['fuel', 'maintenance'].includes(filters.get('section'))) return false
  if (role === 'reception') return ['overview', 'students', 'student-keys', 'licences', 'instructors', 'branches', 'enquiries', 'vehicles', 'bookings', 'attendance', 'staff-attendance'].includes(tab)
  if (tab === 'staff-attendance') return true
  if (!['bookings', 'vehicles', 'attendance'].includes(tab)) return false
  if (method === 'POST') return tab === 'attendance' || (tab === 'bookings' && (['mark-attendance', 'update-lesson', 'delete-lesson', 'schedule'].includes(filters.get('action')) || (role === 'instructor' && filters.get('action') === 'approve-attendance')))
  return !filters.has('action')
}

export function roleDashboardMarkup(html, role) {
  html = html.replace('<b>Staff</b>', `<b>${staffRoles[role]}</b>`)
  html = html.replace(/<nav\b([^>]*)>([\s\S]*?)<\/nav>/g, (nav, attributes, content) => {
    if (!/Dashboard sections|Quick navigation|Vehicles sections/.test(attributes)) return nav
    const links = content.replace(/<a\b[^>]*href="([^"]*)"[^>]*>[\s\S]*?<\/a>/g, (link, href) => {
      if (href === '#crm-navigation') return link
      const url = new URL(href.replaceAll('&amp;', '&'), 'http://localhost')
      if (role !== 'manager' && ['#analytics', '#branches', '#operations'].includes(url.hash)) return ''
      return canAccessDashboard(role, url.searchParams) ? link : ''
    })
    return `<nav${attributes}>${links}</nav>`
  })
  if (role === 'reception') {
    html = html.replace(/<option value="">All(?: active)? branches<\/option>/g, '')
    html = html.replace(/<a\b[^>]*href="[^"]*tab=branches[^"]*(?:&amp;|&)action=(?:add|edit|delete)[^"]*"[^>]*>[\s\S]*?<\/a>/g, '')
  }
  if (role === 'instructor') {
    html = html.replace(/<a\b[^>]*href="[^"]*(?:&amp;|\?)action=(?:add|edit|delete)[^"]*"[^>]*>[\s\S]*?<\/a>/g, '')
  }
  return html
}
