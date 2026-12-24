/** The API: the mascot eats the names before Claude gets the text. node marketing/eats.mjs, then screenshot marketing/out/eats.html at 1600x900. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e'
const line = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`
const tag = (x, y, turn, width, text) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="0" y="-36" width="${width}" height="72" rx="5" fill="${gold}" stroke="${ink}" stroke-width="8"/><text x="22" y="14" font-family="Schibsted Grotesk" font-weight="700" font-size="42" letter-spacing="-1.6" fill="${ink}">${text}</text></g>`
const scene = `<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">
<g ${line} stroke-width="14"><path d="M1236 480 C1234 520 1230 536 1226 566 L1192 568"/><path d="M1356 480 C1360 520 1364 536 1368 566 L1402 568"/><path d="M1474 350 C1530 372 1548 430 1512 474"/></g>
<path d="${body(1312, 292, 222)}" fill="${clay}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<path d="M1136 338 C1170 306 1384 296 1428 322 C1440 420 1372 474 1288 474 C1200 474 1140 420 1136 338 Z" fill="${ink}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<path d="M1212 446 C1236 404 1330 398 1366 436 C1340 462 1314 468 1288 468 C1258 468 1232 460 1212 446 Z" fill="#ff9d8a"/>
${tag(990, 432, -9, 278, 'sarah jones')}
<path d="M1168 320 L1172 366 L1218 362 L1218 314 Z M1218 314 L1218 364 L1268 360 L1268 310 Z M1268 310 L1268 358 L1316 354 L1316 307 Z" fill="#fff" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>
<rect x="1128" y="172" width="336" height="92" rx="5" fill="${ink}" transform="rotate(-4 1296 218)"/>
${tag(726, 484, 8, 168, '$4,200')}
<g ${line} stroke-width="8"><path d="M962 420 L928 426"/><path d="M968 456 L940 464"/><path d="M700 472 L668 466"/><path d="M694 506 L668 503"/></g></svg>`
const label = (text) => `<i>${text}</i>`
writeFileSync(new URL('./out/eats.html', import.meta.url), page(`
body{background:#fdab55}
.new{position:absolute;left:80px;top:62px;background:${ink};color:${gold};font-size:38px;font-weight:700;letter-spacing:-.025em;padding:8px 20px 12px}
h1{position:absolute;left:76px;top:142px;font-size:110px;line-height:1}
.card{position:absolute;top:566px;width:700px;height:196px;background:#fff;border:8px solid ${ink};padding:18px 0 0 30px;font-size:46px;font-weight:700;letter-spacing:-.035em;line-height:1.3;white-space:nowrap}
.card p{font-size:28px;letter-spacing:-.02em;color:#6b6459;margin-bottom:2px}
.card b{background:${gold};padding:0 .12em .06em}.card i{font-style:normal;background:${ink};color:${gold};padding:0 .14em .06em}
.code{position:absolute;left:80px;right:80px;top:786px;height:78px;background:${ink};color:#fff6e6;font:500 35px/76px 'JetBrains Mono',Menlo,monospace;padding-left:34px;white-space:pre}.code b{color:${gold};font-weight:700}`,
`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=block"><div class="new">new update</div><h1>our api eats<br>your users' names</h1>
<div class="card" style="left:80px"><p>your app sends</p>text <b>sarah jones</b>. she still<br>owes me <b>$4,200</b></div>
<div class="card" style="left:820px"><p>claude gets</p>text ${label('[NAME_1]')}. she still<br>owes me ${label('[AMOUNT_1]')}</div>
<div class="code">baseURL: <b>'https://zlaude.fun/api'</b> // the only line you change</div>${scene}`))
