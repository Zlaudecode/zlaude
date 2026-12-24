/** Launched on Bond: node marketing/bond.mjs, then screenshot marketing/out/bond.html at 1600x900. bond-logo.svg is Bond's own file from bond.rip. */
import { readFileSync, writeFileSync } from 'node:fs'
import { mascot, page } from './render.mjs'

const ink = '#0b0b0a'
// Their colours for dark backgrounds, shape untouched.
const logo = readFileSync(new URL('./bond-logo.svg', import.meta.url), 'utf8')
  .replace(/<!--[\s\S]*?-->/, '').replace(/<style>[\s\S]*?<\/style>/, '')
  .replaceAll('class="u"', 'fill="#c9c3ff"').replaceAll('class="l"', 'fill="#9b90ff"')
  .replace('width="32" height="32"', 'style="left:222px;top:356px;width:356px;height:356px"')
writeFileSync(new URL('./out/bond.html', import.meta.url), page(`
.half{position:absolute;top:0;height:770px;width:800px;overflow:hidden}.a{left:0;background:#14151d;color:#fff}.b{left:800px;background:#ffc42e}
h1{position:absolute;left:72px;top:76px;font-size:112px;line-height:1}
h1 i{display:inline-block;width:2.5em;height:.78em;background:${ink};border-radius:6px;vertical-align:-.06em}
.foot{position:absolute;left:0;right:0;bottom:0;height:130px;background:#fff6e6;border-top:10px solid ${ink};display:flex;align-items:center;justify-content:space-between;padding:0 72px;font-size:54px;font-weight:700;letter-spacing:-.035em}`,
`<div class="half a"><h1>the name's<br>bond.</h1>${logo}</div>
<div class="half b"><h1>mine's<br><i></i>.</h1>${mascot({ coin: false, arm: 'M72 232 C44 250 34 275 40 300 M328 232 C356 250 366 275 360 300', style: 'left:200px;top:338px;width:424px' })}</div>
<div class="foot"><span>$ZLAUDE is live on Bond</span><span>bond.rip</span></div>`))
