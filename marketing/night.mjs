/** Five pictures for a night of tweets: node marketing/night.mjs, then screenshot marketing/out/night-*.html at 1600x900 */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { mascot, page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e', cream = '#fff6e6'
const put = (name, css, html) => writeFileSync(new URL(`./out/night-${name}.html`, import.meta.url), page(css, html))
const at = (x, y, w, extra = '') => `left:${x}px;top:${y}px;width:${w}px;${extra}`
const bar = (w) => `<i style="width:${w}em"></i>`
const barCss = `i{display:inline-block;height:.78em;background:${ink};border-radius:4px;vertical-align:-.06em}`
const BODY = body(200, 190, 150)

// 1. The police line-up. Everyone looks the same, one of them is sweating.
{
  const rows = ["6'6", "6'0", "5'6", "5'0", "4'6"]
  const wall = rows.map((t, i) => `<div class="row" style="top:${366 + i * 90}px"><span>${t}</span></div>`).join('')
  const sizes = [322, 292, 338, 300, 318]
  const guys = sizes.map((w, i) => mascot({ coin: false, style: at(120 + i * 282 + (318 - w) / 2, 838 - w * 0.985, w) })).join('')
  const cards = sizes.map((w, i) => `<div class="card" style="left:${120 + i * 282 + 159 - 41}px">${i + 1}</div>`).join('')
  const sweat = `<svg viewBox="0 0 90 120" style="${at(1206, 548, 76)}"><path d="M30 8C44 32 54 44 54 60a24 24 0 0 1-48 0C6 44 18 30 30 8Z" fill="#fff" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/></svg>`
  put('1-lineup', `body{background:${cream}}h1{position:absolute;left:80px;top:62px;font-size:104px;line-height:1}
.row{position:absolute;left:0;right:0;border-top:4px solid #e3d3b4}.row span{position:absolute;left:26px;top:8px;font-size:30px;font-weight:700;color:#a8966f}
.floor{position:absolute;left:0;right:0;bottom:0;height:72px;background:${ink}}
.card{position:absolute;top:738px;width:82px;height:82px;background:${gold};border:7px solid ${ink};font-size:52px;font-weight:700;line-height:66px;text-align:center}`,
  `<h1>which one of you<br>asked about the rash?</h1>${wall}<div class="floor"></div>${guys}${sweat}${cards}`)
}

// 2. The receipt for a week of questions.
{
  const items = [['text to my ex', 'x3'], ['is this rash normal', 'x2'], ['frog coin, sell or hold', 'x9'], ['is my salary low', 'x1'], ['how to say sorry', 'x4']]
  const zig = Array.from({ length: 29 }, (_, i) => `${(i / 28) * 100}% ${i % 2 ? 100 : 97.6}%`).reverse().join(',')
  put('2-receipt', `body{background:#fdab55}${barCss}h1{position:absolute;left:80px;top:84px;font-size:132px;line-height:.98}
.paper{position:absolute;left:800px;top:-40px;width:690px;height:880px;background:#fff;transform:rotate(3deg);clip-path:polygon(0 0,100% 0,${zig});padding:92px 56px 0;font-size:43px;font-weight:700;letter-spacing:-.03em}
.paper p{display:flex;justify-content:space-between;padding:11px 0}.paper .top{font-size:43px;border-bottom:6px dashed ${ink};padding-bottom:26px;margin-bottom:18px;align-items:center}
.paper .sum{border-top:6px dashed ${ink};margin-top:20px;padding-top:26px;font-size:50px;letter-spacing:-.045em}`,
  `<h1>your week<br>on claude.</h1><div class="paper"><p class="top"><span>customer</span>${bar(6.2)}</p>${items.map(([a, b]) => `<p><span>${a}</span><span>${b}</span></p>`).join('')}<p class="sum"><span>total</span><span>nobody's business</span></p></div>${mascot({ style: at(150, 402, 480) })}`)
}

// 3. The eye test Claude cannot pass.
{
  const lines = [['MY EX', 128], [`${bar(3)} OWES`, 92], [`ME ${bar(2.6)} AND I`, 70], ['STILL MISS HER A LOT', 50], [`HER NEW GUY IS ${bar(2.6)}`, 38]]
  const stick = `<svg viewBox="0 0 400 200" style="${at(706, 494, 330)}"><path d="M12 24L372 168" stroke="${ink}" stroke-width="15" stroke-linecap="round"/><circle cx="14" cy="24" r="14" fill="${clay}" stroke="${ink}" stroke-width="7"/></svg>`
  put('3-eyetest', `body{background:${gold}}${barCss}h1{position:absolute;left:868px;top:78px;font-size:96px;line-height:1}
.chart{position:absolute;left:80px;top:64px;width:680px;height:772px;background:#fff;border:8px solid ${ink};display:flex;flex-direction:column;justify-content:space-evenly;align-items:center;font-weight:700;white-space:nowrap;padding:18px 0}
.chart p{line-height:1;letter-spacing:.02em}`,
  `<h1>claude failed<br>the eye test.</h1><div class="chart">${lines.map(([t, s]) => `<p style="font-size:${s}px">${t}</p>`).join('')}</div>${mascot({ coin: false, arm: 'M72 232 C46 238 16 232 4 210', style: at(960, 330, 560) })}${stick}`)
}

// 4. The wanted poster nobody can use.
{
  put('4-wanted', `body{background:${gold}}${barCss}h1{position:absolute;left:80px;top:300px;font-size:142px;line-height:.98}
.poster{position:absolute;left:850px;top:34px;width:610px;height:836px;background:${cream};border:8px solid ${ink};transform:rotate(4deg);text-align:center;font-weight:700;padding-top:20px}
.poster b{display:block;font-size:122px;letter-spacing:-.03em;line-height:1;padding-top:22px}.poster .photo{position:absolute;left:92px;top:178px;width:410px;height:350px;background:#fff;border:7px solid ${ink};overflow:hidden}
.poster p{position:absolute;left:0;right:0;font-size:42px;line-height:1.12;letter-spacing:-.03em}
.nail{position:absolute;left:1172px;top:36px;width:26px;height:26px;border-radius:50%;background:${ink}}`,
  `<h1>good luck<br>finding me.</h1><div class="poster"><b>WANTED</b><div class="photo">${mascot({ coin: false, legs: false, view: '40 28 320 320', style: at(42, 20, 312) })}</div><p style="top:546px">asked claude how to explain<br>a frog coin to his wife</p><p style="top:668px;font-size:50px">name ${bar(5.6)}</p><p style="top:746px">last seen: no idea</p></div><div class="nail"></div>`)
}

// 5. Awake in bed with a question.
{
  const bed = `<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">
<circle cx="1420" cy="150" r="70" fill="${gold}"/><circle cx="1390" cy="132" r="62" fill="${ink}"/>
<g fill="${cream}"><circle cx="1240" cy="96" r="5"/><circle cx="1534" cy="300" r="5"/><circle cx="1110" cy="190" r="4"/><circle cx="1300" cy="250" r="4"/><circle cx="960" cy="90" r="4"/></g>
<path d="M812 470 Q800 392 890 396 Q1130 420 1372 396 Q1462 392 1450 470 Q1436 600 1462 720 L800 720 Q826 600 812 470Z" fill="${cream}"/>
<g transform="translate(866 338) scale(1.32)"><path d="${BODY}" fill="${clay}" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/>
<ellipse cx="158" cy="172" rx="31" ry="37" fill="#fff" stroke="${ink}" stroke-width="7"/><ellipse cx="242" cy="172" rx="31" ry="37" fill="#fff" stroke="${ink}" stroke-width="7"/><circle cx="154" cy="190" r="12" fill="${ink}"/><circle cx="238" cy="190" r="12" fill="${ink}"/>
<path d="M130 218 Q156 230 184 219M216 219 Q244 230 270 218" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/></g>
<path d="M-20 716 Q240 650 520 694 T1000 686 T1620 700 L1620 930 L-20 930Z" fill="${gold}" stroke="${ink}" stroke-width="10"/>
<path d="M210 760 Q330 730 470 770M620 800 Q780 750 930 800M1300 770 Q1420 740 1540 780" fill="none" stroke="#dc9f12" stroke-width="9" stroke-linecap="round"/>
<g transform="rotate(-7 1090 700)"><rect x="1010" y="640" width="150" height="206" rx="22" fill="${ink}" stroke="${cream}" stroke-width="8"/><circle cx="1044" cy="674" r="12" fill="${cream}"/></g>
<g fill="${clay}" stroke="${ink}" stroke-width="9"><ellipse cx="1008" cy="762" rx="30" ry="24"/><ellipse cx="1172" cy="742" rx="30" ry="24"/></g></svg>`
  put('5-3am', `body{background:${ink}}h1{position:absolute;left:80px;top:96px;font-size:118px;line-height:1;color:${gold}}`, `${bed}<h1>it's 3am.<br>just ask it.</h1>`)
}
