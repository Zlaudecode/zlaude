/** Zcash next to Zlaude, for the how it works tweet: node marketing/zcash.mjs, then screenshot marketing/out/zcash.html at 1600x900 */
import { writeFileSync } from 'node:fs'
import { mascot, page } from './render.mjs'

const ink = '#0b0b0a'
const bar = (w) => `<i style="width:${w}em"></i>`
const coin = `<svg viewBox="0 0 400 400" style="left:210px;top:474px;width:400px" xmlns="http://www.w3.org/2000/svg">
<g fill="none" stroke="${ink}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M160 300 C158 345 156 365 152 390 L128 392"/><path d="M240 300 C242 345 244 365 248 390 L272 392"/><path d="M66 226 C38 244 28 268 34 294"/><path d="M334 226 C362 244 372 268 366 294"/></g>
<circle cx="200" cy="180" r="138" fill="#ffc42e" stroke="${ink}" stroke-width="10"/><circle cx="200" cy="180" r="112" fill="none" stroke="${ink}" stroke-width="5" stroke-dasharray="3 15" stroke-linecap="round"/>
<path d="M178 246 Q200 264 224 244" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><rect x="92" y="138" width="216" height="76" rx="4" fill="${ink}" transform="rotate(-3 200 176)"/></svg>`
writeFileSync(new URL('./out/zcash.html', import.meta.url), page(`
i{display:inline-block;height:.78em;background:${ink};border-radius:5px;vertical-align:-.06em}
.half{position:absolute;top:0;bottom:0;width:800px}.a{left:0;background:#fff6e6;border-right:10px solid ${ink}}.b{left:800px;background:#ffc42e}
h1{position:absolute;left:70px;top:72px;font-size:96px;line-height:1}
.say{position:absolute;left:70px;right:70px;top:318px;height:132px;background:#fff;border:8px solid ${ink};display:flex;align-items:center;justify-content:center;font-size:51px;font-weight:700;letter-spacing:-.035em;white-space:pre}`,
`<div class="half a"><h1>zcash hides<br>who paid.</h1><div class="say">${bar(2.8)} paid ${bar(2.8)}<b style="width:.3em"></b>${bar(1.7)}</div>${coin}</div>
<div class="half b"><h1>zlaude hides<br>who asked.</h1><div class="say">does ${bar(2.6)} owe me ${bar(1.8)} ?</div>${mascot({ coin: false, arm: 'M72 232 C44 250 34 275 40 300 M328 232 C356 250 366 275 360 300', style: 'left:210px;top:474px;width:400px' })}</div>`))
