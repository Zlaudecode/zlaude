/** Roadmap: node marketing/road.mjs, then screenshot marketing/out/road.html at 1600x900. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e', cream = '#fff6e6'
const line = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`
const stop = (x, label, done, w = 156) => `<g transform="translate(${x} 0)">
<rect x="-7" y="560" width="14" height="150" fill="${ink}"/>
<rect x="${-w / 2}" y="500" width="${w}" height="70" rx="4" fill="${done ? ink : cream}" stroke="${ink}" stroke-width="8"/>
<text x="0" y="546" text-anchor="middle" font-family="Schibsted Grotesk" font-weight="700" font-size="32" letter-spacing="-1" fill="${done ? gold : ink}">${label}</text>
${done ? `<path d="M-16 470 l12 14 26 -30" ${line} stroke-width="10"/>` : ''}</g>`
const scene = `<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">
<path d="M-20 760 C280 700 520 790 820 740 C1100 694 1340 760 1620 710 L1620 920 L-20 920 Z" fill="${cream}" stroke="${ink}" stroke-width="10"/>
<path d="M40 820 C360 770 620 850 900 800 C1140 758 1360 810 1560 770" fill="none" stroke="${ink}" stroke-width="8" stroke-dasharray="28 22" stroke-linecap="round"/>
${stop(170, 'chat', true)}${stop(400, 'api', true)}${stop(640, 'sdk', false)}${stop(1000, 'open source', false, 230)}
<g ${line} stroke-width="13"><path d="M1288 640 C1286 690 1282 720 1278 756 L1246 759"/><path d="M1396 640 C1400 690 1404 720 1408 754 L1440 756"/></g>
<path d="${body(1344, 520, 150)}" fill="${clay}" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/>
<path d="M1300 572 Q1344 600 1388 566" ${line} stroke-width="10"/>
<rect x="1224" y="456" width="240" height="70" rx="4" fill="${ink}" transform="rotate(-3 1344 491)"/>
<g ${line} stroke-width="13"><path d="M1234 560 C1196 590 1184 630 1196 676"/><path d="M1454 560 C1490 590 1500 630 1486 672"/></g>
<ellipse cx="1198" cy="688" rx="18" ry="15" fill="${cream}" stroke="${ink}" stroke-width="9"/>
<ellipse cx="1484" cy="684" rx="18" ry="15" fill="${cream}" stroke="${ink}" stroke-width="9"/></svg>`
writeFileSync(new URL('./out/road.html', import.meta.url), page(`
h1{position:absolute;left:76px;top:64px;font-size:108px;line-height:1}
.sub{position:absolute;left:80px;top:310px;font-size:40px;font-weight:700;letter-spacing:-.03em}
.note{position:absolute;left:80px;bottom:48px;font-size:32px;font-weight:700;letter-spacing:-.02em}`,
`<h1>ai gets stronger.<br>we ship every day.</h1><p class="sub">a long road. we're not leaving it.</p>${scene}<p class="note">zlaude.fun</p>`))
