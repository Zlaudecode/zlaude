/** Five pictures for the useful tweets: node marketing/day.mjs, then screenshot marketing/out/day-*.html at 1600x900 */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { mascot, page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e', cream = '#fff6e6'
const put = (name, css, html) => writeFileSync(new URL(`./out/day-${name}.html`, import.meta.url), page(css, html))
const scene = (inner) => `<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`
const BODY = body(200, 190, 150)
const line = (d, w = 11, c = ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const text = (x, y, size, t, extra = '') => `<text x="${x}" y="${y}" font-family="Schibsted Grotesk" font-weight="700" font-size="${size}" letter-spacing="${-size * 0.04}" fill="${ink}" ${extra}>${t}</text>`
const covered = `<rect x="92" y="142" width="216" height="76" rx="4" fill="${ink}" transform="rotate(-3 200 180)"/>`
const eyes = (dx, dy, r = 12) => [158, 242].map((x) => `<ellipse cx="${x}" cy="176" rx="30" ry="36" fill="#fff" stroke="${ink}" stroke-width="8"/><circle cx="${x + dx}" cy="${176 + dy}" r="${r}" fill="${ink}"/>`).join('')
const smile = line('M178 246 Q200 264 224 244', 8)
const guy = (x, y, s, { face = covered, mouth = smile, limbs = '' } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${limbs}<path d="${BODY}" fill="${clay}" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/>${mouth}${face}</g>`
const legs = line('M160 290 C158 345 156 365 152 398 L128 400') + line('M240 290 C242 345 244 365 248 398 L272 400')

// 1. One switch, twice: watching you, and not.
{
  const pill = (y, fill, on) => `<rect x="850" y="${y}" width="650" height="316" rx="158" fill="${fill}" stroke="${ink}" stroke-width="12"/>` +
    (on ? text(944, y + 200, 124, 'on') : text(1236, y + 200, 124, 'off')) +
    guy(on ? 1172 : 838, y - 1, 0.84, on ? { face: eyes(-11, 8), mouth: line('M172 250 Q200 272 230 248', 8) } : {})
  put('1-switch', `body{background:${gold}}h1{position:absolute;left:80px;top:300px;font-size:142px;line-height:.98}`,
    scene(pill(92, '#fff', true) + pill(492, '#d99f17', false)) + `<h1>one switch.<br>go flip it.</h1>`)
}

// 2. The name tag that says nothing.
{
  const tag = `<g transform="rotate(-5 1130 560)"><rect x="740" y="330" width="780" height="490" rx="44" fill="#fff" stroke="${ink}" stroke-width="12"/>
<path d="M746 374a38 38 0 0 1 38-38h692a38 38 0 0 1 38 38v116H746Z" fill="${ink}"/>
<text x="1130" y="446" text-anchor="middle" font-family="Schibsted Grotesk" font-weight="700" font-size="88" letter-spacing="-3" fill="#fff">hello, my name is</text>
<rect x="830" y="570" width="600" height="150" rx="8" fill="${ink}" transform="rotate(-2 1130 645)"/></g>`
  put('2-nametag', `body{background:#fdab55}h1{position:absolute;left:80px;top:88px;font-size:128px;line-height:.98}`,
    scene(guy(960, 34, 1.02, { face: eyes(-8, 14), mouth: '' }) + tag + `<g fill="${clay}" stroke="${ink}" stroke-width="10"><ellipse cx="1010" cy="342" rx="42" ry="30" transform="rotate(-8 1010 342)"/><ellipse cx="1296" cy="318" rx="42" ry="30" transform="rotate(-4 1296 318)"/></g>`) + `<h1>same advice.<br>no name.</h1>`)
}

// 3. The wallet that cannot keep its mouth shut.
{
  const bubble = (x, y, w, t, tail) => `<path d="${tail}" fill="#fff" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/><rect x="${x}" y="${y}" width="${w}" height="104" rx="26" fill="#fff" stroke="${ink}" stroke-width="10"/><path d="${tail}" fill="#fff"/>` + text(x + w / 2, y + 68, 48, t, 'text-anchor="middle"')
  const wallet = `<g><path d="M930 612 L1460 612 L1428 690 L962 690Z" fill="#7a1f0c"/>
<ellipse cx="1230" cy="684" rx="140" ry="50" fill="${clay}" stroke="${ink}" stroke-width="9"/>
<path d="M906 668 H1484 V806 a40 40 0 0 1 -40 40 H946 a40 40 0 0 1 -40 -40Z" fill="${gold}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
<path d="M934 700 H1456" stroke="${ink}" stroke-width="6" stroke-dasharray="20 14"/>
<g transform="rotate(-9 906 640)"><path d="M906 640 V466 a40 40 0 0 1 40 -40 H1444 a40 40 0 0 1 40 40 V640Z" fill="${gold}" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/><path d="M934 610 H1456" stroke="${ink}" stroke-width="6" stroke-dasharray="20 14"/>
<g transform="translate(990 340)"><ellipse cx="136" cy="176" rx="42" ry="50" fill="#fff" stroke="${ink}" stroke-width="10"/><ellipse cx="262" cy="176" rx="42" ry="50" fill="#fff" stroke="${ink}" stroke-width="10"/><circle cx="118" cy="188" r="17" fill="${ink}"/><circle cx="244" cy="188" r="17" fill="${ink}"/></g></g></g>`
  put('3-wallet', `body{background:${clay}}h1{position:absolute;left:80px;top:74px;font-size:132px;line-height:.98}`,
    scene(wallet + bubble(80, 408, 520, 'he sold the bottom', 'M560 480 L690 540 L560 500Z') + bubble(160, 560, 610, 'he owns 9 frog coins', 'M740 610 L860 640 L740 646Z') + bubble(80, 712, 640, 'and that other wallet is his', 'M690 760 L850 716 L690 796Z')) + `<h1>your wallet<br>talks too much.</h1>`)
}

// 4. The message that has been a draft for twelve days.
{
  const phone = `<g transform="rotate(5 1210 470)"><rect x="960" y="44" width="500" height="900" rx="64" fill="${ink}"/><rect x="984" y="68" width="452" height="852" rx="44" fill="#fff"/>
<circle cx="1050" cy="138" r="34" fill="#e8dcc4"/><rect x="1102" y="118" width="210" height="42" rx="5" fill="${ink}"/><path d="M984 196H1436" stroke="#e8dcc4" stroke-width="5"/>
<rect x="1014" y="246" width="250" height="78" rx="30" fill="#f1e8d6"/>${text(1042, 298, 40, 'you ok?')}
<text x="1210" y="420" text-anchor="middle" font-family="Schibsted Grotesk" font-weight="700" font-size="32" letter-spacing="-1" fill="#a8966f">12 days ago</text>
<rect x="1010" y="566" width="400" height="190" rx="34" fill="#fff" stroke="${ink}" stroke-width="8"/>${text(1040, 634, 43, 'hey so about')}${text(1040, 692, 43, 'the money')}<rect x="1250" y="656" width="6" height="46" fill="${clay}"/>
</g>`
  const sweat = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M30 8C44 32 54 44 54 60a24 24 0 0 1-48 0C6 44 18 30 30 8Z" fill="#fff" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>`
  put('4-draft', `body{background:${gold}}h1{position:absolute;left:80px;top:80px;font-size:103px;line-height:1.02}`,
    scene(phone + guy(330, 356, 1.34, { face: eyes(13, 0), mouth: line('M168 256 Q182 242 196 256 T224 256 T248 254', 8), limbs: legs + line('M72 232 C44 250 34 275 40 300') + line('M328 226 C362 224 392 206 410 184') }) + sweat(760, 372, 1) + sweat(396, 440, 0.75)) + `<h1>the text you<br>keep not sending.</h1>`)
}

// 5. The stamp that goes on without looking inside.
{
  const mark = `<g transform="rotate(-12 890 690)"><circle cx="890" cy="690" r="78" fill="none" stroke="${clay}" stroke-width="13"/>${line('M860 660h60l-60 62h60', 15, clay)}</g>`
  const envelope = `<rect x="770" y="470" width="730" height="380" rx="14" fill="#fff" stroke="${ink}" stroke-width="12"/>${line('M778 480 L1135 690 L1492 480', 10)}`
  const stamper = `<g transform="translate(56 14) rotate(-10 1330 560)"><rect x="1300" y="424" width="60" height="120" fill="${ink}"/><circle cx="1330" cy="420" r="44" fill="${ink}"/><path d="M1248 600 L1270 540 H1390 L1412 600Z" fill="${ink}"/><rect x="1240" y="596" width="180" height="34" rx="6" fill="${clay}" stroke="${ink}" stroke-width="9"/></g>`
  put('5-stamp', `body{background:${cream}}h1{position:absolute;left:80px;top:88px;font-size:112px;line-height:1}`,
    scene(guy(850, 112, 1.24, {}) + envelope + mark + stamper + `<g>${line('M1254 398 C1300 372 1352 372 1376 414', 14)}<ellipse cx="1374" cy="430" rx="34" ry="28" fill="${clay}" stroke="${ink}" stroke-width="10"/></g>`) + `<h1>we stamp it.<br>we can't read it.</h1>`)
}
