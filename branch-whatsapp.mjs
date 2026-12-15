// Group invitations supplied by the school. Keep this shared by registration and the student portal.
export const branchWhatsAppGroups = [
  { code: 'vanchiyoor', name: 'Vanchiyoor', url: 'https://chat.whatsapp.com/FK4Smj8C6UBKKR5AERanzH', aliases: ['SMS-VCH', 'Vanchiyoor · Pattoor', 'SMS Driving School – Vanchiyoor'] },
  { code: 'peroorkada', name: 'Peroorkada', url: 'https://chat.whatsapp.com/IPstBchDVcp8Tw8ovImIZx', aliases: ['Peroorkkada'] },
  { code: 'kulathoor', name: 'Kulathoor', url: 'https://chat.whatsapp.com/CvoUVL1UeyLLiTFxr9p5Dm', aliases: [] },
  { code: 'manacaud', name: 'Manacaud', url: 'https://chat.whatsapp.com/KdTUTFQY13rDVJNVOdoYqH', aliases: ['Manacad'] },
]

const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')
export function branchWhatsAppGroup(branch) {
  return branchWhatsAppGroups.find(group => [group.code, group.name, ...group.aliases].some(value => normalize(value) === normalize(branch))) || null
}
