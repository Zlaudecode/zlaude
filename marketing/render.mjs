/** Builds the picture pages: node marketing/render.mjs, then screenshot marketing/out/*.html */
import { mkdirSync, writeFileSync } from 'node:fs'
import { body } from './body.mjs'
const d = body(200, 190, 150), ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e'
export const mascot = ({ coin = true, legs = true, arm = 'M72 232 C44 250 34 275 40 300', view = '14 24 388 386', style = '' } = {}) => `<svg viewBox="${view}" style="${style}" xmlns="http://www.w3.org/2000/svg">
<g fill="none" stroke="${ink}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">${legs ? `<path d="M160 290 C158 345 156 365 152 398 L128 400"/><path d="M240 290 C242 345 244 365 248 398 L272 400"/><path d="${arm}"/>` : ''}${coin ? '<path d="M328 228 C356 214 366 186 362 156"/>' : ''}</g>
<path d="${d}" fill="${clay}" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/>
${coin ? `<circle cx="362" cy="122" r="34" fill="${gold}" stroke="${ink}" stroke-width="8"/><path d="M349 108h26l-26 28h26" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
<path d="M178 246 Q200 264 224 244" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
<rect x="92" y="142" width="216" height="76" rx="4" fill="${ink}" transform="rotate(-3 200 180)"/></svg>`
export const page = (css, html) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@500;700&display=block"><style>*{margin:0;box-sizing:border-box}body{background:${gold};color:${ink};font-family:'Schibsted Grotesk';overflow:hidden;position:relative;height:100vh}h1{font-weight:700;letter-spacing:-.045em;line-height:.96;white-space:nowrap}svg{display:block;position:absolute;overflow:visible}.logo{position:absolute;font-weight:700;letter-spacing:-.045em;line-height:1;display:flex}.logo i{display:block;background:${ink};border-radius:3px;margin-left:.04em;width:2.35em;height:.86em;margin-top:.08em}${css}</style>${html}`
const logo = '<div class="logo">Z<i></i></div>'
const out = new URL('./out/', import.meta.url)
mkdirSync(out, { recursive: true })
const put = (name, html) => writeFileSync(new URL(name, out), html)
const line = '<h1>claude knows your secrets.<br>it doesn\'t need your name.</h1>'
put('pfp.html', page('', mascot({ coin: false, legs: false, view: '34 24 332 332', style: 'inset:8%;width:84%;height:84%' })))
// X puts the profile picture over the bottom left, so that corner stays empty.
put('banner5x2.html', page('h1{position:absolute;left:90px;top:104px;font-size:76px}svg{right:70px;bottom:-4px;width:400px}', line + mascot()))
put('banner3x1.html', page('h1{position:absolute;left:90px;top:80px;font-size:75px}svg{right:80px;bottom:-4px;width:372px}', line + mascot()))
put('og.html', page('h1{position:absolute;left:64px;bottom:62px;font-size:88px}svg{right:56px;top:40px;width:330px}.logo{left:64px;top:56px;font-size:54px}', logo + line + mascot()))
// The cover for the X article: a message you would not want your name on.
put('article5x2.html', page('.say{position:absolute;left:64px;top:64px;bottom:64px;width:1010px;background:#fff;border:7px solid #0b0b0a;display:flex;align-items:center;padding-left:52px}h1{font-size:102px;line-height:1.1}h1 i{display:inline-block;height:.8em;background:#0b0b0a;border-radius:5px;vertical-align:-.07em}svg{right:26px;bottom:-4px;width:470px}', '<div class="say"><h1>i lost <i style="width:3.1em"></i> on<br>a frog coin. my wife<br><i style="width:2.5em"></i> can\'t find out.</h1></div>' + mascot()))
// Tweet about "Make private": the mascot is about to slam the bar down on what you highlighted.
const slam = `<svg viewBox="0 0 520 560" class="slam" xmlns="http://www.w3.org/2000/svg">
<g fill="none" stroke="${ink}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M208 452 C206 492 200 512 196 546 L168 548"/><path d="M306 452 C310 492 316 512 320 546 L348 548"/><path d="M132 300 C84 268 62 210 78 128"/><path d="M388 290 C438 250 458 190 442 98"/></g>
<g transform="translate(60 134)"><path d="${body(200, 190, 156)}" fill="${clay}" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/>
<g><ellipse cx="156" cy="172" rx="30" ry="35" fill="#fff" stroke="${ink}" stroke-width="8"/><ellipse cx="244" cy="168" rx="30" ry="35" fill="#fff" stroke="${ink}" stroke-width="8"/><circle cx="158" cy="189" r="14" fill="${ink}"/><circle cx="246" cy="185" r="14" fill="${ink}"/><path d="M118 124 L176 140M282 116 L226 136" stroke="${ink}" stroke-width="10" stroke-linecap="round"/></g>
<path d="M150 236 Q204 290 256 230 Q204 250 150 236Z" fill="#fff" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/></g>
<rect x="6" y="44" width="508" height="96" rx="6" fill="${ink}" transform="rotate(-5 260 92)"/></svg>`
put('tweet-private.html', page(`h1{position:absolute;left:80px;top:92px;font-size:103px;line-height:1.02}
.box{position:absolute;left:80px;right:80px;top:560px;height:230px;background:#fff;border:8px solid #0b0b0a;display:flex;align-items:center;padding-left:48px;font-size:86px;font-weight:700;letter-spacing:-.04em;white-space:pre}
.box b{background:#ffc42e;padding:.04em .1em .1em;margin-left:.02em}
.btn{position:absolute;left:1105px;top:742px;border:7px solid #0b0b0a;background:#ffc42e;font-size:42px;font-weight:700;letter-spacing:-.02em;padding:16px 34px}
.slam{left:1012px;top:25px;width:510px}.cur{left:1395px;top:800px;width:62px}`,
`<h1>highlight anything.<br>make it private.</h1><div class="box">told my boss i'm sick. <b>i'm in ibiza</b></div>${slam}<div class="btn">Make private</div><svg class="cur" viewBox="0 0 24 24"><path d="M4 2l15 12h-8l5 8-3.4 1.8L8 15.6 4 20z" fill="#0b0b0a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`))
writeFileSync(new URL('../app/icon.svg', import.meta.url), mascot({ coin: false, legs: false, view: '40 28 320 320' }).replace(' style=""', ''))
