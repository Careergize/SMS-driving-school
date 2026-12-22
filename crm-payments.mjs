import { escapeHtml } from './backend-api.mjs'
import { studentPaymentStatus, studentPaymentLabel } from './crm-students.mjs'
import { recordDialog } from './crm-record-dialog.mjs'
const money = value => value == null ? 'Not recorded' : new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value)

function managePayment(student, values, action, filters, issue) {
  const officePrefix = '[Office payment] '
  const proofId = filters.get('proof')
  const totalsOpen = filters.get('edit') === 'totals' || (issue && !issue.proofId)
  return `<dl class="student-details payment-current-details"><div><dt>Total fee</dt><dd>${money(student.total_fee)}</dd></div><div><dt>Amount paid</dt><dd>${money(student.amount_paid)}</dd></div><div><dt>Balance</dt><dd>${money(student.total_fee == null || student.amount_paid == null ? null : Number(student.total_fee) - Number(student.amount_paid))}</dd></div></dl>
    <details class="payment-edit-section"${totalsOpen ? ' open' : ''}><summary>Edit payment details</summary>
      <form method="post" action="${action}" class="student-profile-form">
        <p>Update the total course fee and the cumulative amount received after verifying payments. The balance and status update automatically.</p>
        <label for="payment-total">Total fee (₹)</label><input id="payment-total" name="total_fee" type="number" min="0" max="99999999.99" step="0.01" value="${escapeHtml(values.total_fee ?? '')}">
        <label for="payment-received">Amount paid so far (₹)</label><input id="payment-received" name="amount_paid" type="number" min="0" max="99999999.99" step="0.01" value="${escapeHtml(values.amount_paid ?? '')}">
        <button type="submit">Save payment details</button>
      </form>
    </details>
    <h3>Submitted payment proofs</h3><p>Receipt edits update the submitted details. Verify the payment and edit the amount paid above to update collections.</p>
    ${student.payment_proofs?.length ? `<ul class="payment-proof-list">${student.payment_proofs.map(proof => {
      const editing = String(issue?.proofId) === String(proof.id)
      const office = proof.reference?.startsWith(officePrefix)
      const proofValues = { amount: proof.amount, payment_method: office ? 'office' : 'online', reference: office ? proof.reference.slice(officePrefix.length) : proof.reference || '', ...(editing ? issue.values : {}) }
      return `<li><p><strong>${money(proof.amount)}</strong> · ${escapeHtml(proof.reference || 'Online payment')} · <a href="/fee-proofs/${proof.id}" target="_blank" rel="noopener noreferrer">View receipt / screenshot</a></p>
        <details class="payment-edit-section"${String(proofId) === String(proof.id) || editing ? ' open' : ''}><summary>Edit receipt details</summary>
          <form method="post" action="${action}&amp;proof=${proof.id}" class="payment-proof-edit">
            <label>Receipt amount (₹)<input name="amount" type="number" min="0.01" max="99999999.99" step="0.01" value="${escapeHtml(proofValues.amount)}" required></label>
            <label>Payment method<select name="payment_method"><option value="online"${proofValues.payment_method === 'online' ? ' selected' : ''}>Online payment</option><option value="office"${proofValues.payment_method === 'office' ? ' selected' : ''}>Office payment</option></select></label>
            <label>Receipt / transaction reference<input name="reference" maxlength="100" value="${escapeHtml(proofValues.reference)}"></label>
            <button type="submit">Save receipt details</button>
          </form>
        </details></li>`
    }).join('')}</ul>` : '<p>No payment proofs submitted.</p>'}`
}
export async function renderPayments(filters, api, branches, selected, issue) {
  const tab = filters.get('tab') === 'finance' ? 'finance' : 'payments'
  const students = await api('/api/students/?' + new URLSearchParams(selected ? {branch:selected.id,branch_active:'true'} : {branch_active:'true'}))
  const search = (filters.get('student-search') || '').trim()
  const matches = students.filter(s=>!search || `${s.name} ${s.code}`.toLowerCase().includes(search.toLowerCase()))
  const status = ['paid','partial','unpaid'].includes(filters.get('payment')) ? filters.get('payment') : ''
  const list = '/dashboard?' + new URLSearchParams({tab,...(selected ? {branch:selected.id} : {}),...(search ? {'student-search':search} : {}),...(status ? {payment:status} : {})})
  let dialog = ''
  if (/^[1-9]\d{0,17}$/.test(filters.get('student') || '') && filters.get('action') === 'edit') {
    const student = await api(`/api/students/${filters.get('student')}/`)
    const values = {...student,...issue?.values}
    const action = `${escapeHtml(list)}&amp;student=${student.id}&amp;action=edit`
    dialog = recordDialog('Manage payment · ' + escapeHtml(student.name), escapeHtml(list),
      (filters.get('saved') === 'receipt' ? '<p role="status">Receipt details saved.</p>' : '') + managePayment(student, values, action, filters, issue), issue)
  }
  const visible = matches.filter(s=>!status || studentPaymentStatus(s)===status)
  if (filters.get('saved') === 'payment') dialog = '<p role="status">Payment details saved. The balance and payment status have been updated.</p>' + dialog
  return `<section class="crm-intro"><h1>Payments</h1><p>Manage course fees, outstanding balances, and office or online payment proofs.</p></section><form class="crm-filters" method="get" action="/dashboard"><input type="hidden" name="tab" value="${tab}"><div><label for="payment-branch">Branch</label><select id="payment-branch" name="branch"><option value="">All branches</option>${branches.map(b=>`<option value="${escapeHtml(b.id)}"${selected?.id===b.id ? ' selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}</select></div><div><label for="payment-search">Student name / ID</label><input id="payment-search" name="student-search" value="${escapeHtml(search)}" type="search"></div><button>Apply filters</button></form><nav class="crm-summary-cards" aria-label="Payment status filters">${[['','All payments'],['partial','Balance pending'],['unpaid','Unpaid'],['paid','Paid']].map(([key,label])=>`<a class="crm-card crm-kpi crm-summary-card" href="${escapeHtml('/dashboard?' + new URLSearchParams({tab,payment:key,...(selected ? {branch:selected.id} : {}),...(search ? {'student-search':search} : {})}))}"${status===key ? ' aria-current="true"' : ''}><div>${label}</div><strong>${matches.filter(s=>!key || studentPaymentStatus(s)===key).length}</strong></a>`).join('')}</nav><section class="crm-card crm-table" tabindex="0" aria-label="Student payments"><table><thead><tr><th>Student</th><th>Branch</th><th>Total fee</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead><tbody>${visible.map(s=>`<tr><th>${escapeHtml(s.name)}<small style="display:block">${escapeHtml(s.code)}</small></th><td>${escapeHtml(branches.find(b=>b.id===s.branch)?.label || s.branch)}</td><td>${money(s.total_fee)}</td><td>${money(s.amount_paid)}</td><td>${money(s.total_fee == null || s.amount_paid == null ? null : Math.max(0,Number(s.total_fee)-Number(s.amount_paid)))}</td><td>${studentPaymentLabel(s)}</td><td><a class="student-action" href="${escapeHtml(list)}&amp;student=${s.id}&amp;action=edit">Manage payment</a></td></tr>`).join('') || '<tr><td colspan="7">No payments match your filters.</td></tr>'}</tbody></table></section>${dialog}`
}
