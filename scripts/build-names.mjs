/**
 * Builds the name list the browser uses to black out people. Names come from
 * the faker locales (MIT). A name that is also an ordinary word ("Will",
 * "Hope", "Mark") goes in a separate list, because masking it every time
 * would ruin normal sentences.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { allLocales } from '@faker-js/faker'
import { wordlists } from 'bip39'

const LOCALES = [
  'en', 'en_US', 'en_GB', 'en_IN', 'en_NG', 'da', 'sv', 'nb_NO', 'de', 'nl', 'fr', 'es', 'es_MX', 'it',
  'pt_BR', 'pt_PT', 'pl', 'tr', 'ro', 'cs_CZ', 'sk', 'hr', 'hu', 'fi', 'id_ID', 'vi', 'az', 'sr_RS_latin', 'af_ZA',
]
const EXTRA = [
  'mohammed', 'muhammad', 'mohamed', 'ahmed', 'ali', 'fatima', 'aisha', 'omar', 'yusuf', 'hassan', 'hussein', 'ibrahim',
  'layla', 'zainab', 'wei', 'ming', 'hiroshi', 'yuki', 'kenji', 'satoshi', 'jin', 'minho', 'jisoo', 'olga', 'dmitri',
  'vladimir', 'sergei', 'natasha', 'svetlana', 'ivan', 'igor', 'boris', 'jonas', 'mads', 'rasmus', 'liam', 'noah', 'mia',
  'zoe', 'chloe', 'jake', 'josh', 'mike', 'dave', 'steve', 'chris', 'alex', 'ben', 'tom', 'tim', 'nick', 'dan', 'matt',
  'sam', 'joe', 'kate', 'beth', 'liz', 'meg', 'russ',
]
// In a dictionary somewhere, but when people write them they mean a person. Always hidden.
const CERTAIN = `alan alison allan ally althea amelia amir amy ana angelica angelina angelique anita ann anna antonio ariel arjun arna aurelia austin's
bailey barney benedict benjamin benny bert beryl betty billy blanca bob bobby brad brandy brent bret brett caroline carol carl carlos carla carter's cassie catalina
celeste celestine chandler charlie chelsea's chester clark claudia clint colin colleen connor cora corinne curtis cyrus danny darby debbie dexter diana dirk dolores donna
douglas drake duncan dustin dwight dudley eddy eddie edgar elaine elena elle emir emma emmet eric erika esther ethan ethel eugene eva evelyn fletcher frances francisco franklin
fred freddie gabriel garrison gary gemma geoffrey gerald gilbert gladys glenn gloria graham greg griffin gwen hank hanna hannah harry hector helen helena henry holly homer howard
irene iris jacob james jamie jane janet jared jasmine jasper jean jeff jenna jenny jeremy jerome jerry jessica jimmy joey johannes john johnny josie joyce julia julian julie juliet
kai karl kathleen katie keith kelly kelvin kenneth kenny kent kerry kevin kirk konstantin kyle larry lars laura lauren laurie lena leo leon leonard leonardo leslie lewis liana lionel
lisa lori louis louise lucas lucy luke lydia lyle madeline malcolm mandy marc marcel marcella marcello marco marcos marcus margaret margarita maria marian marie marilyn mario marissa
martha martin martina marvin mary mathilda mats matthew maureen maurice maximus maxwell melissa melvin merle mervin michael michelle mildred miranda mitchell molly mona monica morgan
morris murphy myron nadia nancy naomi natalie nathan neil nelson nicholas nicole noel nora norma norman olive's oliver olivia omer oscar oswald otto owen pablo pamela paolo parker patricia
patrick patty paul paula paulina pedro peggy percy perry pete peter peyton phoebe philip phillip phyllis pierce pierre piper rachel rafael ralph ramon randy raphael ray's raymond rebecca
regina reginald rhoda ricardo richard rick rickey ricky rita robert roberta roberto rocky roderick rodney roger rogers roland ronald rory rosa rosemary ross roxy rudolph rufus russell ruth
ryan sabina sabine sabrina sally samantha sammy samson samuel sandra sara sarah scott sebastian selena selma serena sergio seth shannon sharon shawn sheila sherry shirley sidney simon
sofia sonia sonny sophia sophie spencer stacy stanley stella stephen steven stewart stuart susan sylvester sylvia tamara tammy tania tanner tanya tara ted teddy teresa theodore theresa
thomas tiffany timothy toby todd tommy tony tracy travis trevor tyler tyrone ursula valentine's valerie vanessa vera vernon veronica victor victoria vincent viola's violet's vivian wallace
walter wanda warren wayne webster wendy wesley whitney wilbur william willie willy winston woodrow xenia yvonne zachary
anil hakim hamza hasan jamal kamal karim khalid malik mustafa osama rashid salman tariq rohan rahul ravi raj sanjay vijay vikram deepak suresh ramesh anjali pooja neha
nguyen patel singh khan kumar chen zhang huang zhou kowalski novak petrov ivanov gonzalez rodriguez hernandez fernandez lopez martinez garcia ramirez sanchez silva santos oliveira
hansen jensen nielsen pedersen andersen christensen larsen sorensen sørensen rasmussen petersen johansen olsen eriksen madsen kristensen poulsen andersson johansson karlsson nilsson
kwame kofi kwesi chidi emeka ngozi chioma tunde segun okonkwo xiaoming xiaowei jiawei yuki haruto hiroshi kenji minjun jihoon jisoo priyanka farhad dmitri dmitry sergei
aoife siobhan niamh ciaran saoirse oisin caoimhe roisin sinead eoin padraig mike's jordan's tyrone deshawn jamal latoya shaniqua keisha darnell lamar
katja kirsten kasper jesper jeppe mikkel morten soren søren thor's torben ulrik frederik frederikke freja signe sigrid astrid ingrid maja mathias mathilde emil magnus malthe villads
camilla cecilie caroline anne-marie birgitte bente dorthe gitte hanne helle inge jette karin kirstine lene lise lone's lotte marianne merete pernille pia rikke susanne tine trine ulla vibeke
bjørn bjorn flemming finn gorm henrik jorgen jørgen kaj kjeld kurt leif niels ole palle poul preben svend steen tage troels viggo`
  .split(/\s+/)
  .filter((w) => !w.includes("'") && !w.includes('-'))
// Words that are names somewhere but that people write all the time.
const COMMON = [
  'will', 'may', 'mark', 'hope', 'grace', 'rose', 'art', 'bill', 'frank', 'grant', 'chase', 'chance', 'christian', 'case',
  'major', 'royal', 'king', 'prince', 'rich', 'summer', 'autumn', 'april', 'june', 'august', 'dawn', 'faith', 'joy', 'ivy',
  'lily', 'daisy', 'ruby', 'pearl', 'crystal', 'amber', 'angel', 'precious', 'destiny', 'heaven', 'trinity', 'melody',
  'harmony', 'journey', 'genesis', 'miracle', 'justice', 'noble', 'ace', 'long', 'price', 'young', 'said', 'so', 'an', 'my',
  'in', 'to', 'do', 'per', 'bo', 'dag', 'even', 'sol', 'max', 'pat', 'sue', 'rob', 'nick', 'drew', 'don', 'gene', 'guy',
  'jack', 'jay', 'dean', 'dale', 'cliff', 'glen', 'lane', 'reed', 'page', 'penny', 'robin', 'sandy', 'stone', 'terry',
  'wade', 'ward', 'wayne', 'virginia', 'florida', 'georgia', 'paris', 'london', 'austin', 'dallas', 'houston', 'sydney',
  'israel', 'jordan', 'chad', 'china', 'india', 'america', 'asia', 'africa', 'kenya', 'holland', 'eden', 'else', 'mercy',
  'star', 'sky', 'river', 'ocean', 'forest', 'brook', 'claude', 'zcash', 'solana', 'an', 'the', 'and', 'or', 'of', 'is',
  'it', 'be', 'me', 'he', 'she', 'we', 'you', 'are', 'was', 'can', 'has', 'had', 'her', 'his', 'him', 'any', 'all', 'one',
  'ima', 'mio', 'maxi', 'pepe', 'luna', 'sim', 'nike', 'via', 'fra', 'ise', 'dies', 'ties', 'okey', 'oke', 'okay', 'nada', 'mex', 'sep',
  'sev', 'sem', 'fem', 'foss', 'una', 'nova', 'loan', 'dang', 'dung', 'hung', 'ion', 'era', 'ada', 'neo', 'server', 'dev', 'mac', 'moa',
  'moos', 'tia', 'suma', 'data', 'media', 'mercedes', 'tesla', 'apple', 'google', 'alexa', 'siri', 'cody', 'sage', 'mina', 'mana', 'tron',
  'lira', 'bala', 'kane', 'jett', 'kama', 'rica', 'costa', 'puerto', 'mexico', 'santa', 'madison', 'lincoln', 'washington', 'berlin',
  'milan', 'vienna', 'florence', 'cairo', 'denver', 'phoenix', 'brooklyn', 'chelsea', 'kingston', 'orlando', 'savannah', 'jersey',
  'monday', 'friday', 'sunday', 'saturday', 'bank', 'note', 'code', 'love', 'little', 'light', 'baby', 'lawyer', 'junior',
]

const words = new Set(
  readFileSync('/usr/share/dict/words', 'utf8')
    .split('\n')
    .filter((w) => w && w === w.toLowerCase()),
)
// The dictionary has no plurals or tech words. The framework docs have plenty of both.
const seen = new Map()
const docs = new URL('../node_modules/next/dist/docs/', import.meta.url)
for (const file of readdirSync(docs, { recursive: true })) {
  if (!file.endsWith('.md')) continue
  for (const [w] of readFileSync(new URL(file, docs), 'utf8').matchAll(/(?<![\p{L}@/.-])[a-z]{3,}(?![\p{L}/])/gu)) seen.set(w, (seen.get(w) ?? 0) + 1)
}
for (const [w, n] of seen) if (n > 2) words.add(w)
COMMON.forEach((w) => words.add(w))
wordlists.english.forEach((w) => words.add(w))

// Countries are not people. "Georgia" and "Jordan" stay in the word list, so they are only masked as names.
const countries = new Set()
const regions = new Intl.DisplayNames(['en'], { type: 'region' })
for (let a = 65; a < 91; a++)
  for (let b = 65; b < 91; b++) {
    const code = String.fromCharCode(a, b)
    const name = regions.of(code)
    if (name && name !== code) countries.add(name.toLowerCase())
  }

const strings = (value) => {
  if (!value) return []
  if (Array.isArray(value)) return value.flatMap(strings)
  if (typeof value === 'object') return Object.values(value).flatMap(strings)
  return typeof value === 'string' ? [value] : []
}

const names = new Set([...EXTRA, ...CERTAIN])
for (const key of LOCALES) {
  const person = allLocales[key]?.person
  if (!person) {
    console.warn('no locale', key)
    continue
  }
  for (const raw of [...strings(person.first_name), ...strings(person.firstName)]) {
    const name = raw.trim().toLowerCase()
    if (/^\p{L}{3,}$/u.test(name) && !countries.has(name)) names.add(name)
  }
}

const inflected = (w) => ['s', 'es', 'ed', 'ing'].some((end) => w.length - end.length >= 3 && w.endsWith(end) && words.has(w.slice(0, -end.length)))

// Everyday words that are hardly ever a person are left out completely.
const PEOPLE_TOO = new Set(['will', 'may', 'mark', 'art', 'max', 'jack', 'grant', 'chase', 'case', 'page', 'rob', 'pat', 'josh', 'jose'])
const drop = (w) => ((seen.get(w) ?? 0) >= 8 && !PEOPLE_TOO.has(w) && !EXTRA.includes(w)) || ['server', 'data', 'media', 'dev', 'mac', 'ico'].includes(w)

const NOT_PEOPLE = new Set(['university', 'college', 'school', 'hospital', 'street', 'company', 'team', 'street'])

// ── places, companies, jobs ──

/** Known well enough to be recognised in lower case. */
const BIG_CITIES = `copenhagen københavn kobenhavn aarhus århus odense aalborg ålborg esbjerg randers kolding horsens vejle roskilde herning silkeborg helsingør næstved fredericia viborg køge holstebro taastrup slagelse hillerød
sønderborg svendborg hjørring frederikshavn holbæk stockholm gothenburg göteborg malmö malmo uppsala oslo bergen trondheim stavanger helsinki tampere reykjavik london manchester birmingham liverpool leeds glasgow
edinburgh cardiff belfast bristol sheffield newcastle nottingham leicester brighton dublin cork galway paris marseille lyon toulouse nice bordeaux lille nantes strasbourg berlin munich münchen hamburg frankfurt cologne köln
stuttgart düsseldorf dusseldorf leipzig dresden hannover nuremberg bremen amsterdam rotterdam utrecht eindhoven brussels antwerp ghent zurich zürich geneva basel bern vienna salzburg graz prague brno warsaw krakow
wroclaw gdansk poznan budapest bucharest sofia belgrade zagreb ljubljana bratislava athens thessaloniki istanbul ankara izmir antalya rome milan naples turin florence venice bologna palermo madrid barcelona valencia seville
málaga malaga bilbao ibiza mallorca lisbon porto moscow kyiv kiev odessa minsk vilnius riga tallinn cairo lagos abuja accra nairobi kampala johannesburg pretoria durban casablanca tunis algiers addis dakar dubai
abu\u00a0dhabi doha riyadh jeddah kuwait beirut amman tehran baghdad jerusalem karachi lahore islamabad delhi new\u00a0delhi mumbai bangalore bengaluru hyderabad chennai kolkata pune dhaka colombo kathmandu bangkok phuket
chiang\u00a0mai hanoi saigon ho\u00a0chi\u00a0minh jakarta bali manila cebu singapore kuala\u00a0lumpur hong\u00a0kong taipei shanghai beijing shenzhen guangzhou seoul busan tokyo osaka kyoto sydney melbourne brisbane perth adelaide
auckland wellington toronto vancouver montreal calgary ottawa edmonton new\u00a0york nyc brooklyn manhattan queens bronx los\u00a0angeles san\u00a0francisco san\u00a0diego san\u00a0jose oakland sacramento seattle portland chicago houston
dallas austin san\u00a0antonio denver phoenix las\u00a0vegas miami orlando tampa jacksonville atlanta boston philadelphia pittsburgh baltimore detroit cleveland columbus cincinnati indianapolis milwaukee minneapolis nashville memphis
charlotte raleigh new\u00a0orleans salt\u00a0lake\u00a0city kansas\u00a0city st\u00a0louis honolulu mexico\u00a0city guadalajara cancun havana bogota bogotá medellin medellín cali lima quito caracas santiago buenos\u00a0aires montevideo são\u00a0paulo sao\u00a0paulo
rio\u00a0de\u00a0janeiro brasilia jaipur ahmedabad surat lucknow boise tulsa omaha reno tucson fresno el\u00a0paso fort\u00a0worth baton\u00a0rouge des\u00a0moines little\u00a0rock anchorage spokane tacoma buffalo rochester albany hartford newark jersey\u00a0city richmond norfolk savannah birmingham knoxville louisville lexington madison long\u00a0beach santa\u00a0monica palo\u00a0alto staten\u00a0island hvidovre rødovre gentofte lyngby glostrup valby harlem texas california florida ohio michigan arizona nevada oregon colorado illinois georgia virginia alabama tennessee kentucky louisiana jutland jylland sjælland fyn amager nørrebro vesterbro østerbro frederiksberg`
  .split(/[ \n]+/)
  .map((w) => w.replaceAll('\u00a0', ' '))
