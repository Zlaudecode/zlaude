import data from './names.json' with { type: 'json' }

/**
 * Finds the parts of a message that say who you are. In the chat it runs only in
 * the browser. The API runs the same code on the server, see gateway.ts.
 * It is pattern matching plus a name list, so it can miss things. That is why
 * the user can tap any word to black it out, and why the site says so.
 */

export type Kind =
  | 'NAME'
  | 'AMOUNT'
  | 'WALLET'
  | 'SECRET'
  | 'EMAIL'
  | 'PHONE'
  | 'LINK'
  | 'HANDLE'
  | 'ADDRESS'
  | 'DATE'
  | 'ID'
  | 'PLACE'
  | 'COMPANY'
  | 'HIDDEN'

export type Span = { start: number; end: number; kind: Kind }

const SURE = new Set(data.sure.split(' '))
const MAYBE = new Set(data.maybe.split(' '))
const SEED = new Set(data.seed.split(' '))
const BIG_CITY = new Set(data.big.split('|'))
const CITY = new Set([...BIG_CITY, ...data.city.split('|')])
const COMPANY = new Set(data.company.split('|'))
const JOB = new Set(data.job.split(' '))
const KNOWN = new Set(data.known.split(' '))
const LAST = new Set(data.last.split(' '))

const COINS =
  'SOL|BTC|ETH|ZEC|USDC|USDT|BNB|XRP|DOGE|ADA|AVAX|MATIC|TON|XMR|LTC|USD|EUR|GBP|DKK|SEK|NOK|CHF|CAD|AUD|INR|JPY|NGN|BRL|TRY|PLN'
const NUMBER = String.raw`\d{1,3}(?:[ ,.]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?`
const SCALE = String.raw`(?:\s?(?:k|m|mio|mil|million|billion|thousand|bn))?`

/** What can stand between "my password" and the password itself. */
const IS = String.raw`\s{0,2}(?:is|was|er|are|:|=|->)\s{0,2}`
/** "my password is wrong" is a complaint, not a password. */
const NOT_A_VALUE =
  /^(?:not|no|so|too|very|really|the|a|an|my|your|in|on|at|to|for|being|always|never|still|now|also|just|wrong|weak|strong|broken|taken|expired|missing|gone|lost|old|new|required|incorrect|invalid|working|private|public|hidden|secret|safe|ikke|forkert|for|væk|en|et|what|why|how|used|needed|different|the same|same|something|short|long|empty|correct|right|easy|hard|stolen|leaked|blocked|locked|banned|suspended|hacked|down|up|full|good|bad|unknown|available|found)$/i
const isValue = (value: string) => !NOT_A_VALUE.test(value.replace(/[.,!?;:)]+$/, ''))
const hasDigit = (value: string) => /\d/.test(value)

const MONEY_WORD = String.raw`salary|rent|income|debt|mortgage|savings?|wage|wages|net worth|deposit|bonus|severance|alimony|budget|balance|løn|husleje|gæld|opsparing|indskud`
const MONEY_VERB = String.raw`(?:i|we|he|she|they|jeg|vi|han|hun)(?: (?:only|just|still|now|have|had|has|already|kun|har))? (?:make|makes|made|earn|earns|earned|owe|owes|owed|lost|paid|pay|pays|spent|saved|won|borrowed|stole|tjener|skylder|tabte|tabt|betalte|betaler|lånte)`
const NOT_MONEY = String.raw`(?!\s?(?:%|percent|procent|kg|lbs?|pounds|kilos?|km|miles?|minutes?|mins?|hours?|days?|weeks?|months?|years?|times|people|games?|friends|followers|calories|steps|points|timer|dage|uger|måneder|år|gange)(?!\p{L}))`
const NUMBER_WORD = String.raw`(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a hundred|hundred|half a)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine|hundred))?`
const MONTH = String.raw`(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|maj|okt)[a-z]*`
const STREET_END = String.raw`(?:, ?\d{1,2}\.? ?(?:sal|tv|th|mf|st)\b\.?(?: ?(?:tv|th|mf)\b\.?)?)?`
const HAS_ID = String.raw`booking|reservation|ref(?:erence)?|confirmation|tracking|order|case|claim|ticket|policy|insurance|member(?:ship)?|account|customer|client|employee|student|patient|passport|licen[cs]e|driver'?s licen[cs]e|plate|number plate|registration|visa|tax|vat|cvr|ssn|cpr|konto|kundenummer|pas|kørekort|nummerplade|sagsnummer|ordre|police|iban|routing|sort code|serial|imei`

/**
 * Order matters: the first rule that claims some text keeps it. With \`tail\`
 * only the last group is hidden, so "my pin is" stays and the pin goes.
 */
