import { escapeHtml as e } from './backend-api.mjs'

const money = v => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(v || 0))
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
export async function renderPayroll(filters, api, branches, selected, issue) {
  const data = await api('/api/payroll/' + (selected ? '?branch=' + encodeURIComponent(selected.id) : ''))
  const branchOptions = id => branches.map(b => `<option value="${e(b.id)}"${b.id === id ? ' selected' : ''}>${b.label}</option>`).join('')
  const available = [...data.available.instructors.map(x => ({...x, type:'instructor'})), ...data.available.reception.map(x => ({...x, type:'reception'}))]
  const frequency = value => ['daily','weekly','monthly','custom'].map(f => `<option value="${f}"${f === value ? ' selected' : ''}>${f === 'custom' ? 'As needed' : f[0].toUpperCase()+f.slice(1)}</option>`).join('')
  const profileForm = p => `<form class="crm-filters" method="post" action="/dashboard?tab=payroll"><input type="hidden" name="action" value="profile">${p ? `<input type="hidden" name="id" value="${p.id}"><input type="hidden" name="person" value="${p.instructor ? 'instructor:'+p.instructor : 'reception:'+p.reception}"><strong>${e(p.name)}</strong>` : `<label>Staff member<select name="person" required><option value="">Select staff</option>${available.map(x => `<option value="${x.type}:${x.id}">${e(x.name)} · ${x.type} · ${e(x.branch)}</option>`).join('')}</select></label>`}
    <label>Branch<select name="branch" required>${branchOptions(p?.branch || selected?.id)}</select></label><label>Monthly salary (₹)<input name="monthly_salary" type="number" min="0" step=".01" required value="${e(p?.monthly_salary || '')}"></label><label>Payment frequency<select name="frequency">${frequency(p?.frequency)}</select></label>${p ? `<label>Active<select name="active"><option value="true"${p.active ? ' selected' : ''}>Yes</option><option value="false"${!p.active ? ' selected' : ''}>No</option></select></label>` : ''}<button type="submit">Save salary</button></form>`
  return `<section class="crm-intro"><h1>Payroll</h1><p>Set staff salaries and record daily, weekly, monthly or occasional payments.</p></section>
    ${issue?.message ? `<p role="alert">${e(issue.message)}</p>` : ''}${filters.get('saved') ? '<p role="status">Payroll saved.</p>' : ''}
    <form class="crm-filters" method="get" action="/dashboard"><input type="hidden" name="tab" value="payroll"><label>Branch<select name="branch"><option value="">All branches</option>${branchOptions(selected?.id)}</select></label><button>Filter</button></form>
    <section class="crm-card"><h2>Set staff salary</h2>${profileForm()}</section>
    <section class="crm-card"><h2>Salary settings</h2>${data.profiles.map(p => `<details><summary>${e(p.name)} · ${e(p.role)} · ${money(p.monthly_salary)} · ${e(p.frequency)}</summary>${profileForm(p)}</details>`).join('') || '<p>No salaries configured yet.</p>'}</section>
    <section class="crm-card"><h2>Record payment</h2><form class="crm-filters" method="post" action="/dashboard?tab=payroll"><input type="hidden" name="action" value="payment">
      <label>Staff<select name="profile" required><option value="">Select staff</option>${data.profiles.filter(p => p.active).map(p => `<option value="${p.id}">${e(p.name)} · ${e(p.frequency)}</option>`).join('')}</select></label>
      <label>Amount (₹)<input name="amount" type="number" min=".01" step=".01" required></label><label>Paid on<input name="paid_on" type="date" value="${today()}" required></label>
      <label>Period start<input name="period_start" type="date" required></label><label>Period end<input name="period_end" type="date" required></label>
      <label>Reference<input name="reference" maxlength="160"></label><label>Notes<input name="notes"></label><button>Record payment</button></form></section>
    <section class="crm-card crm-table"><h2>Payment history</h2><table><thead><tr><th>Paid on</th><th>Staff</th><th>Branch</th><th>Period</th><th>Amount</th><th>Reference</th></tr></thead><tbody>${data.payments.map(p => `<tr><td>${e(p.paid_on)}</td><td>${e(p.name)}</td><td>${e(p.branch)}</td><td>${e(p.period_start)} to ${e(p.period_end)}</td><td>${money(p.amount)}</td><td>${e(p.reference || '–')}</td></tr>`).join('') || '<tr><td colspan="6">No payments recorded.</td></tr>'}</tbody></table></section>`
}
