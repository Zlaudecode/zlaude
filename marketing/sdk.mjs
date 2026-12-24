/** The SDK: hiding moves onto the developer's own machine. node marketing/sdk.mjs, then screenshot marketing/out/sdk.html at 1600x900. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e', cream = '#fff6e6'
const line = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`
const mono = (x, y, text, bold = false) => `<text x="${x}" y="${y}" font-family="JetBrains Mono" font-weight="${bold ? 700 : 500}" font-size="31" fill="${ink}">${text}</text>`
const scene = `<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">
<rect x="600" y="470" width="600" height="300" rx="16" fill="#fff" stroke="${ink}" stroke-width="12"/>
<path d="M600 486 a16 16 0 0 1 16 -16 h568 a16 16 0 0 1 16 16 v40 h-600 z" fill="${gold}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<circle cx="636" cy="498" r="9" fill="${ink}"/><circle cx="666" cy="498" r="9" fill="${ink}"/><circle cx="696" cy="498" r="9" fill="${ink}"/>
<text x="636" y="600" font-family="Schibsted Grotesk" font-weight="700" font-size="26" fill="#6b6459">your app has</text>
<text x="636" y="652" font-family="Schibsted Grotesk" font-weight="700" font-size="40" letter-spacing="-1.4" fill="${ink}">sarah owes <tspan fill="#c47a00">$4,200</tspan></text>
<text x="636" y="700" font-family="Schibsted Grotesk" font-weight="700" font-size="26" fill="#6b6459">what leaves your machine</text>
<rect x="636" y="716" width="168" height="36" rx="3" fill="${ink}"/><rect x="820" y="716" width="132" height="36" rx="3" fill="${ink}"/>
<path d="M548 782 H1252 L1300 846 H500 Z" fill="${cream}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<rect x="852" y="800" width="96" height="18" rx="9" fill="${ink}"/>
<g ${line} stroke-width="14"><path d="M1366 600 C1364 670 1360 720 1356 776 L1322 779"/><path d="M1478 600 C1482 670 1486 720 1490 774 L1524 776"/></g>
<path d="${body(1424, 470, 176)}" fill="${clay}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<path d="M1378 530 Q1424 562 1470 522" ${line} stroke-width="11"/>
<rect x="1284" y="404" width="280" height="82" rx="5" fill="${ink}" transform="rotate(-3 1424 445)"/>
<g ${line} stroke-width="14"><path d="M1290 520 C1248 556 1234 610 1248 668"/><path d="M1556 520 C1576 556 1572 600 1548 628"/></g>
<ellipse cx="1252" cy="682" rx="22" ry="18" fill="${cream}" stroke="${ink}" stroke-width="10"/>
<ellipse cx="1544" cy="640" rx="20" ry="17" fill="${cream}" stroke="${ink}" stroke-width="10"/></svg>`
writeFileSync(new URL('./out/sdk.html', import.meta.url), page(`
.new{position:absolute;left:80px;top:70px;background:${ink};color:${gold};font-size:38px;font-weight:700;letter-spacing:-.025em;padding:8px 20px 12px}
h1{position:absolute;left:76px;top:168px;font-size:108px;line-height:1}
.sub{position:absolute;left:80px;top:410px;width:480px;font-size:38px;font-weight:700;letter-spacing:-.035em;line-height:1.2}
.chip{position:absolute;left:80px;top:590px;display:flex;flex-direction:column;gap:16px;align-items:flex-start}.chip b{border:6px solid ${ink};background:#fff;font-size:32px;font-weight:700;letter-spacing:-.025em;padding:8px 20px 12px}.chip b.k{background:${ink};color:${gold}}
.soon{position:absolute;left:80px;top:800px;font-size:34px;font-weight:700;letter-spacing:-.03em}`,
`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=block"><div class="new">building now</div><h1>hide it on<br>your machine</h1>
<p class="sub">the sdk. your users' words get hidden before they ever leave your app.</p>
<div class="chip"><b class="k">sdk</b><b>open source · in a few hours</b></div>
<p class="soon">zlaude.fun</p>${scene}`))
