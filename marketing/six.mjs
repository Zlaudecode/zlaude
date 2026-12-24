/** Six schedule tweets. node marketing/six.mjs, then screenshot marketing/out/six-*.html at 1600x900. */
import { writeFileSync } from 'node:fs'
import { body } from './body.mjs'
import { page } from './render.mjs'

const ink = '#0b0b0a', clay = '#ee6c3c', gold = '#ffc42e', cream = '#fff6e6', dim = '#6b6459'
const line = `fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`
const put = (name, css, html) => writeFileSync(new URL(`./out/${name}.html`, import.meta.url), page(css, html))
const face = (x, y, r, covered = true) => `<g transform="translate(${x} ${y})">
<path d="${body(0, 0, r)}" fill="${clay}" stroke="${ink}" stroke-width="${r * 0.07}" stroke-linejoin="round"/>
${covered
  ? `<rect x="${-r * 0.78}" y="${-r * 0.28}" width="${r * 1.56}" height="${r * 0.42}" rx="3" fill="${ink}" transform="rotate(-3)"/>`
  : `<ellipse cx="${-r * 0.28}" cy="${-r * 0.08}" rx="${r * 0.16}" ry="${r * 0.19}" fill="#fff" stroke="${ink}" stroke-width="${r * 0.05}"/><ellipse cx="${r * 0.28}" cy="${-r * 0.08}" rx="${r * 0.16}" ry="${r * 0.19}" fill="#fff" stroke="${ink}" stroke-width="${r * 0.05}"/><circle cx="${-r * 0.24}" cy="${-r * 0.02}" r="${r * 0.07}" fill="${ink}"/><circle cx="${r * 0.32}" cy="${-r * 0.02}" r="${r * 0.07}" fill="${ink}"/>`}
<path d="M${-r * 0.22} ${r * 0.32} Q0 ${r * 0.48} ${r * 0.24} ${r * 0.28}" ${line} stroke-width="${r * 0.055}"/></g>`
const bar = (w) => `<i style="display:inline-block;width:${w}em;height:.78em;background:${ink};border-radius:3px;vertical-align:-.08em"></i>`
const goldw = (t) => `<b style="background:${gold};padding:0 .08em;font-weight:700">${t}</b>`

// 1. the answer comes back with the real words
put('six-1', `
h1{position:absolute;left:76px;top:70px;font-size:100px;line-height:1}
.card{position:absolute;left:80px;top:360px;width:980px;background:#fff;border:8px solid ${ink};padding:28px 36px 32px}
.card p{font-size:28px;font-weight:700;color:${dim};margin-bottom:8px}
.card div{font-size:46px;font-weight:700;letter-spacing:-.035em;line-height:1.28}`,
`<h1>claude answers.<br>you get the real words back.</h1>
<div class="card"><p>what you see</p><div>hey ${goldw('Emma')}, about the trades.<br>i lost ${goldw('40 SOL')} and i should have told you.</div></div>
<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px">${face(1360, 620, 170, false)}</svg>`)

// 2. it asks when it is not sure
put('six-2', `
body{background:#fdab55}
h1{position:absolute;left:76px;top:70px;font-size:104px;line-height:1}
.msg{position:absolute;left:80px;top:360px;width:900px;background:#fff;border:8px solid ${ink};padding:26px 32px;font-size:42px;font-weight:700;letter-spacing:-.03em;line-height:1.3}
.ask{position:absolute;left:80px;top:620px;display:flex;align-items:center;gap:14px;font-size:32px;font-weight:700}
.ask b{border:5px solid ${ink};background:#fff;padding:8px 18px 11px}.ask b:last-child{background:${ink};color:${gold}}`,
`<h1>not sure?<br>it asks you.</h1>
<div class="msg">i'm 34 and a nurse in lisbon.<br>my landlord kept the deposit.</div>
<div class="ask">could still point to you: <b>34</b><b>nurse</b><b>lisbon</b><b>hide all</b></div>
<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px">${face(1360, 430, 180)}</svg>`)

// 3. wipe the chat
put('six-3', `
body{background:${cream}}
h1{position:absolute;left:76px;top:80px;font-size:108px;line-height:1}
.btn{position:absolute;left:80px;top:400px;background:${ink};color:${cream};font-size:40px;font-weight:700;padding:18px 36px 22px}
.sub{position:absolute;left:80px;top:520px;width:700px;font-size:36px;font-weight:700;letter-spacing:-.03em;line-height:1.25}`,
`<h1>done talking?<br>wipe the chat.</h1>
<div class="btn">Wipe chat</div>
<p class="sub">the list of what meant what lives in the tab. close it, and it's gone from your side.</p>
<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px">${face(1280, 520, 200)}</svg>`)

// 4. three prompts worth asking in private
put('six-4', `
h1{position:absolute;left:76px;top:58px;font-size:92px;line-height:1}
.row{position:absolute;left:80px;right:80px;background:#fff;border:7px solid ${ink};padding:18px 28px;font-size:36px;font-weight:700;letter-spacing:-.03em}`,
`<h1>three things people<br>actually ask claude.</h1>
<div class="row" style="top:340px">my landlord ${bar(2.4)} kept my ${bar(1.6)} deposit. write him a firm email.</div>
<div class="row" style="top:500px">i earn ${bar(1.5)} a month and owe ${bar(1.7)}. where do i start?</div>
<div class="row" style="top:660px">my girlfriend ${bar(1.5)} found my trades. how do i tell her i lost ${bar(1.8)}?</div>`)

// 5. need the maths, tap the bar
put('six-5', `
body{background:#1a1a18;color:${cream}}
h1{position:absolute;left:76px;top:80px;font-size:100px;line-height:1;color:${cream}}
.card{position:absolute;left:80px;top:380px;width:860px;background:${cream};color:${ink};border:8px solid ${gold};padding:28px 34px;font-size:44px;font-weight:700;letter-spacing:-.03em;line-height:1.3}
.hint{position:absolute;left:80px;top:640px;font-size:34px;font-weight:700;color:${gold}}`,
`<h1>need the maths?<br>tap the black bar.</h1>
<div class="card">i earn ${bar(1.4)} a month and owe ${goldw('$23,000')}.<br>where do i start?</div>
<p class="hint">tap it again and it goes black.</p>
<svg viewBox="0 0 1600 900" style="inset:0;width:1600px;height:900px">${face(1340, 520, 180, false)}</svg>`)

// 6. look at what claude gets
put('six-6', `
body{background:${cream}}
h1{position:absolute;left:76px;top:64px;font-size:100px;line-height:1}
.box{position:absolute;top:340px;width:700px;height:420px;background:#fff;border:8px solid ${ink};padding:22px 28px}
.box p{font-size:26px;font-weight:700;color:${dim};margin-bottom:14px}
.box div{font-size:38px;font-weight:700;letter-spacing:-.03em;line-height:1.3}`,
`<h1>look at what<br>claude gets.</h1>
<div class="box" style="left:80px"><p>you type</p><div>my landlord Peter Hansen kept my $1,800 deposit. write him a firm email.</div></div>
<div class="box" style="left:820px"><p>claude gets</p><div>my landlord ${bar(2.6)} kept my ${bar(1.5)} deposit. write him a firm email.</div></div>`)
