// Translate school-record vocabulary only; names, identifiers and dates stay intact.
// Longer phrases run first so negation and relative dates keep their meaning.
const vocabulary = [
  ['last month', ['കഴിഞ്ഞ മാസം', 'കഴിഞ്ഞ മാസത്തെ', 'kazhinja masam', 'kazhinja masathe']],
  ['this month', ['ഈ മാസം', 'ഈ മാസത്തെ', 'ee masam', 'ee masathe']],
  ['last week', ['കഴിഞ്ഞ ആഴ്ച', 'kazhinja aazhcha', 'kazhinja azhcha']],
  ['this week', ['ഈ ആഴ്ച', 'ee aazhcha', 'ee azhcha']],
  ['all branches', ['എല്ലാ ശാഖകളിലും', 'എല്ലാ ശാഖകളും', 'എല്ലാ ബ്രാഞ്ചുകളും', 'എല്ലാ ബ്രാഞ്ചിലും', 'ella branchilum', 'ella branches', 'ella branchukalum']],
  ['by branch', ['ശാഖ തിരിച്ച്', 'ബ്രാഞ്ച് തിരിച്ച്', 'ബ്രാഞ്ച് തിരിച്ചുള്ള', 'branch thirichu', 'branch wise']],
  ['by instructor', ['ഇൻസ്ട്രക്ടർ തിരിച്ച്', 'പരിശീലകൻ തിരിച്ച്', 'instructor thirichu']],
  ['by vehicle', ['വാഹനം തിരിച്ച്', 'വാഹനം തിരിച്ചുള്ള', 'vahanam thirichu', 'vehicle wise']],
  ['unpaid fees', ['ഫീസ് അടയ്ക്കാത്തവർ', 'ഫീസ് അടക്കാത്തവർ', 'ഫീസ് അടച്ചിട്ടില്ലാത്തവർ', 'ഫീസ് അടച്ചിട്ടില്ല', 'ഫീസ് അടച്ചില്ല', 'ഫീസ് കുടിശ്ശിക', 'fees adakkathavar', 'fees adaykkathavar', 'fees adachittilla', 'fees adachilla']],
  ['paid fees', ['ഫീസ് അടച്ചവർ', 'ഫീസ് അടച്ചവരുടെ', 'ഫീസ് അടച്ച', 'ഫീസ് അടച്ചു', 'ഫീസ് അടച്ചിട്ടുണ്ട്', 'fees adachavar', 'fees adachavaru', 'fees adachu']],
  ['absent', ['not present', 'did not attend', 'ഹാജർ ഇല്ലാത്തവർ', 'ഹാജർ ഇല്ലാത്ത', 'ഹാജരില്ല', 'hajar illa']],
  ['absent', ['ഹാജരാകാത്തവർ', 'ഹാജരാകാത്തവരുടെ', 'ഹാജരായില്ലാത്തവർ', 'ഹാജരില്ലാത്തവർ', 'ഹാജരാകാത്ത', 'വരാത്തവർ', 'വന്നില്ലാത്തവർ', 'വന്നില്ല', 'വന്നിട്ടില്ല', 'അവധിയിലുള്ളവർ', 'അബ്സെന്റ്', 'absent aayavar', 'hajarillathavar', 'hajarakathavar', 'varathavar', 'vannilla']],
  ['present', ['ഹാജരായവർ', 'ഹാജരുള്ളവർ', 'വന്നവർ', 'പ്രസന്റ്', 'hajarayavar', 'hajarullavar', 'vannavar']],
  ['unmarked', ['ഹാജർ രേഖപ്പെടുത്താത്തവർ', 'രേഖപ്പെടുത്താത്തവർ', 'mark cheyyathavar']],
  ['today', ['ഇന്ന്', 'ഇന്നത്തെ', 'ഇന്നേക്ക്', 'innu', 'innathe', 'innathey']],
  ['yesterday', ['ഇന്നലെ', 'ഇന്നലത്തെ', 'innale', 'innalathe']],
  ['tomorrow', ['നാളെ', 'നാളത്തെ', 'naale', 'nale', 'naalathe']],
  ['month', ['മാസം', 'മാസത്തെ', 'masam', 'masathe']],
  ['attendance', ['ഹാജർ', 'ഹാജര്', 'ഹാജർനില', 'അറ്റൻഡൻസ്', 'അറ്റൻഡൻസ്', 'hajar', 'haajar', 'attendanceum']],
  ['pending fees', ['ബാക്കി ഫീസ്', 'അടയ്ക്കാനുള്ള ഫീസ്', 'അടക്കാനുള്ള ഫീസ്', 'അടക്കാൻ ബാക്കിയുള്ള ഫീസ്', 'fees baaki', 'fees baki', 'fee baaki', 'baaki fees', 'baki fees']],
  ['fees', ['ഫീസ്', 'ഫീസിന്റെ', 'ഫീസുകൾ', 'ഫീസും', 'ഫീസിലെ', 'ഫീ', 'feesu']],
  ['pending', ['കുടിശ്ശിക', 'ബാക്കി', 'കുടിശിക', 'പെൻഡിംഗ്', 'baaki', 'baki', 'kudishika']],
  ['enrolments', ['ചേർന്നവർ', 'ചേർന്നവരുടെ', 'ചേർന്ന വിദ്യാർത്ഥികൾ', 'ചേർന്നവരിൽ', 'അഡ്മിഷൻ', 'അഡ്മിഷനുകൾ', 'ചേർക്കൽ', 'രജിസ്ട്രേഷൻ', 'രജിസ്ട്രേഷനുകൾ', 'chernnavar', 'chernavar', 'admissionukal']],
  ['students', ['വിദ്യാർത്ഥികൾ', 'വിദ്യാർത്ഥികളുടെ', 'വിദ്യാർത്ഥികളെ', 'വിദ്യാർഥികൾ', 'വിദ്യാർഥികളുടെ', 'കുട്ടികൾ', 'കുട്ടികളുടെ', 'പഠിതാക്കൾ', 'പഠിതാക്കളുടെ', 'vidyarthikal', 'kuttikal', 'studentsinte']],
  ['instructors', ['ഇൻസ്ട്രക്ടർ', 'ഇൻസ്ട്രക്ടർമാർ', 'ഇൻസ്ട്രക്ടർമാരുടെ', 'പരിശീലകർ', 'പരിശീലകരുടെ', 'അധ്യാപകർ', 'ട്രെയിനർമാർ', 'പരിശീലകൻ', 'instructormar', 'instructorude', 'trainermar']],
  ['fuel', ['ഇന്ധനം', 'ഇന്ധന', 'ഇന്ധനച്ചെലവ്', 'പെട്രോൾ', 'പെട്രോള്', 'ഡീസൽ', 'indhanam', 'petrolinte']],
  ['maintenance', ['അറ്റകുറ്റപ്പണി', 'അറ്റകുറ്റപ്പണികൾ', 'മെയിന്റനൻസ്', 'സർവീസ്', 'സർവീസുകൾ', 'റിപ്പയർ', 'repairukal']],
  ['lessons', ['ഡ്രൈവിംഗ് ക്ലാസുകൾ', 'ഡ്രൈവിങ് ക്ലാസുകൾ', 'ക്ലാസുകൾ', 'ക്ലാസുകളുടെ', 'ക്ലാസ്സ്', 'ക്ലാസ്സുകൾ', 'ക്ലാസ്', 'പാഠങ്ങൾ', 'classukal', 'classinte']],
  ['reservations', ['ബുക്കിംഗ്', 'ബുക്കിങ്ങുകൾ', 'ബുക്കിംഗുകൾ', 'റിസർവേഷൻ', 'ലഭ്യത', 'bookingukal']],
  ['assignments', ['വാഹന ചുമതല', 'കൈമാറ്റം', 'അസൈൻമെന്റ്']],
  ['vehicles', ['വാഹനങ്ങൾ', 'വാഹനങ്ങളുടെ', 'വാഹനങ്ങളെ', 'വാഹനം', 'കാറുകൾ', 'കാറുകളുടെ', 'സ്കൂട്ടറുകൾ', 'vahanangal', 'vahanam', 'vandikal']],
  ['branches', ['ശാഖകൾ', 'ശാഖകളുടെ', 'ശാഖ', 'ശാഖയിൽ', 'ബ്രാഞ്ചുകൾ', 'ബ്രാഞ്ച്', 'ബ്രാഞ്ചിൽ', 'ബ്രാഞ്ചിലെ', 'branchukal']],
  ['enquiries', ['അന്വേഷണങ്ങൾ', 'അന്വേഷണം', 'എൻക്വയറി', 'എൻക്വയറികൾ', 'enquiryukal']],
  ['expenses', ['ചെലവ്', 'ചെലവുകൾ', 'ചെലവിന്റെ', 'ചെലവുകൾക്ക്', 'chelavu', 'chelavukal']],
  ['revenue', ['വരുമാനം', 'വരുമാന', 'varumanam']],
  ['profit', ['ലാഭം', 'labham']],
  ['reports', ['റിപ്പോർട്ട്', 'റിപ്പോർട്ടുകൾ', 'കണക്ക്', 'കണക്കുകൾ', 'kanakku']],
  ['courses', ['കോഴ്സ്', 'കോഴ്സുകൾ', 'കോഴ്സിന്റെ', 'പാഠ്യപദ്ധതി']],
  ['all', ['എല്ലാവരും', 'എല്ലാവരുടെയും', 'എല്ലാ', 'മുഴുവൻ', 'ellavarum', 'ella']],
  ['and', ['പിന്നെ', 'അപ്പോൾ', 'pinne', 'appol']],
  ['january', ['ജനുവരി']], ['february', ['ഫെബ്രുവരി']], ['march', ['മാർച്ച്']],
  ['april', ['ഏപ്രിൽ']], ['may', ['മെയ്']], ['june', ['ജൂൺ']], ['july', ['ജൂലൈ']],
  ['august', ['ഓഗസ്റ്റ്', 'ആഗസ്റ്റ്']], ['september', ['സെപ്റ്റംബർ']],
  ['october', ['ഒക്ടോബർ']], ['november', ['നവംബർ']], ['december', ['ഡിസംബർ']],
]