const RULES: { kind: Kind; re: RegExp; check?: (match: string) => boolean; tail?: boolean }[] = [
  { kind: 'SECRET', re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?|ssh|s?ftp):\/\/[^\s<>"']+/gi },
  { kind: 'SECRET', re: /\b[A-Z][A-Z0-9_]{0,40}(?:PASSWORD|SECRET|TOKEN|KEY|PASS|PWD)[A-Z0-9_]{0,20}\s?=\s?["']?([^\s"']{4,})/g, tail: true },
  {
    kind: 'SECRET',
    re: new RegExp(String.raw`\b(?:pass ?word|pass ?code|pass ?phrase|pin(?: ?code)?|pwd|otp|2fa(?: code)?|cvv|cvc|security code|door code|gate code|alarm code|unlock code|kodeord|adgangskode|pinkode|dørkode|wifi code)${IS}["']?([^\s"']{3,64})`, 'giu'),
    check: isValue,
    tail: true,
  },
  { kind: 'SECRET', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g },
  { kind: 'EMAIL', re: /(?<![\p{L}\d._%+-])[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.[a-z]{2,}/giu },
  { kind: 'LINK', re: /\b(?:https?:\/\/|www\.)[^\s<>"']*[^\s<>"'.,;:!?)\]]/gi },
  { kind: 'SECRET', re: /\b(?:sk|pk|rk|ghp|gho|ghs|xox[abpr]|glpat|hf|gsk|AIza|AKIA|ASIA)[-_]?[A-Za-z0-9_-]{16,}/g },
  { kind: 'SECRET', re: /(?<![\w-])eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{5,}/g },
  { kind: 'SECRET', re: /\b(?:0x)?[a-f0-9]{64}\b/gi },
  { kind: 'EMAIL', re: /(?<![\p{L}\d._+-])[\p{L}\d._+-]{1,40}(?: ?[([]at[)\]] ?| at )[\p{L}\d-]{2,40}(?: ?[([]dot[)\]] ?| dot )[a-z]{2,10}(?:(?: dot )[a-z]{2,4})?\b/giu },
  { kind: 'WALLET', re: /(?<![\p{L}\d.@/-])[\p{L}\d-]{2,40}\.(?:sol|eth|bnb|zec)(?![\p{L}\d])/giu },
  {
    kind: 'LINK',
    re: /(?<![\p{L}\d.@/_-])(?:(?:[a-z\d-]{2,40}\.){1,3}(?:com|net|org|io|dk|de|se|no|uk|co|eu|nl|fr|es|it|pl|ch|ca|us|info|biz|shop|store|xyz|fun|gg|tv|ai)|(?:t|wa|fb|discord|linktr)\.(?:me|gg|ee))(?:\/[^\s<>"']*[^\s<>"'.,;:!?)\]]|(?![\p{L}\d.(_-]))/giu,
  },
  { kind: 'HANDLE', re: /(?<![\p{L}\d#])[\p{L}\d_.]{2,32}#\d{4}(?!\d)/gu },
  {
    kind: 'HANDLE',
    re: new RegExp(String.raw`\b(?:user ?name|gamer ?tag|nick ?name|brugernavn|(?:my|mit|min) (?:discord|telegram|snap(?:chat)?|insta(?:gram)?|ig|tiktok|steam|twitch|reddit|twitter|x|roblox|psn|xbox|handle|tag|user|nick)(?: (?:name|id|tag|handle|user))?)${IS}["']?([\p{L}\d_.-]{3,40})`, 'giu'),
    check: isValue,
    tail: true,
  },
  { kind: 'ID', re: /\b(?:[a-f\d]{2}:){5}[a-f\d]{2}\b/gi },
  { kind: 'ID', re: /(?<![\p{L}\d:])(?:[a-f\d]{1,4}:){4,7}[a-f\d]{1,4}(?![\p{L}\d:])/giu },
  { kind: 'PLACE', re: /(?<![\d.])-?\d{1,3}\.\d{4,}°?,? {0,2}-?\d{1,3}\.\d{4,}(?!\d)/g },
  { kind: 'WALLET', re: /\b0x[a-f0-9]{40}\b/gi },
  { kind: 'WALLET', re: /\b(?:bc1|ltc1|zs1|u1|cosmos1|addr1|tb1)[a-z0-9]{25,}\b/g },
  { kind: 'SECRET', re: /\b[1-9A-HJ-NP-Za-km-z]{80,90}\b/g },
  { kind: 'WALLET', re: /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g, check: mixed },
  { kind: 'WALLET', re: /\b(?:[13]|t1|t3|D|L|r)[1-9A-HJ-NP-Za-km-z]{25,34}\b/g, check: mixed },
  { kind: 'SECRET', re: /\b[A-Za-z0-9_-]{28,}\b/g, check: mixed },
  { kind: 'SECRET', re: /\b[A-Za-z0-9]{20,27}\b/g, check: (m) => mixed(m) && m.replace(/\D/g, '').length > 2 },
  { kind: 'ID', re: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g },
  { kind: 'ID', re: /\b\d(?:[ -]?\d){12,18}\b/g, check: luhn },
  { kind: 'ID', re: /\b\d{3}-\d{2}-\d{4}\b/g },
  { kind: 'ID', re: /\b\d{6}-\d{4}\b/g },
  { kind: 'ID', re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
  { kind: 'DATE', re: /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[/.-]\d{1,2}[/.-](?:19|20)?\d{2}\b/g },
  {
    kind: 'DATE',
    re: /\b(?:\d{1,2}(?:st|nd|rd|th)?\.? (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,? (?:19|20)\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?,? (?:19|20)\d{2})\b/gi,
  },
  { kind: 'DATE', re: new RegExp(String.raw`\b(?:born|birthday|dob|date of birth|b-?day|married|died|født|fødselsdag)\b(?: (?:is|was|er|on|in|den|the|i|:)){0,2}:? {0,2}(\d{1,2}(?:st|nd|rd|th)?\.? (?:of )?${MONTH}(?:,? \d{4})?|${MONTH}\.? \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?|(?:19|20)\d{2})\b`, 'giu'), tail: true },
  {
    kind: 'AMOUNT',
    re: new RegExp(String.raw`(?:US\$|[$€£¥₹₿])\s?(?:${NUMBER})${SCALE}(?![\p{L}\d])`, 'giu'),
  },
  {
    kind: 'AMOUNT',
    re: new RegExp(
      String.raw`(?<![\p{L}\d.,])(?:${NUMBER})${SCALE}\s?(?:[$€£¥]|(?:${COINS}|dollars?|bucks|euros?|pounds?|kroner|kr|rupees|naira|bitcoins?|solana|zcash)(?![\p{L}\d]))`,
      'giu',
    ),
  },
  { kind: 'AMOUNT', re: /(?<![\p{L}\d.,])\d+(?:[.,]\d+)?\s?(?:k|mio|million|billion|thousand)(?![\p{L}\d])/giu },
  { kind: 'AMOUNT', re: new RegExp(String.raw`(?<![\p{L}\d.,])(?:${NUMBER})${SCALE}\s?\$[A-Z][A-Z\d]{1,11}\b`, 'gu') },
  { kind: 'AMOUNT', re: new RegExp(String.raw`\b${NUMBER_WORD} (?:grand|k|thousand|million|mil|billion)(?: (?:dollars|euros|pounds|kroner|bucks))?(?!\p{L})${NOT_MONEY}(?! (?:light|people|other|ways))`, 'giu') },
  { kind: 'AMOUNT', re: new RegExp(String.raw`\b(?:${MONEY_WORD})\b(?: \p{L}{1,10}){0,3}:? ((?:${NUMBER})${SCALE})(?![\p{L}\d])${NOT_MONEY}`, 'giu'), check: (m) => m.replace(/\D/g, '').length > 2 || /[km]$/i.test(m), tail: true },
  { kind: 'AMOUNT', re: new RegExp(String.raw`(?:^|[^\p{L}])(?:${MONEY_VERB}|paid|lost|owes? me|owe|made|gave|left me|skylder mig|skylder|betalte|tabte)(?: \p{L}{1,10}){0,2} ((?:${NUMBER})${SCALE})(?![\p{L}\d])${NOT_MONEY}`, 'giu'), check: (m) => m.replace(/\D/g, '').length > 2 || /[km]$/i.test(m), tail: true },
  { kind: 'AMOUNT', re: /(?<![\p{L}\d.,])(\d{1,3}(?:[,.]\d{3})+|\d{3,})(?= ?(?:a|per|\/|om) ?(?:year|month|week|hour|yr|mo|måneden|året|timen|ugen|måned|år)(?!\p{L}))/giu },
  { kind: 'PHONE', re: /\b(?:call|text|phone|number|cell|mobile|ring|reach|tlf|nummer|telefon)\b[^\d\n+]{0,14}(\d{3}[ .-]\d{4}|\d{8})(?!\d)/giu, tail: true },
  { kind: 'PHONE', re: /(?<![\p{L}\d])(?:\+|00)\d{1,3}(?:[ .-]?\(?\d{1,4}\)?){2,6}(?!\d)/gu, check: (m) => m.replace(/\D/g, '').length >= 8 },
  { kind: 'PHONE', re: /(?<![\p{L}\d])\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}(?!\d)/gu },
  { kind: 'PHONE', re: /(?<![\p{L}\d.,])\d{2} \d{2} \d{2} \d{2}(?!\d)/gu },
  { kind: 'HANDLE', re: /(?<![\p{L}\d.])@[a-z0-9_.]{2,}[a-z0-9_]/giu },
  {
    kind: 'ADDRESS',
    re: /\b\d{1,5}[a-z]? (?:[A-Z][\p{L}'.]+ ){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Boulevard|Blvd|Court|Ct|Way|Place|Pl|Square|Terrace|Close)\b\.?/giu,
  },
  { kind: 'ADDRESS', re: /\b(?:apt|apartment|suite|flat|lejlighed)\.? ?(?:no\.? ?|nr\.? ?|#)?(\d{1,5}[a-z]?|[a-z]\d{1,4})(?![\p{L}\d])/giu, tail: true },
  { kind: 'ADDRESS', re: /\b(?:GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2})\b/g },
  { kind: 'ADDRESS', re: /\b[A-Z]{2} \d{5}(?:-\d{4})?\b/g },
  { kind: 'ADDRESS', re: /(?<![\p{L}\d.,$€£-])\d{4,5} \p{Lu}[\p{L}]+(?: \p{Lu}[\p{L}]*)?(?!\p{L})/gu, check: startsWithCity },
  {
    kind: 'ADDRESS',
    re: new RegExp(String.raw`(?<!\p{L})\p{L}{1,40}(?:vej|gade|allé|alle|stræde|gatan|straße|strasse) \d{1,4}[a-z]?(?!\p{L})${STREET_END}`, 'giu'),
  },
  {
    kind: 'COMPANY',
    re: /(?<![\p{L}\d])(?:\p{Lu}[\p{L}\d'’.-]{0,30} (?:& |and |og )?){1,4}(?:Inc|LLC|Ltd|GmbH|ApS|A\/S|IVS|I\/S|AB|PLC|Corp|Corporation|Limited|BV|Oy|LLP)(?![\p{L}\d])/gu,
  },
  { kind: 'PLACE', re: /(?<![\p{L}\d])(?:University|College|School|Bank|Bishop|Church|Port) of (?:the )?\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+)?/gu },
  {
    kind: 'PLACE',
    re: /(?<![\p{L}\d])(?:(?:\p{Lu}[\p{L}'’-]{1,30}|St\.|Mt\.) ){1,4}(?:Hospital|University|College|School|Clinic|Church|Academy|High|Elementary|Kindergarten|Prison|Gymnasium|Skole|Kirke|Sygehus|Universitet|Børnehave)(?!\p{L})/gu,
    check: (m) => !/^(?:The|A|An|My|Our|Your|His|Her|High|Primary|Middle|Public|Private|Which|What|Is|Best|Law|Medical|Business|Sunday|Old|New)\b/.test(m),
  },
  {
    kind: 'ID',
    re: new RegExp(String.raw`\b(?:${HAS_ID})(?: (?:number|no\.?|nr\.?|id|ref(?:erence)?|code|nummer|#))?(?:${IS}| |\s?#)["'#]?([A-Z\d][A-Z\d-]{3,24}|[A-Z]{2} \d{2} \d{3})(?![\p{L}\d])`, 'giu'),
    check: hasDigit,
    tail: true,
  },
  { kind: 'ID', re: /(?<![\p{L}\d.,])\d{7,}(?![\d.,]?\d)/gu },
]

/** "2200 København" is an address, "2024 World Cup" is not. */
function startsWithCity(value: string): boolean {
  const name = value.replace(/^\d+ /, '').toLowerCase()
  return CITY.has(name) || CITY.has(name.split(' ')[0])
}

function mixed(value: string): boolean {
  return /\d/.test(value) && /[a-zA-Z]/.test(value)
}

function luhn(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i])
    if (i % 2 === 1) n = n > 4 ? n * 2 - 9 : n * 2
    sum += n
  }
  return sum % 10 === 0
}

const WORD = /\p{L}[\p{L}'’-]*/gu
const isCapital = (word: string) => /^\p{Lu}/u.test(word)
const base = (word: string) => word.toLowerCase().replace(/['’]s?$/, '')
const plain = (word: string) => word.normalize('NFD').replace(/\p{M}/gu, '')
const isSure = (key: string) => SURE.has(key) || (key.length > 3 && SURE.has(plain(key)))

/** Words that come right before a person's name. */
const NAME_CUE =
  /(?:\b(?:my name is|my name['’]s|i am called|call me|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?|jeg hedder|mit navn er|me llamo|signed|regards,|cheers,|sincerely,)\s+)$/i
const IM_CUE = /\b(?:named|called|i am|i['’]m|im|this is|it['’]s|jeg er)\s+$/i
const PERSON_CUE =
  /\b(?:my|our|his|her|their|min|mit|vores|hans|hendes|deres)\s+(?:(?!and |og )[\p{L}\d'-]{1,12}\s+){0,4}(?:ex(?:[- ](?:wife|husband|girlfriend|boyfriend|gf|bf))?|wife|husband|girlfriend|boyfriend|gf|bf|partner|fianc[eé]e?|friend|bestie|bff|buddy|mate|bro|brother|sister|mom|mum|mother|dad|father|son|daughter|baby|cousin|uncle|aunt|niece|nephew|grandma|grandpa|in[- ]law|boss|manager|supervisor|landlord|therapist|doctor|dentist|lawyer|teacher|coach|dealer|coworker|co-worker|colleague|client|roommate|flatmate|housemate|neighbou?r|kid|dog|cat|kæreste|kone|mand|eks|chef|leder|ven|veninde|mor|far|bror|søster|søn|datter|fætter|kusine|onkel|tante|nabo|kollega|udlejer|læge|lærer|hund|kat)\s*,?\s+$/iu
/** A capital letter right after these is somebody's nickname or title. */
const TITLE_BEFORE = /(?:^|[^\p{L}])((?:Big|Little|Lil|Young|Old|Crazy|Fat|Slim|Uncle|Aunt|Auntie|Coach|Officer|Judge|Father|Sister|Captain|DJ|King|Queen|Onkel|Tante) )$/u
/** With a capital letter after them these are about a person, "tell Kwame". */
const TALK_CUE = /(?<!\p{L})(?:tell|text|call|ask|dear|kære|sig til|spørg)\s+$/iu
const VERB_AFTER =
  /^\s+(?:owes?|owed|said|says|told|tells|asked|wants?|wanted|left|cheated|lied|called|texted|sent|has|had|was|is|got|gave|took|lost|stole|sold|bought|moved|and i|works?|worked|died|needs?|keeps?)\b/i
const PLACE_CUE =
  /\b(?:live in|living in|lives in|lived in|moved to|moving to|born in|grew up in|raised in|based in|located in|stuck in|i['’]?m from|i am from|bor i|boede i|født i|kommer fra|flyttet til|flytter til)\s+(?:the\s+)?$/i
/** Weaker words. Only a town we know counts after these, not just any word with a capital letter. */
const TOWN_CUE =
  /(?:\b(?:fly(?:ing)?|flew|driv(?:e|ing)|trip|travel(?:l?ing)?|going|went|headed|back|commut(?:e|ing)|rejser?|kører|tager)\s+(?:home |back )?(?:from|to|fra|til)|\b(?:house|home|flat|apartment|condo|place|room|office|job|store|shop|family|parents|friends|hus|lejlighed|arbejde|kontor) (?:in|i)|(?:^|[,.;]|\band|\b\d\d|\bman|\bwoman|\bguy|\bgirl)\s*(?:from|fra))\s+$/i
const WORK_CUE =
  /\b(?:work(?:s|ed|ing)? (?:at|for)|jobs? (?:at|with)|interview(?:ed|ing)? (?:at|with|for)|employed (?:at|by)|intern(?:ed|ing|ship)? (?:at|with)|hired (?:at|by)|fired (?:from|by)|laid off (?:from|by)|(?:quit|left|leaving|sued|suing) (?:my job at)|resign(?:ed|ing)? from|contract with|arbejder (?:hos|for|på|i)|arbejdede (?:hos|for|på)|ansat (?:hos|i|på)|fyret fra|fyrede mig fra|job(?:bet)? hos)\s+(?:the\s+)?$/i
/** "a 29 year old nurse at Bellevue" */
const ROLE_AT = /\b(?:i['’]?m|i am|as|he['’]?s|she['’]?s|is)\s+an?\s+(?:[\p{L}\d-]{1,16}\s+){1,6}at\s+(?:the\s+)?$/iu
const STUDY_CUE = /\b(?:study(?:ing)? at|student at|studied at|graduated from|dropped out of|go(?:es|ing)? to school at|læser på|går på)\s+(?:the\s+)?$/i
/** The name under a letter, often in lower case. */
const SIGNED = /\n\s*(?:(?:best|kind|warm|many)?\s*(?:regards|wishes)|best|br|cheers|thanks|thank you|sincerely|love|xoxo|mvh|vh|hilsen|med venlig hilsen|kh|knus|kærlig hilsen)\s*[,.!]?\s*\n\s*$/i
const NOT_A_NAME = new Set(
  'i a an the and or but so not just very really here there back sure sorry fine good bad ok okay happy sad tired done going trying thinking looking worried scared broke single married divorced pregnant sick depressed home in on at from about to with for of my your his her their this that it we you he she they who what when where why how if is are was be mr mrs ms dr also still now never always monday tuesday wednesday thursday friday saturday sunday claude zlaude today tomorrow'.split(
    ' ',
  ),
)

function findNames(text: string, taken: (start: number, end: number) => boolean): Span[] {
  const spans: Span[] = []
  const words = [...text.matchAll(WORD)].map((m) => ({ word: m[0], start: m.index, end: m.index + m[0].length }))

  /** Takes the surname too: capitalized words right after, separated by one space. */
  const extend = (from: number): number => {
    let last = from
    for (let i = from + 1; i < words.length && i <= from + 3; i++) {
      const gap = text.slice(words[i - 1].end, words[i].start)
      if (gap === ' & ' && isCapital(words[i].word)) {
        last = i
        continue
      }
      if (!/^ (?:(?:van|von|de|der|da|bin|al|el) )?$/.test(gap) && !/^\. $/.test(gap)) break
      if (gap === '. ' && words[i - 1].word.length !== 1) break
      if (!isCapital(words[i].word) || NOT_A_NAME.has(base(words[i].word))) break
      last = i
    }
    return last
  }

  /** How many words from here make up something in a list, longest first. */
  const listed = (list: Set<string>, i: number): number => {
    for (let n = Math.min(3, words.length - i); n > 0; n--) {
      if (list.has(base(text.slice(words[i].start, words[i + n - 1].end)))) return n
    }
    return 0
  }
  let lastPlace = -1

  for (let i = 0; i < words.length; i++) {
    const { word, start, end } = words[i]
    const key = base(word)
    if (taken(start, end)) continue
    const before = text.slice(Math.max(0, start - 80), start)
    const after = text.slice(end, end + 24)
    const capital = isCapital(word)
    const opens = /(?:^|[.!?\n:]\s*)$/.test(before)
    const blocked = NOT_A_NAME.has(key)

    const take = (last: number, kind: Kind) => {
      spans.push({ start, end: words[last].end, kind })
      if (kind === 'PLACE') lastPlace = words[last].end
      i = last
    }
    if (!blocked) {
      const role = ROLE_AT.test(before)
      if (role || WORK_CUE.test(before)) {
        const n = listed(COMPANY, i)
        if (capital || n) {
          take(Math.max(capital ? extend(i) : 0, i + n - 1), 'COMPANY')
          continue
        }
      }
      if (capital && STUDY_CUE.test(before)) {
        take(extend(i), 'PLACE')
        continue
      }
      const town = listed(CITY, i)
      // "from berlin to lagos", "Austin, Texas"
      const gap = lastPlace < 0 ? '' : text.slice(lastPlace, start)
      const follows = lastPlace >= 0 && start - lastPlace < 6 && (/^(?: to | and | or |, | til | og )$/.test(gap) ? town > 0 : false)
      if ((PLACE_CUE.test(before) && (capital || town)) || (town && (follows || TOWN_CUE.test(before)))) {
        take(Math.max(capital ? extend(i) : 0, i + town - 1), 'PLACE')
        continue
      }
    }

    const nextIsCapital =
      i + 1 < words.length && text.slice(end, words[i + 1].start) === ' ' && isCapital(words[i + 1].word) && words[i + 1].word !== 'I'
    const isName =
      !blocked &&
      (NAME_CUE.test(before) ||
        isSure(key) ||
        (SIGNED.test(before) && /^(?:[ ]\p{L}+)?\s*$/u.test(text.slice(end))) ||
        (IM_CUE.test(before) && capital) ||
        (TALK_CUE.test(before) && capital && word !== word.toUpperCase() && !KNOWN.has(key) && !COMPANY.has(key)) ||
        (PERSON_CUE.test(before) && (capital || MAYBE.has(key)) && !VERB_AFTER.test(' ' + word)) ||
        (MAYBE.has(key) && capital && (!opens || nextIsCapital || VERB_AFTER.test(after))))

    if (isName) {
      let last = capital ? extend(i) : i
      // "sarah jones" in lower case. "emma cook dinner" would be a rare thing to write.
      const next = words[last + 1]
      if (last === i && !/['’]s$/.test(word) && next && text.slice(end, next.start) === ' ' && LAST.has(base(next.word))) last++
      let stop = words[last].end
      const title = capital ? before.match(TITLE_BEFORE)?.[1].length ?? 0 : 0
      // "Jonas's" keeps its ending, so the sentence still reads.
      const possessive = words[last].word.match(/['’]s?$/)
      if (possessive) stop -= possessive[0].length
      spans.push({ start: taken(start - title, start) ? start : start - title, end: stop, kind: 'NAME' })
      i = last
    }
  }
  return spans
}

/** Twelve words in a row that are all in the wallet word list is a seed phrase. */
function findSeeds(text: string): Span[] {
  const spans: Span[] = []
  const words = [...text.matchAll(/[a-z]+/gi)].map((m) => ({ w: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length }))
  let run = 0
  const close = (endIndex: number) => {
    if (run >= 9) spans.push({ start: words[endIndex - run + 1].start, end: words[endIndex].end, kind: 'SECRET' })
    run = 0
  }
  words.forEach((item, i) => {
    const gap = i > 0 ? text.slice(words[i - 1].end, item.start) : ''
    if (run > 0 && !/^[\s,.\d):-]{1,6}$/.test(gap)) close(i - 1)
    if (SEED.has(item.w)) run++
    else close(i - 1)
  })
  close(words.length - 1)
  return spans
}

export function detect(text: string): Span[] {
  const spans: Span[] = []
  // One mark per character. Looking through all spans every time is slow when there are thousands.
  const marks = new Uint8Array(text.length)
  const taken = (start: number, end: number) => {
    for (let i = start; i < end; i++) if (marks[i]) return true
    return false
  }
  const keep = (found: Span[]) => {
    for (const span of found) {
      spans.push(span)
      marks.fill(1, span.start, span.end)
    }
  }

  keep(findSeeds(text))
  for (const { kind, re, check, tail } of RULES) {
    for (const match of text.matchAll(re)) {
      // The last group sits at the end of the match, except for a closing quote that is never part of it.
      const value = tail ? match[1] : match[0]
      const start = tail ? match.index + match[0].lastIndexOf(value) : match.index
      const trimmed = tail ? value.replace(/[.,!?;:)]+$/, '') : value
      const end = start + trimmed.length
      if (trimmed.trim() === '' || taken(start, end) || (check && !check(trimmed))) continue
      keep([{ start, end, kind }])
    }
  }
  keep(findNames(text, taken))

  // A name found once is hidden everywhere in the message, however it is written.
  const known = new Set(
    spans.filter((s) => s.kind === 'NAME').flatMap((s) => text.slice(s.start, s.end).toLowerCase().split(/\s+/)),
  )
  for (const match of text.matchAll(WORD)) {
    const word = base(match[0])
    if (!known.has(word) || word.length < 3 || MAYBE.has(word) || NOT_A_NAME.has(word)) continue
    // A surname can be an ordinary word, so in lower case only a certain name counts.
    if (!isCapital(match[0]) && !isSure(word)) continue
    const start = match.index
    const end = start + word.length
    if (!taken(start, end)) keep([{ start, end, kind: 'NAME' }])
  }

  return spans.sort((a, b) => a.start - b.start)
}

// ───────────────────────── when it is not sure ─────────────────────────

/** Something that could point to you, but that Claude may also need. The user is asked instead. */
export type Doubt = { text: string; start: number; why: 'age' | 'job' | 'place' | 'work' | 'date' | 'word' }

const ABOUT_ME = /(?<!\p{L})(?:i|i['’]?m|i['’]ve|i['’]d|im|my|mine|me|we|our|jeg|min|mit|mine|mig|vi|vores)(?!\p{L})/iu
const AGE = /(?<!\p{L})(?:i['’]?m|i am|jeg er|turned|turning|aged?|he['’]?s|she['’]?s|(?:he|she|kid|son|daughter|wife|husband|gf|bf|girlfriend|boyfriend) is|a)\s+(\d{1,2})(?=\s*(?:$|[,.!?;)\n]|years?\b|yrs?\b|yo\b|y\/o|år|and\b|og\b|[mf]\b|male|female|-year|with\b))(?!\s*(?:years?|år)\s+(?:ago|into|in\b|siden))|(?<=\p{L}, )(\d{2})(?=,\s)|(?<![\d.,])(\d{1,2})(?=(?: |-)years?(?: |-)olds?\b| ?y\/?o\b| år gammel)/giu
const LOOKS_LIKE_CODE = /[{};]\s*$|=>|<\/|\bfunction\b|\bconst\b|\bimport\b/m

const DAY = new RegExp(String.raw`(?<![\p{L}\d])(?:\d{1,2}(?:st|nd|rd|th)?\.? (?:of )?${MONTH}|${MONTH}\.? \d{1,2}(?:st|nd|rd|th)?)(?![\p{L}\d])`, 'giu')
const IN_TOWN = /(?<!\p{L})(?:in|from|to|near|around|outside|i|fra|til|ved) $/iu

/** At most a few, and none for texts that are not about the person writing. */
export function doubts(text: string, overrides: Overrides = {}, most = 6): Doubt[] {
  if (!ABOUT_ME.test(text) || LOOKS_LIKE_CODE.test(text)) return []
  const out: Doubt[] = []
  const asked = new Set<string>()
  const add = (value: string, start: number, why: Doubt['why']) => {
    const key = overrideKey(value)
    if (asked.has(key) || overrides[key] !== undefined) return
    asked.add(key)
    out.push({ text: value, start, why })
  }
  const parts = pieces(text, overrides)
  const black = new Uint8Array(text.length)
  for (const piece of parts) if (piece.kind) black.fill(1, piece.start, piece.start + piece.text.length)
  const seen = (start: number, length: number) => !black.subarray(start, start + length).includes(1)
  for (const match of text.matchAll(AGE)) {
    const value = match[1] ?? match[2] ?? match[3]
    const start = match.index + match[0].lastIndexOf(value)
    if (Number(value) > 0 && seen(start, value.length)) add(value, start, 'age')
  }
  for (const match of text.matchAll(DAY)) if (seen(match.index, match[0].length)) add(match[0], match.index, 'date')
  for (const piece of parts) {
    if (piece.kind) continue
    const from = piece.start
    const words = [...piece.text.matchAll(WORD)]
    for (let i = 0; i < words.length; i++) {
      const word = words[i][0]
      const start = from + words[i].index
      const key = base(word)
      const before = text.slice(Math.max(0, start - 60), start)
      if (JOB.has(key)) {
        if (/(?<!\p{L})(?:i['’]?m|i am|i work as|working as|job as|jeg er|jeg arbejder(?: [^.!?\n]{1,40})? som)(?: [\p{L}\d-]+){0,6} $/iu.test(before)) add(word, start, 'job')
        continue
      }
      const two = words[i + 1] ? base(piece.text.slice(words[i].index, words[i + 1].index + words[i + 1][0].length)) : ''
      if (COMPANY.has(two) || (COMPANY.has(key) && (/(?<!\p{L})(?:at|for|from|with|hos|fra) $/iu.test(before) || (word.length > 2 && word === word.toUpperCase())))) {
        add(text.slice(start, start + (COMPANY.has(two) ? two : word).length), start, 'work')
        if (COMPANY.has(two)) i++
        continue
      }
      if (BIG_CITY.has(two)) {
        add(text.slice(start, start + two.length), start, 'place')
        i++
        continue
      }
      if (BIG_CITY.has(key) && !MAYBE.has(key) && key !== 'nice' && key !== 'queens') {
        add(word, start, 'place')
        continue
      }
      if (CITY.has(key) && !MAYBE.has(key) && IN_TOWN.test(before)) {
        add(word, start, 'place')
        continue
      }
      const first = /(?:^|[.!?\n:"“(]\s*)$/.test(before)
      if (isCapital(word) && !first && word.length > 2 && word !== word.toUpperCase() && !KNOWN.has(key) && !NOT_A_NAME.has(key)) {
        let last = i
        while (last + 1 < words.length && last < i + 3) {
          const next = words[last + 1]
          if (piece.text.slice(words[last].index + words[last][0].length, next.index) !== ' ' || !isCapital(next[0]) || next[0] === 'I') break
          last++
        }
        add(piece.text.slice(words[i].index, words[last].index + words[last][0].length), start, 'word')
        i = last
      }
    }
  }
  // Many at once means a list or a story, and asking about all of it helps nobody.
  const kept = out.length > most ? out.filter((d) => d.why !== 'word').slice(0, most) : out
  return kept.sort((a, b) => a.start - b.start)
}

// ───────────────────────── what the user changed by hand ─────────────────────────

/** Words and passages the user picked. `true` blacks out, `false` leaves visible. Keyed by lower-case text. */
export type Overrides = Record<string, boolean>

/** `rule` is the key of the override that made this piece black, if the user did it. */
export type Piece = { text: string; kind: Kind | null; start: number; rule?: string }

/** Lower case that never changes the length, so positions still match the message. */
export const overrideKey = (text: string) =>
  Array.from(text, (c) => (c.toLowerCase().length === c.length ? c.toLowerCase() : c)).join('')

const PICKED_WORD = /[\p{L}\d][\p{L}\d'’_-]*/gu
const ONE_WORD = /^[\p{L}\d][\p{L}\d'’_-]*$/u
const inWord = (char: string | undefined) => char !== undefined && /[\p{L}\d]/u.test(char)

/** Drops spaces at the ends and grows to whole words, so half a name is never left behind. */
export function wholeWords(text: string, from: number, to: number): { start: number; end: number } {
  let start = from
  let end = to
  while (start < end && /\s/.test(text[start])) start++
  while (end > start && /\s/.test(text[end - 1])) end--
  if (start === end) return { start, end }
  while (inWord(text[start]) && inWord(text[start - 1])) start--
  while (inWord(text[end - 1]) && inWord(text[end])) end++
  return { start, end }
}

/** Splits a message into pieces that are either visible or black. */
export function pieces(text: string, overrides: Overrides = {}): Piece[] {
  let spans: (Span & { rule?: string })[] = detect(text).filter((s) => overrides[overrideKey(text.slice(s.start, s.end))] !== false)
  const picked = Object.keys(overrides).filter((key) => overrides[key] && key)
  const words = new Set(picked.filter((key) => ONE_WORD.test(key)))

  if (words.size > 0) {
    for (const match of text.matchAll(PICKED_WORD)) {
      const rule = overrideKey(match[0])
      if (!words.has(rule)) continue
      const start = match.index
      const end = start + match[0].length
      if (!spans.some((s) => start < s.end && end > s.start)) spans.push({ start, end, kind: 'HIDDEN', rule })
    }
  }

  const lower = overrideKey(text)
  for (const rule of picked) {
    if (words.has(rule)) continue
    for (let at = lower.indexOf(rule); at !== -1; at = lower.indexOf(rule, at + rule.length)) {
      let { start, end } = wholeWords(text, at, at + rule.length)
      if (spans.some((s) => s.start <= start && s.end >= end)) continue
      // A passage swallows everything it touches, so nothing sticks out at the ends.
      const touched = spans.filter((s) => start < s.end && end > s.start)
      start = Math.min(start, ...touched.map((s) => s.start))
      end = Math.max(end, ...touched.map((s) => s.end))
      spans = spans.filter((s) => !touched.includes(s))
      spans.push({ start, end, kind: 'HIDDEN', rule })
    }
  }
  spans.sort((a, b) => a.start - b.start)

  const out: Piece[] = []
  let at = 0
  for (const span of spans) {
    if (span.start > at) out.push({ text: text.slice(at, span.start), kind: null, start: at })
    out.push({ text: text.slice(span.start, span.end), kind: span.kind, start: span.start, ...(span.rule ? { rule: span.rule } : {}) })
    at = span.end
  }
  if (at < text.length) out.push({ text: text.slice(at), kind: null, start: at })
  return out
}

/** Blacks out whatever is highlighted. */
export function hideRange(text: string, from: number, to: number, overrides: Overrides): Overrides {
  const { start, end } = wholeWords(text, from, to)
  return start === end ? overrides : { ...overrides, [overrideKey(text.slice(start, end))]: true }
}

/** The black piece that covers the whole highlight, if there is one. */
export function hiddenAround(text: string, from: number, to: number, overrides: Overrides): Piece | undefined {
  const { start, end } = wholeWords(text, from, to)
  return pieces(text, overrides).find((p) => p.kind && p.start <= start && p.start + p.text.length >= end)
}

/** Fixing a typo inside something you blacked out must not bring it back. This moves the rule along. */
export function followEdit(before: string, after: string, overrides: Overrides): Overrides {
  const mine = pieces(before, overrides).filter((p) => p.rule)
  if (mine.length === 0 || before === after) return overrides
  const most = Math.min(before.length, after.length)
  let head = 0
  while (head < most && before[head] === after[head]) head++
  let tail = 0
  while (tail < most - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++
  const cut = before.length - tail
  const added = after.length - tail

  let next = overrides
  for (const piece of mine) {
    const stop = piece.start + piece.text.length
    if (cut < piece.start || head > stop) continue
    const from = piece.start <= head ? piece.start : added
    const to = stop >= cut ? (head === stop ? stop : stop + after.length - before.length) : head
    const rule = piece.rule as string
    if (to <= from) {
      // Rubbed out letter by letter, so the last letter should not stay on as a rule.
      if (piece.text.length < 3) {
        next = { ...next }
        delete next[rule]
      }
      continue
    }
    const { start, end } = wholeWords(after, from, to)
    const moved = overrideKey(after.slice(start, end))
    if (!moved || moved === rule) continue
    next = { ...next, [moved]: true }
    const elsewhere = pieces(after, { [rule]: true }).some((p) => p.rule === rule && (p.start >= end || p.start + p.text.length <= start))
    if (!elsewhere) delete next[rule]
  }
  return next
}

// ───────────────────────── swapping values for labels and back ─────────────────────────

/** Remembers which label stands for which value. Lives in the tab and is never sent. */
export class Vault {
  private byValue = new Map<string, string>()
  private byLabel = new Map<string, string>()
  private counts = new Map<Kind, number>()

  label(value: string, kind: Kind): string {
    const key = value.toLowerCase().trim()
    const existing = this.byValue.get(key)
    if (existing) return existing
    const n = (this.counts.get(kind) ?? 0) + 1
    this.counts.set(kind, n)
    const label = `[${kind}_${n}]`
    this.byValue.set(key, label)
    this.byLabel.set(label, value)
    return label
  }

  /** Keeps labels that are already written in a text from being handed out again. */
  reserve(text: string): void {
    for (const label of text.match(LABEL) ?? []) {
      const at = label.lastIndexOf('_')
      const kind = label.slice(1, at) as Kind
      const n = Number(label.slice(at + 1, -1))
      if (n < 1_000_000) this.counts.set(kind, Math.max(this.counts.get(kind) ?? 0, n))
    }
  }

  value(label: string): string | undefined {
    return this.byLabel.get(label)
  }

  mask(text: string, overrides: Overrides = {}): string {
    return pieces(text, overrides)
      .map((piece) => (piece.kind ? this.label(piece.text, piece.kind) : piece.text))
      .join('')
  }

  restore(text: string): string {
    return text.replace(LABEL, (label) => this.byLabel.get(label) ?? label)
  }
}

export const LABEL = /\[[A-Z]+_\d+\]/g

/** While an answer streams in, holds back a label that has only half arrived. */
export function holdPartial(text: string): string {
  return text.replace(/\[[A-Z]*_?\d*$/, '')
}
