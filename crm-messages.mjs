import { escapeHtml } from './backend-api.mjs'

export const messageTemplates = {
  fee: { label: 'Fee reminder', title: 'Fee payment pending', body: 'Your course fee payment is pending. Please check your fee details in the student portal and contact the office to arrange payment.' },
  lesson: { label: 'Class reminder', title: 'Please check your class schedule', body: 'Please check your upcoming driving lessons in the student portal and confirm your availability.' },
  documents: { label: 'Documents needed', title: 'Please contact the office about your documents', body: 'Please contact the office to confirm which documents are needed for your licence application.' },
}
const sentTime = value => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value))

export async function renderMessages(filters, api, issue) {
  const [students, messages, branches] = await Promise.all([api('/api/students/?branch_active=true'), api('/api/students/messages/'), api('/api/branches/?is_active=true')])
  const branchNames = new Map(branches.map(branch => [String(branch.code), branch.name]))
  const template = messageTemplates[filters.get('template')] || {}
  const values = { title: template.title || '', body: template.body || '', ...issue?.values }
  const selected = new Set((values.students ?? [filters.get('student') || '']).map(String))
  const url = '/dashboard?tab=messages'
  return `<section class="branch-directory staff-messages"><header class="branch-directory-hero"><div><span class="branch-directory-eyebrow">STUDENT COMMUNICATION</span><h1>Messages</h1><p>Send a notification to one student or a group of students.</p></div></header>
    ${filters.has('sent') ? `<p class="branch-save-message" role="status">Notification sent${/^\d+$/.test(filters.get('sent')) ? ` to ${escapeHtml(filters.get('sent'))} student(s)` : ''}. Each student receives it privately in their portal.</p>` : ''}${issue ? `<p class="error" role="alert">${escapeHtml(issue.message)}</p>` : ''}
    <div class="message-compose-layout"><section class="crm-card message-compose"><h2>Compose message</h2><p>Choose a reminder to start, or write your own.</p><nav class="message-templates" aria-label="Quick message templates"><a href="${url}">Custom</a>${Object.entries(messageTemplates).map(([key, item]) => `<a href="${url}&amp;template=${key}"${filters.get('template') === key ? ' aria-current="true"' : ''}>${item.label}</a>`).join('')}</nav>
    <form method="post" action="${url}&amp;action=send" class="message-compose-form" data-recipient-form>
      <fieldset class="message-recipient-picker"><legend>Choose recipients</legend><p>Filter by branch, select individual students, or select everyone available to your account.</p>
        <div class="recipient-filters"><label>Branch<select data-recipient-branch><option value="">All branches</option>${branches.filter(branch => students.some(student => String(student.branch) === String(branch.code))).map(branch => `<option value="${escapeHtml(branch.code)}">${escapeHtml(branch.name)}</option>`).join('')}</select></label>
        <label class="recipient-search">Find a student<input type="search" data-recipient-search placeholder="Search name or student ID"></label></div>
        <div class="recipient-tools"><label><input type="checkbox" data-recipient-all> Select all shown</label><span data-recipient-count aria-live="polite">${students.filter(student => selected.has(String(student.id))).length} selected</span></div>
        <div class="recipient-actions"><button type="button" data-select-everyone>Select all students</button><button type="button" data-clear-recipients>Clear selection</button></div>
        <p class="recipient-hint" data-recipient-summary aria-live="polite"></p>
        <div class="recipient-options">${students.map(student => `<label class="recipient-option" data-recipient-option data-branch="${escapeHtml(student.branch ?? '')}"><input type="checkbox" name="students" value="${student.id}"${selected.has(String(student.id)) ? ' checked' : ''}><span><strong>${escapeHtml(student.name)}</strong><small>${escapeHtml(student.code)} · ${escapeHtml(branchNames.get(String(student.branch)) || student.branch || 'Branch not recorded')}</small></span></label>`).join('') || '<p>No students available.</p>'}</div>
      </fieldset>
      <label>Subject<input name="title" required maxlength="120" value="${escapeHtml(values.title)}" placeholder="e.g. Fee payment pending"></label><label>Message<textarea name="body" required maxlength="1000" rows="5" placeholder="Write a message for the selected students">${escapeHtml(values.body)}</textarea></label><p>Each selected student receives a private portal notification. Their fee balance and class schedule stay unchanged.</p><button type="submit">Send notification</button>
    </form></section>
    <aside class="crm-card message-guide"><h2>Keep students informed</h2><p>Use this for class updates, school notices, and reminders relevant to the selected students.</p><dl><div><dt>Private delivery</dt><dd>Students cannot see the other recipients.</dd></div><div><dt>Saved history</dt><dd>Each delivery is recorded separately, with its read status.</dd></div></dl></aside></div>
    <div class="crm-section-title"><h2>Sent messages</h2><span>Latest ${messages.length} · IST</span></div><div class="message-history">${messages.map(message => `<article class="crm-card message-history-card"><div><h3>${escapeHtml(message.title)}</h3><span class="user-status${message.read_at ? '' : ' user-status-active'}">${message.read_at ? 'Read' : 'Unread'}</span></div><p class="message-recipient">To ${escapeHtml(message.student_name)} · ${escapeHtml(message.student_code)}</p><p class="message-body">${escapeHtml(message.body)}</p><small>Sent by ${escapeHtml(message.sender_name)} · ${sentTime(message.created_at)}</small></article>`).join('') || '<section class="branch-directory-empty"><h3>No sent messages yet</h3><p>Your sent messages will appear here.</p></section>'}</div></section><script type="module" src="/dricub-assets/recipient-picker.mjs"></script>`
}
