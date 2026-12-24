/** GM and happy christmas: node marketing/gm.mjs, then screenshot marketing/out/gm.html at 1600x900. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e', cream = '#fff6e6', red = '#c8202f'
const line = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`
const flakes = [[80,70,7],[160,180,5],[60,320,8],[200,520,6],[1480,80,6],[1540,240,8],[1500,420,5],[40,640,6],[1560,640,7],[900,60,5],[700,40,6]]
const scene = `<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">
${flakes.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cream}"/>`).join('')}
<circle cx="1418" cy="132" r="70" fill="${cream}" stroke="${ink}" stroke-width="11"/>
<g ${line} stroke-width="11"><path d="M1418 36 V18"/><path d="M1418 246 V228"/><path d="M1322 132 H1304"/><path d="M1514 132 H1532"/><path d="M1350 64 L1338 52"/><path d="M1486 64 L1498 52"/><path d="M1350 200 L1338 212"/><path d="M1486 200 L1498 212"/></g>
<path d="M-20 748 C280 700 560 780 860 734 C1140 692 1360 750 1620 714 L1620 920 L-20 920 Z" fill="${cream}" stroke="${ink}" stroke-width="10"/>
<g transform="translate(168 500) scale(0.78)">
<path d="M0 250 L70 140 L40 140 L110 40 L80 40 L140 -50 L200 40 L170 40 L240 140 L210 140 L280 250 Z" fill="#1f7a45" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/>
<rect x="118" y="250" width="44" height="46" fill="#8a5a32" stroke="${ink}" stroke-width="10"/>
<circle cx="140" cy="-62" r="16" fill="${gold}" stroke="${ink}" stroke-width="8"/>
<circle cx="96" cy="70" r="9" fill="${red}" stroke="${ink}" stroke-width="5"/>
<circle cx="168" cy="120" r="9" fill="${gold}" stroke="${ink}" stroke-width="5"/>
<circle cx="120" cy="180" r="9" fill="${red}" stroke="${ink}" stroke-width="5"/>
</g>
<g ${line} stroke-width="14"><path d="M1048 620 C1046 680 1042 716 1038 760 L1004 763"/><path d="M1168 620 C1172 680 1176 716 1180 758 L1214 760"/></g>
<path d="${body(1110, 500, 168)}" fill="${clay}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<path d="M1062 548 Q1110 578 1158 540" ${line} stroke-width="11"/>
<rect x="978" y="430" width="262" height="76" rx="4" fill="${ink}" transform="rotate(-4 1109 468)"/>
<g ${line} stroke-width="14"><path d="M990 540 C948 572 936 620 952 668"/><path d="M1230 548 C1262 590 1268 640 1248 688"/></g>
<ellipse cx="954" cy="680" rx="20" ry="16" fill="${cream}" stroke="${ink}" stroke-width="10"/>
<ellipse cx="1246" cy="700" rx="20" ry="16" fill="${cream}" stroke="${ink}" stroke-width="10"/>
<g transform="translate(1328 700)">
<rect x="0" y="0" width="112" height="86" rx="16" fill="#fff" stroke="${ink}" stroke-width="11"/>
<path d="M112 20 C158 20 158 66 112 66" ${line} stroke-width="11"/>
<path d="M26 -26 C20 -48 42 -54 36 -76" ${line} stroke-width="8"/>
<path d="M58 -26 C52 -48 74 -54 68 -76" ${line} stroke-width="8"/>
</g></svg>`
writeFileSync(new URL('./out/gm.html', import.meta.url), page(`
body{background:#f3c56b}
h1{position:absolute;left:76px;top:70px;font-size:92px;line-height:1}
.sub{position:absolute;left:80px;top:330px;width:620px;font-size:40px;font-weight:700;letter-spacing:-.035em;line-height:1.2}`,
`<h1>gm. happy christmas.<br>your name stayed home.</h1><p class="sub">whatever you asked last night, it still doesn't know who asked.</p>${scene}`))
