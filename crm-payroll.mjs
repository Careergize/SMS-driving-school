import { escapeHtml as e } from './backend-api.mjs'
import { defaultPaymentPeriod } from './public/payroll-ui.js'

const money = v => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(v || 0))
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
const frequencyLabel = f => ({ daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', custom: 'As needed' }[f] || f)
const dateLabel = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '')
  ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z')) : '–'

export async function renderPayroll(filters, api, branches, selected, issue) {
  const paymentDate = today()
  const [periodStart, periodEnd] = defaultPaymentPeriod(paymentDate)
  const data = await api('/api/payroll/' + (selected ? '?branch=' + encodeURIComponent(selected.id) : ''))
  const branchOptions = id => branches.map(b => `<option value="${e(b.id)}"${b.id === id ? ' selected' : ''}>${e(b.label)}</option>`).join('')
  const available = [...data.available.instructors.map(x => ({...x, type:'instructor'})), ...data.available.reception.map(x => ({...x, type:'reception'}))]
  const frequency = value => ['daily','weekly','monthly','custom'].map(f => `<option value="${f}"${f === value ? ' selected' : ''}>${frequencyLabel(f)}</option>`).join('')
  const profileForm = p => `<form class="payroll-fields" method="post" action="/dashboard?tab=payroll"><input type="hidden" name="action" value="profile">${p ? `<input type="hidden" name="id" value="${p.id}"><input type="hidden" name="person" value="${p.instructor ? 'instructor:'+p.instructor : 'reception:'+p.reception}"><strong class="payroll-person">${e(p.name)}</strong>` : `<label>Staff member<select name="person" required><option value="">Select staff</option>${available.map(x => `<option value="${x.type}:${x.id}">${e(x.name)} · ${x.type} · ${e(x.branch)}</option>`).join('')}</select></label>`}
    <label>Branch<select name="branch" required><option value="">Select branch</option>${branchOptions(p?.branch || selected?.id)}</select></label>
    <label>Monthly salary (₹)<input name="monthly_salary" type="number" min="0" step=".01" required value="${e(p?.monthly_salary ?? '')}"><small>Monthly salary or agreed monthly equivalent.</small></label>
    <label>Payment frequency<select name="frequency">${frequency(p?.frequency || 'monthly')}</select><small>How often this person is usually paid.</small></label>
    ${p ? `<label>Active<select name="active"><option value="true"${p.active ? ' selected' : ''}>Yes</option><option value="false"${!p.active ? ' selected' : ''}>No</option></select></label>` : ''}<div class="payroll-actions"><button type="submit">Save salary</button></div></form>`
  const active = data.profiles.filter(p => p.active)
  return `<section class="crm-intro payroll-intro"><span class="payroll-kicker">Finance management</span><h1>Payroll</h1><p>Manage staff salary settings and keep a record of payments by branch.</p></section>
    ${issue?.message ? `<p role="alert">${e(issue.message)}</p>` : ''}${filters.get('saved') ? '<p role="status" class="payroll-success">Payroll saved.</p>' : ''}
    <form class="payroll-filter" method="get" action="/dashboard"><input type="hidden" name="tab" value="payroll"><label>Branch<select name="branch"><option value="">All branches</option>${branchOptions(selected?.id)}</select></label><button>Filter</button></form>
    <div class="payroll-stats"><div><span>Salary profiles</span><strong>${data.profiles.length}</strong></div><div><span>Active staff</span><strong>${active.length}</strong></div><div><span>Payments recorded</span><strong>${data.payments.length}</strong></div></div>
    <section class="crm-card payroll-card"><h2>Set staff salary</h2><p>Choose a staff member and their usual payment frequency.</p>${profileForm()}</section>
    <section class="crm-card payroll-card"><h2>Salary settings</h2><p>Open a staff member to edit their salary or frequency.</p><div class="payroll-profiles">${data.profiles.map(p => `<details><summary><span><strong>${e(p.name)}</strong><small>${e(p.role)} · ${e(p.branch)}</small></span><span class="payroll-badge">${e(frequencyLabel(p.frequency))}${p.active ? '' : ' · Inactive'}</span><b>${money(p.monthly_salary)} / month</b></summary>${profileForm(p)}</details>`).join('') || '<p>No salaries configured yet.</p>'}</div></section>
    <section class="crm-card payroll-card"><h2>Record payment</h2><p>Enter the amount actually paid and the dates this payment covers.</p>
      <form class="payroll-fields" data-payroll-payment method="post" action="/dashboard?tab=payroll"><input type="hidden" name="action" value="payment">
      <label>Staff member<select name="profile" required><option value="">Select staff</option>${active.map(p => `<option value="${p.id}" data-frequency="${e(p.frequency)}">${e(p.name)} · ${e(frequencyLabel(p.frequency))}</option>`).join('')}</select></label>
      <label>Amount paid (₹)<input name="amount" type="number" min=".01" step=".01" required></label>
      <label>Payment date<input name="paid_on" type="date" value="${paymentDate}" required><small>The day money was paid.</small></label>
      <fieldset class="payroll-period"><legend>Dates covered by this payment</legend><p>Automatically set to the full month of the payment date. Change these for daily, weekly or previous-month payments.</p>
      <div class="payroll-period-fields"><label>First day covered<input name="period_start" type="date" value="${periodStart}" required></label><label>Last day covered<input name="period_end" type="date" value="${periodEnd}" required></label></div>
      <small data-period-help>Defaults to the first and last day of the payment month.</small></fieldset>
      <label>Reference (optional)<input name="reference" maxlength="160" placeholder="Receipt or transaction number"></label><label>Notes (optional)<input name="notes" placeholder="Payment notes"></label><div class="payroll-actions"><button ${active.length ? '' : 'disabled'}>Record payment</button></div></form>
    </section>
    <section class="crm-card crm-table payroll-card"><h2>Payment history</h2><div class="payroll-table-wrap"><table><thead><tr><th>Paid on</th><th>Staff</th><th>Branch</th><th>Dates covered</th><th>Amount</th><th>Reference</th></tr></thead><tbody>${data.payments.map(p => `<tr><td>${dateLabel(p.paid_on)}</td><td>${e(p.name)}</td><td>${e(p.branch)}</td><td>${dateLabel(p.period_start)} – ${dateLabel(p.period_end)}</td><td>${money(p.amount)}</td><td>${e(p.reference || '–')}</td></tr>`).join('') || '<tr><td colspan="6">No payments recorded.</td></tr>'}</tbody></table></div></section>
    <script type="module" src="/payroll-ui.js"></script>`
}
