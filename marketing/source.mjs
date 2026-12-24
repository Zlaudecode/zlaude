/** Open source soon: node marketing/source.mjs, then screenshot marketing/out/source.html at 1600x900. The code is from lib/redact.ts. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c'
// The bar is pushed up on the forehead: for once the mascot shows its eyes.
const open = `<svg viewBox="0 0 440 560" style="left:1090px;top:262px;width:470px" xmlns="http://www.w3.org/2000/svg">
<g fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M176 380 C174 440 172 470 168 520 L140 522"/><path d="M264 380 C266 440 268 470 272 520 L300 522"/><path d="M84 292 C50 300 26 288 4 262"/><path d="M356 270 C410 246 424 170 366 116"/></g>
<path d="${body(220, 250, 172)}" fill="${clay}" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/>
<ellipse cx="174" cy="248" rx="30" ry="34" fill="#fff" stroke="${ink}" stroke-width="8"/><ellipse cx="262" cy="244" rx="30" ry="34" fill="#fff" stroke="${ink}" stroke-width="8"/><circle cx="163" cy="256" r="13" fill="${ink}"/><circle cx="251" cy="252" r="13" fill="${ink}"/>
<path d="M186 314 Q222 340 258 308" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>
<rect x="92" y="112" width="256" height="82" rx="4" fill="${ink}" transform="rotate(-9 220 153)"/></svg>`
const code = `<b>/** Remembers which label stands for which value.
    Lives in the tab and is never sent. */</b>
export class Vault {
  label(value: string, kind: Kind): string {
    const key = value.toLowerCase().trim()
    const existing = this.byValue.get(key)
    if (existing) return existing
    …
    const label = \`[\${kind}_\${n}]\``
writeFileSync(new URL('./out/source.html', import.meta.url), page(`
h1{position:absolute;left:80px;top:72px;font-size:118px;line-height:1}
.win{position:absolute;left:80px;top:370px;width:1000px;height:600px;background:#fff;border:8px solid ${ink}}
.tab{height:62px;border-bottom:8px solid ${ink};display:flex;align-items:center;padding-left:32px;font-size:30px;font-weight:700;letter-spacing:-.02em}
pre{font:500 29px/1.55 'JetBrains Mono',Menlo,monospace;padding:24px 32px}pre b{font-weight:700;background:#ffc42e;box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:3px 6px;margin-left:-6px}`,
`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=block"><h1>you stay hidden.<br>our code won't.</h1><div class="win"><div class="tab">redact.ts</div><pre>${code}</pre></div>${open}`))
