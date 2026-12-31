import { escapeHtml } from './backend-api.mjs'

export function renderStudentFees(summary, branch) {
  const branchName = String(branch ?? '').trim().toLowerCase()
  const usesSharedQr = ['kulathoor', 'manacaud', 'manakkadu'].includes(branchName)
  const payment = branchName === 'peroorkada' || branchName === 'peroorkkada'
    ? { image: '/student-fee-qr-peroorkada.jpeg', name: 'SMS Moter driving school', upi: 'smsperoorkadabranch.86@oksbi' }
    : usesSharedQr
    ? { image: '/student-fee-qr-kulathoor.jpeg', name: 'Sumi M', upi: 'sumisms87-2@okicici' }
    : { image: '/student-fee-qr.jpeg', name: 'Varun Vasanthan', upi: 'varun.124150-2@okicici' }
  const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
  const amount = value => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value)
  const balance = amount(summary.pending_fees)
  const total = amount(summary.total_fee)
  const paid = amount(summary.amount_paid)
  const progress = total > 0 && paid !== null ? Math.max(0, Math.min(100, Math.round(paid / total * 100))) : null
  return `<section id="student-fees" class="student-fees" aria-labelledby="student-fees-title">
    <div class="crm-intro"><span class="fee-eyebrow">YOUR ACCOUNT</span><h1 id="student-fees-title">Course fees</h1><p>A clear view of your course balance and payment submissions.</p></div>
    <div class="crm-kpis fee-summary" aria-label="Fee summary">
      ${[['Total fee', total], ['Amount paid', paid], ['Outstanding balance', balance]].map(([label, value]) => `<div class="crm-card crm-kpi"><strong>${value === null ? 'Not set' : escapeHtml(money.format(value))}</strong><div>${label}</div></div>`).join('')}
    </div>
    ${progress !== null ? `<div class="crm-card fee-progress"><div><strong>Payment progress</strong><span>${progress}% paid</span></div><progress max="100" value="${progress}" aria-label="Course fee payment progress">${progress}%</progress><p>${escapeHtml(money.format(paid))} paid toward your ${escapeHtml(money.format(total))} course fee.</p></div>` : ''}
    <div class="fee-content-grid"><div class="crm-card student-fee-payment fee-payment-main"><span class="fee-eyebrow">PAYMENTS</span><h2>${balance !== null && balance <= 0 ? 'You’re up to date' : 'Choose how to pay'}</h2>
      ${summary.proof_message ? '<p role="status">' + escapeHtml(summary.proof_message) + '</p>' : ''}
      ${balance === null ? '<p>Your fee details have not been recorded yet. Contact the school to confirm your balance.</p>' : balance <= 0 ? '<p>No fee is currently outstanding.</p>' : '<p>Amount remaining<strong class="fee-balance-amount">' + escapeHtml(money.format(balance)) + '</strong></p>'}
      <div class="fee-payment-options">
        <article class="fee-method"><span class="fee-method-label">ONLINE PAYMENT</span><h3>Pay online</h3><p>Pay using the school’s UPI QR code, then upload your payment screenshot for verification.</p>${balance !== null && balance > 0 ? '<button type="button" class="student-fee-pay" data-fee-open>Pay online / upload proof</button>' : '<span class="fee-method-note">Online payment is available when a balance is due.</span>'}</article>
        <article class="fee-method"><span class="fee-method-label">AT THE SCHOOL</span><h3>Pay at the office</h3><p>Visit your school branch and pay at the office. Ask staff for a receipt and keep it for your records.</p>${balance !== null && balance > 0 ? '<button type="button" class="fee-office-contact" data-fee-office-open>Pay at the office / upload receipt</button>' : '<span class="fee-method-note">Contact the office to confirm your payment details.</span>'}<small>Already paid at the office? Submit the amount and a receipt photo or screenshot for verification.</small></article>
      </div>
      <p>Your balance updates after staff record your office payment or verify your online payment.</p>
    </div><aside class="crm-card fee-help"><span class="fee-help-icon" aria-hidden="true">?</span><h2>Two ways to pay</h2><div class="fee-payment-guide"><h3>Online</h3><p>Pay through UPI and submit a screenshot. The school verifies your payment before updating your balance.</p><h3>At the office</h3><p>Pay directly at your school branch. Enter the amount and upload your office receipt photo or screenshot. Staff verify it and update your balance.</p></div><div><strong>Need help with your fee?</strong><p>Contact the school for balance or payment queries.</p><a href="tel:+919846024345">Call +91 98460 24345</a></div></aside></div>
    ${balance !== null && balance > 0 ? `<dialog id="student-fee-dialog" class="student-fee-dialog" aria-labelledby="fee-dialog-title">
      <div class="student-fee-dialog-heading"><h2 id="fee-dialog-title">Pay online</h2><button type="button" data-fee-close aria-label="Close payment popup">Close</button></div>
      <p>Pending balance: <strong>${escapeHtml(money.format(balance))}</strong></p>
      <div class="student-payment-qr-frame"><img class="student-payment-qr" src="${payment.image}" alt="Payment QR code for ${escapeHtml(payment.name)}, UPI ID ${escapeHtml(payment.upi)}"></div>
      <p class="student-qr-original"><a href="${payment.image}" target="_blank" rel="noopener noreferrer">Open full-size QR image</a></p>
      <p>Payee: <strong>${escapeHtml(payment.name)}</strong><br>UPI ID: <strong>${escapeHtml(payment.upi)}</strong></p>
      <a class="student-fee-pay" href="upi://pay?pa=${encodeURIComponent(payment.upi)}&amp;cu=INR">Open UPI app</a>
      <p>Scan the QR code using your UPI app, or save it to open from your app’s gallery. After paying, upload your screenshot below.</p>
      <form method="post" action="/student-login?action=fee-proof#student-fees" enctype="multipart/form-data" class="student-proof-form">
        <label for="fee-amount">Amount paid (₹)</label><input id="fee-amount" name="amount" type="number" min="0.01" step="0.01" max="99999999.99" value="${escapeHtml(String(balance))}" required>
        <label for="fee-reference">UPI transaction reference (optional)</label><input id="fee-reference" name="reference" maxlength="100" autocomplete="off">
        <label for="fee-screenshot">Payment screenshot</label><input id="fee-screenshot" name="document" type="file" accept="image/png,image/jpeg" required><p>PNG or JPEG, up to 5 MB.</p>
        <button type="submit">Upload payment screenshot</button><p>Uploading proof submits it for staff verification. It does not automatically mark your fee as paid.</p>
      </form>
    </dialog>
    <dialog id="student-office-fee-dialog" class="student-fee-dialog" aria-labelledby="office-fee-dialog-title">
      <div class="student-fee-dialog-heading"><h2 id="office-fee-dialog-title">Office payment details</h2><button type="button" data-fee-close aria-label="Close office payment form">Close</button></div>
      <p>Use this form after paying at the school office. Enter the amount you paid and upload a clear photo or screenshot of your receipt.</p>
      <form method="post" action="/student-login?action=fee-proof#student-fees" enctype="multipart/form-data" class="student-proof-form">
        <input type="hidden" name="payment_method" value="office">
        <label for="office-fee-amount">Amount paid (₹)</label><input id="office-fee-amount" name="amount" type="number" min="0.01" step="0.01" max="99999999.99" required>
        <label for="office-fee-reference">Receipt number (optional)</label><input id="office-fee-reference" name="reference" maxlength="80" autocomplete="off">
        <label for="office-fee-screenshot">Receipt photo or screenshot</label><input id="office-fee-screenshot" name="document" type="file" accept="image/png,image/jpeg" required><p>PNG or JPEG, up to 5 MB.</p>
        <button type="submit">Submit office payment proof</button><p>Staff will verify your office payment before updating your balance. Submit each payment only once.</p>
      </form>
    </dialog><script type="module" src="/student-fees.mjs"></script>` : ''}
    <div class="crm-card fee-submissions"><div class="fee-submissions-heading"><div><h2>Payment submissions</h2><p>Screenshots sent to the school for verification.</p></div><span>${summary.payment_proofs?.length || 0} submitted</span></div>
      ${summary.payment_proofs?.length ? `<ul>${summary.payment_proofs.map(proof => `<li><div><strong>${escapeHtml(money.format(proof.amount))}</strong><small>${proof.reference?.startsWith('[Office payment]') ? 'Office payment · ' : ''}${escapeHtml(new Date(proof.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}))}</small></div><span class="fee-review-status">${escapeHtml(({approved:'Approved',rejected:'Rejected',legacy:'Under reconciliation',pending:'Submitted for staff review'})[proof.review_status] || 'Submitted for staff review')}</span></li>`).join('')}</ul>` : '<div class="fee-submissions-empty">No payment screenshots submitted yet. Your submissions will appear here after you upload proof.</div>'}
    </div>
  </section>`
}
