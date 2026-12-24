/** Narrow banner, 1080x200: node marketing/strip.mjs, then screenshot marketing/out/strip.html */
import { writeFileSync } from 'node:fs'
import { mascot, page } from './render.mjs'
writeFileSync(new URL('./out/strip.html', import.meta.url), page(
  'h1{position:absolute;left:52px;top:34px;font-size:58px;line-height:1}',
  `<h1>claude knows your secrets.<br>it doesn't need your name.</h1>${mascot({ style: 'left:828px;top:8px;width:193px' })}`))