const cities = new Set(BIG_CITIES)
for (const key of ['en', 'da', 'de']) {
  for (const name of [...strings(allLocales[key]?.location?.city_name), ...(key === 'en' ? strings(allLocales.en.location.state) : [])]) {
    const city = name.toLowerCase()
    if (!words.has(city) && /^\p{L}[\p{L} .'-]{2,}$/u.test(city)) cities.add(city)
  }
}
const COMPANIES = `google amazon meta facebook apple microsoft netflix tesla spacex nvidia intel amd ibm oracle salesforce adobe uber lyft airbnb spotify twitter tiktok bytedance snapchat linkedin paypal stripe shopify openai anthropic
deloitte pwc kpmg ey accenture mckinsey bcg bain capgemini infosys tcs wipro cognizant goldman goldman\u00a0sachs jpmorgan jp\u00a0morgan morgan\u00a0stanley citi citibank barclays hsbc ubs deutsche\u00a0bank wells\u00a0fargo bank\u00a0of\u00a0america blackrock
coinbase binance kraken bybit okx mcdonalds mcdonald's burger\u00a0king kfc subway starbucks dominos chipotle walmart target costco kroger aldi lidl tesco sainsburys asda ikea h&m zara nike adidas fedex ups dhl usps boeing airbus
lockheed ford toyota bmw volkswagen siemens bosch philips sony samsung nokia ericsson novo novo\u00a0nordisk maersk mærsk lego carlsberg vestas danske\u00a0bank nordea jyske\u00a0bank netto føtex bilka rema rema\u00a01000 coop irma fakta meny
matas elgiganten power tdc yousee telenor postnord dsb sas ørsted grundfos danfoss arla rockwool novozymes lundbeck coloplast pfizer moderna astrazeneca johnson\u00a0&\u00a0johnson nhs cvs walgreens unitedhealth disney warner nestle unilever pepsi
coca-cola exxon shell bp chevron verizon at&t t-mobile comcast vodafone ryanair lufthansa delta wolt doordash deliveroo just\u00a0eat`
  .split(/[ \n]+/)
  .map((w) => w.replaceAll('\u00a0', ' '))
/** Not hidden, only asked about. A job says little alone and a lot together with a town. */
const JOBS = `nurse doctor surgeon dentist pharmacist paramedic therapist psychologist teacher professor lecturer principal student lawyer attorney judge paralegal cop policeman policewoman detective soldier marine firefighter pilot
stewardess chef cook waiter waitress bartender barista baker butcher cashier driver trucker mechanic plumber electrician carpenter welder painter builder contractor farmer fisherman engineer developer programmer designer architect
accountant auditor banker trader broker analyst consultant manager director ceo cto cfo founder recruiter realtor journalist reporter editor photographer musician dj actor actress model stripper escort priest pastor imam rabbi
politician mayor senator diplomat scientist researcher veterinarian vet librarian janitor cleaner nanny babysitter hairdresser barber sygeplejerske læge lærer pædagog studerende advokat politibetjent tømrer murer elektriker
kok tjener chauffør ingeniør udvikler revisor selvstændig direktør landmand præst journalist skuespiller`
  .split(/\s+/)
/** Words with a capital letter that say nothing about you. */
const KNOWN = new Set(
  `english spanish french german italian portuguese danish swedish norwegian finnish dutch polish russian chinese japanese korean arabic hindi turkish greek hebrew latin european american british african asian indian mexican
bitcoin ethereum solana zcash zlaude claude chatgpt gpt gemini anthropic openai python javascript typescript java rust golang swift kotlin ruby php react nextjs vue angular svelte node docker kubernetes linux windows macos ubuntu android
iphone ipad macbook excel word powerpoint photoshop figma canva notion slack discord telegram whatsapp instagram facebook twitter youtube tiktok reddit google gmail github netflix spotify amazon ebay paypal visa mastercard amex venmo
revolut mobilepay phantom solflare metamask binance coinbase raydium pump airbnb uber wifi bluetooth christmas easter halloween thanksgiving ramadan eid diwali valentine god jesus allah bible quran internet covid corona adhd autism
europe africa asia america antarctica earth mars venus jupiter sun moon atlantic pacific monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december
mandag tirsdag onsdag torsdag fredag lørdag søndag januar februar marts maj juni juli oktober december dansk engelsk tysk jul påske mom dad mum mama papa grandma grandpa sir madam ok okay hi hello hey dear thanks please yes no lol omg
i'm i'll i've i'd it's that's don't can't won't didn't what's let's he's she's they're we're you're`.split(/\s+/),
)
for (const country of countries) for (const part of country.split(/[^\p{L}]+/u)) if (part.length > 2) KNOWN.add(part)

const sure = []
const maybe = []
for (const name of [...names].sort()) {
  if (CERTAIN.includes(name)) {
    sure.push(name)
    continue
  }
  if (NOT_PEOPLE.has(name) || drop(name)) continue
  if (EXTRA.includes(name) && !COMMON.includes(name)) sure.push(name)
  else (words.has(name) || inflected(name) ? maybe : sure).push(name)
}

// Only looked at right after a first name, "sarah jones", and never on their own.
const LAST = `smith jones williams brown davis miller wilson moore taylor anderson thomas jackson harris thompson robinson lewis walker hall allen wright scott green adams baker nelson mitchell roberts turner phillips campbell
evans edwards collins stewart morris murphy cook rogers morgan cooper peterson bailey reed howard ward cox richardson watson brooks bennett gray hughes myers foster sanders ross russell sullivan bell coleman butler henderson barnes
fisher simmons patterson jordan reynolds hamilton graham wallace woods cole west owens gibson mcdonald cruz marshall gomez murray freeman wells webb simpson stevens tucker porter hunter hicks crawford boyd mason kennedy dixon burns
lee kim park choi li liu wang yang wu zhao lin tran pham huynh vu ali ahmed hussain hassan begum das sharma gupta mehta shah reddy rao iyer berg lund holm dahl lindberg bergstrom strand møller moller mortensen knudsen`.split(/\s+/)
const lastNames = new Set(LAST)
for (const key of ['en', 'da', 'es', 'de']) {
  for (const name of strings(allLocales[key].person.last_name)) {
    const last = name.toLowerCase()
    if (/^\p{L}{4,}$/u.test(last) && !words.has(last) && !drop(last)) lastNames.add(last)
  }
}

writeFileSync(
  new URL('../lib/names.json', import.meta.url),
  JSON.stringify({
    sure: sure.join(' '),
    maybe: maybe.join(' '),
    seed: wordlists.english.join(' '),
    big: BIG_CITIES.join('|'),
    city: [...cities].filter((c) => !BIG_CITIES.includes(c)).join('|'),
    company: COMPANIES.join('|'),
    job: JOBS.join(' '),
    known: [...KNOWN].join(' '),
    last: [...lastNames].join(' '),
  }),
)
console.log({ sure: sure.length, maybe: maybe.length, cities: cities.size, companies: COMPANIES.length })