export const branchLanguageAliases = [
  ['vanchiyoor', ['വഞ്ചിയൂർ', 'വഞ്ചിയൂരിൽ', 'വഞ്ചിയൂരിലെ', 'വഞ്ചിയൂര്', 'വഞ്ചിയൂർക്ക്', 'vanchiyur', 'vanchiyooril', 'vanchiyoorile']],
  ['kulathoor', ['കുളത്തൂർ', 'കുളത്തൂരിൽ', 'കുളത്തൂരിലെ', 'കുളത്തൂര്', 'kulathur', 'kulathooril', 'kulathoorile']],
  ['peroorkada', ['പേരൂർക്കട', 'പേരൂർക്കടയിൽ', 'പേരൂർക്കടയിലെ', 'പേരൂർകട', 'peroorkkada', 'peroorkadayil']],
  ['manacaud', ['മണക്കാട്', 'മണക്കാട്ടിൽ', 'മണക്കാട്ടിലെ', 'manakkad', 'manacad', 'manacaudil']],
  ['vembayam', ['വെമ്പായം', 'വെമ്പായത്ത്', 'വെമ്പായത്തെ', 'വേമ്പായം', 'vembayath']],
]

const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const replacements = [...vocabulary, ...branchLanguageAliases]
  .flatMap(([word, aliases]) => aliases.map(alias => [alias.normalize('NFC'), word]))
  .sort((a, b) => b[0].length - a[0].length)
const words = new Map(replacements)
const pattern = new RegExp('(?<![\\p{L}\\p{M}\\p{N}])(' + replacements.map(([alias]) => escapePattern(alias)).join('|') + ')(?![\\p{L}\\p{M}\\p{N}])', 'giu')

export function understandQuestion(question) {
  return String(question || '').normalize('NFC')
    .replace(/[൦-൯]/g, digit => String(digit.codePointAt(0) - 0x0D66))
    .replace(pattern, match => words.get(match.toLowerCase()) ?? match)
}
