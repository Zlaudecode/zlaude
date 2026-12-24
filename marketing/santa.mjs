/** Christmas: node marketing/santa.mjs, then screenshot marketing/out/santa.html at 1600x900. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e', snow = '#fff6e6', red = '#c8202f'
const line = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`
// Fixed places, so the picture is the same every time. None on the headline.
const flakes = [[1010,70,9],[1110,170,6],[1060,300,8],[1130,420,6],[1500,90,9],[1560,250,6],[1545,470,8],[960,210,5],[1400,50,6],[40,350,7],[36,560,9],[44,700,5],[1230,40,7],[1010,440,5],[1560,620,7],[40,60,6],[560,350,6],[880,352,8],[300,346,5]]
const scene = `<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">
${flakes.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${snow}"/>`).join('')}
<path d="M-20 842 C240 796 520 850 800 824 C1060 800 1330 780 1620 826 L1620 920 L-20 920 Z" fill="${snow}" stroke="${ink}" stroke-width="10"/>
<g ${line} stroke-width="14"><path d="M1250 660 C1248 720 1244 770 1240 814 L1204 817"/><path d="M1376 660 C1380 720 1384 770 1388 812 L1424 814"/><path d="M1494 520 C1546 548 1558 610 1520 652"/></g>
<path d="${body(1314, 500, 214)}" fill="${clay}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<path d="M1262 590 Q1318 628 1374 582" ${line} stroke-width="11"/>
<rect x="1146" y="424" width="332" height="96" rx="5" fill="${ink}" transform="rotate(-3 1312 472)"/>
<path d="M1168 356 C1190 230 1270 152 1376 158 C1462 164 1512 214 1530 282 C1490 254 1456 250 1430 262 C1446 290 1452 316 1454 338 Z" fill="${red}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<path d="M1430 262 C1414 236 1392 222 1366 216" ${line} stroke-width="10"/>
<circle cx="1534" cy="306" r="36" fill="#fff" stroke="${ink}" stroke-width="11"/>
<rect x="1140" y="330" width="342" height="70" rx="35" fill="#fff" stroke="${ink}" stroke-width="12" transform="rotate(-4 1311 365)"/>
<path d="M1128 540 C1074 560 1030 560 984 536" ${line} stroke-width="14"/></svg>`
const bar = (width) => `<i style="width:${width}em"></i>`
writeFileSync(new URL('./out/santa.html', import.meta.url), page(`
body{background:#1c6b48}
h1{position:absolute;left:76px;top:66px;font-size:128px;line-height:1;color:${snow}}h1 b{color:${gold};font-weight:700}
.letter{position:absolute;left:84px;top:392px;width:920px;height:404px;background:#fff;border:8px solid ${ink};padding:24px 0 0 40px;font-size:54px;font-weight:700;letter-spacing:-.038em;line-height:1.3;white-space:nowrap;transform:rotate(-1.5deg)}
.letter i{display:inline-block;height:.84em;background:${ink};border-radius:4px;vertical-align:-.1em}`,
`<h1>santa knows.<br><b>claude doesn't.</b></h1>${scene.replace('<svg', '<svg id="back"')}<div class="letter">dear claude,<br>my family thinks i got promoted.<br>i lost ${bar(3.1)} on a frog coin.<br>what do i say at dinner?<br>love, ${bar(2.6)}</div>
<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px"><path d="M1040 556 C1016 552 996 544 976 530" ${line} stroke-width="14"/></svg>`))
