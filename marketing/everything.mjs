/** The highlighter, the question and the API in one picture. node marketing/everything.mjs, then screenshot marketing/out/everything.html at 1600x900. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e'
const line = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`
const scene = `<svg viewBox="0 0 1600 900" style="left:0;top:-52px;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">
<path d="M352 712 L886 702 L874 728 L892 752 L862 806 L342 814 L356 788 L340 760 Z" fill="${ink}" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
<g ${line} stroke-width="14"><path d="M1290 440 C1288 490 1284 510 1280 545 L1246 548"/><path d="M1408 440 C1412 490 1416 510 1420 545 L1454 548"/></g>
<g transform="translate(1350 318) rotate(-7)">
<path d="${body(0, 0, 200)}" fill="${clay}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<ellipse cx="-52" cy="-4" rx="37" ry="42" fill="#fff" stroke="${ink}" stroke-width="10"/><ellipse cx="54" cy="-4" rx="37" ry="42" fill="#fff" stroke="${ink}" stroke-width="10"/>
<circle cx="-67" cy="14" r="17" fill="${ink}"/><circle cx="39" cy="14" r="17" fill="${ink}"/>
<path d="M-38 78 Q4 100 46 70" ${line} stroke-width="10"/><path d="M8 91 Q14 128 38 116 Q52 106 36 78" fill="#ff9d8a" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/>
<rect x="-152" y="-132" width="300" height="78" rx="5" fill="${ink}" transform="rotate(-5)"/></g>
<g transform="translate(868 766) rotate(-56)">
<path d="M0 -26 L70 -34 L70 34 L20 34 Z" fill="${ink}" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/>
<path d="M70 -42 L140 -64 L140 64 L70 42 Z" fill="#fff" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<rect x="140" y="-68" width="600" height="136" rx="14" fill="${gold}" stroke="${ink}" stroke-width="12"/>
<rect x="740" y="-52" width="46" height="104" rx="10" fill="${ink}"/>
<path d="M172 -40 H708" stroke="#fff" stroke-width="16" stroke-linecap="round"/>
<g transform="translate(186 38)"><text font-family="Schibsted Grotesk" font-weight="700" font-size="84" letter-spacing="-4" fill="${ink}">Z</text><rect x="52" y="-61" width="172" height="62" rx="4" fill="${ink}"/></g></g>
<g ${line} stroke-width="14"><path d="M1224 418 C1196 440 1146 424 1112 376"/><path d="M1262 282 C1262 238 1222 210 1184 220"/></g></svg>`
writeFileSync(new URL('./out/everything.html', import.meta.url), page(`
h1{position:absolute;left:80px;top:62px;font-size:112px;line-height:1}.sub{position:absolute;left:84px;top:330px;font-size:50px;font-weight:700;letter-spacing:-.035em;line-height:1.16}.ask{position:absolute;left:136px;top:796px;display:flex;align-items:center;gap:16px;font-size:36px;font-weight:700;letter-spacing:-.025em}.ask b{border:5px solid #0b0b0a;padding:7px 20px 10px;background:#fff}.ask b:last-child{background:#ffc42e}
.note{position:absolute;left:80px;right:80px;top:500px;height:480px;background:#fff;border:8px solid ${ink};padding:34px 0 0 48px;font-size:78px;font-weight:700;letter-spacing:-.04em;line-height:122px;white-space:pre}`,
`<h1>our highlighter<br>works backwards</h1><p class="sub">in the chat.<br>and now in your app.</p><div class="note">i\'m a 34 yo nurse and
i was <span style="display:inline-block;width:592px"></span>your wife</div><div class="ask">could still point to you: <b>34</b><b>nurse</b><b>hide all</b></div>${scene}`))
