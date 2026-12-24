/**
 * Banner for the project page on Bond, 1500x500: node marketing/bond-banner.mjs, then screenshot marketing/out/bond-banner.html.
 * Desktop only shows y 97 to 403 and puts the logo over the bottom left. Phones show all of it, so the legs run to the edge.
 */
import { writeFileSync } from 'node:fs'
import { mascot, page } from './render.mjs'

const at = 'left:1105px;top:98px;width:349px'
const legs = `<svg viewBox="14 24 388 386" style="${at}" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#0b0b0a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M160 290 C158 370 156 410 152 464 L128 466"/><path d="M240 290 C242 370 244 410 248 464 L272 466"/><path d="M72 232 C44 250 34 275 40 300"/></g></svg>`
writeFileSync(new URL('./out/bond-banner.html', import.meta.url), page(
  'h1{position:absolute;left:72px;top:136px;font-size:82px;line-height:1}',
  `<h1>claude knows your secrets.<br>it doesn't need your name.</h1>${legs}${mascot({ legs: false, style: at })}`))
