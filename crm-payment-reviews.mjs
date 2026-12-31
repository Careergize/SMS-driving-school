import { escapeHtml } from './backend-api.mjs'

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value)
const labels = { pending: 'Pending', legacy: 'Pending', approved: 'Approved', rejected: 'Rejected' }

export function pendingPaymentCount(data) {
  return (data.payments ?? []).filter(payment => payment.status === 'pending').length
}

export function paymentNotice(count) {
  if (!count) return ''
  return `<section class="staff-attendance-notice staff-attendance-attention" aria-label="Payment notification">
    <div><strong>${count} student payment submission${count === 1 ? '' : 's'} need review</strong><p>Check the uploaded receipt before approving the payment.</p></div>
    <a href="/dashboard?tab=payment-reviews&status=pending">Review payments ↗</a></section>`
}

export function paymentHistory(payments, search = '') {
  const query = search.trim().toLowerCase()
  const approved = payments.filter(payment => payment.status === 'approved' &&
    (!query || [payment.student, payment.student_code].some(value => String(value ?? '').toLowerCase().includes(query))))
  const date = value => value ? new Date(value).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—'
  return `<section class="crm-card crm-table" tabindex="0" aria-label="Approved student payments">
    <h2>Student payment history</h2><p>Approved payments from student submissions appear here.</p>
    <table><thead><tr><th>Student</th><th>Branch</th><th>Approved on</th><th>Amount paid</th><th>Reference</th><th>Receipt</th></tr></thead>
    <tbody>${approved.map(payment => `<tr><th>${escapeHtml(payment.student)}<small style="display:block">${escapeHtml(payment.student_code)}</small></th>
      <td>${escapeHtml(payment.branch)}</td><td>${escapeHtml(date(payment.reviewed_at))}</td><td>${money(payment.amount)}</td>
      <td>${escapeHtml(payment.reference || '—')}</td><td><a class="student-action" href="/fee-proofs/${Number(payment.id)}" target="_blank" rel="noopener">View receipt ↗</a></td></tr>`).join('') ||
      '<tr><td colspan="6">No approved payments match this student filter.</td></tr>'}</tbody></table></section>`
}

export async function renderPaymentReviews(filters, api, issue) {
  const branch = filters.get('branch') || ''
  const status = filters.get('status') || 'pending'
  const data = await api('/api/students/payment-reviews/' + (branch ? '?branch=' + encodeURIComponent(branch) : ''))
  const branches = api.role === 'manager' ? await api('/api/branches/') : []
  const rows = data.payments.filter(p => status === 'all' || p.status === status)
  return `<section class="crm-intro"><h1>Payments</h1><p>Review student payment receipts and update fee balances after verification.</p></section>
    ${filters.get('saved') ? '<p role="status">Payment review saved.</p>' : ''}${issue?.message ? `<p role="alert">${escapeHtml(issue.message)}</p>` : ''}
    <form class="crm-filters" action="/dashboard" method="get"><input type="hidden" name="tab" value="payment-reviews">
      ${branches.length ? `<label>Branch<select name="branch"><option value="">All branches</option>${branches.map(b => `<option value="${escapeHtml(b.code)}"${branch === b.code ? ' selected' : ''}>${escapeHtml(b.name)}</option>`).join('')}</select></label>` : ''}
      <label>Status<select name="status">${Object.entries({ pending: 'Pending review', legacy: 'Older receipts', approved: 'Approved', rejected: 'Rejected', all: 'All' }).map(([k,v]) => `<option value="${k}"${status === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label><button>Apply filters</button></form>
    <section class="crm-card licence-panel"><h2>Payment submissions</h2>
    ${rows.map(p => `<article class="payment-review-card"><h3>${escapeHtml(p.student)} · ${money(p.amount)}</h3>
      <p>${escapeHtml(p.branch)} · ${escapeHtml(p.student_code)} · ${escapeHtml(new Date(p.created_at).toLocaleDateString('en-IN', {timeZone:'Asia/Kolkata'}))}</p>
      <p>${labels[p.status]} · ${escapeHtml(p.reference || 'No reference supplied')}</p>
      <a class="student-action" href="/fee-proofs/${p.id}" target="_blank" rel="noopener">View receipt ↗</a>
      ${p.review_note ? `<p>Review note: ${escapeHtml(p.review_note)}</p>` : ''}
      ${['pending','legacy'].includes(p.status) ? `<form method="post" action="/dashboard?tab=payment-reviews&amp;review=${p.id}" class="student-profile-form">
        <label>Review note (required for rejection)<input name="note" maxlength="300"></label>
        <div class="licence-actions"><button name="decision" value="approve">Approve payment</button><button name="decision" value="reject">Reject payment</button></div>
      </form>` : ''}</article>`).join('') || '<p>No payments match this filter.</p>'}</section>
    <form class="crm-filters" action="/dashboard" method="get">
      <input type="hidden" name="tab" value="payment-reviews">
      <input type="hidden" name="status" value="${escapeHtml(status)}">
      <input type="hidden" name="branch" value="${escapeHtml(branch)}">
      <label>Filter payment history by student name or ID<input type="search" name="history-search" value="${escapeHtml(filters.get('history-search') || '')}"></label>
      <button>Search history</button>
      <a href="${escapeHtml('/dashboard?' + new URLSearchParams({tab:'payment-reviews', status, ...(branch ? {branch} : {})}))}">Clear search</a>
    </form>
    ${paymentHistory(data.payments, filters.get('history-search') || '')}`
}
