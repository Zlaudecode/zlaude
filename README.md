<p align="center">
  <img src="public/banner.png" alt="claude knows your secrets. it doesn't need your name." width="100%">
</p>

<h1 align="center">Zlaude</h1>

<p align="center">
  Claude, without your name on it.<br>
  <a href="https://zlaude.fun">zlaude.fun</a>
  ·
  <a href="https://zlaude.fun/chat">chat</a>
  ·
  <a href="https://zlaude.fun/api">API</a>
  ·
  <a href="https://zlaude.fun/sdk">SDK</a>
  ·
  <a href="https://x.com/zlaudedotfun">X</a>
</p>

<p align="center">
  <strong>$ZLAUDE</strong><br>
  <code>54ZiZinbgHh6GLY9e2J3FGw6iTKq5tAqM1net26hmHfF</code>
</p>

Zlaude hides names, amounts, wallets, keys and other personal details before a message is sent to Claude. In the chat, that happens in your browser. Claude can still write the answer. It just never gets the real words.

<p align="center">
  <img src="public/how.png" alt="You write Sarah owes me $4,200. Claude gets labels. You see the real words back in gold." width="100%">
</p>

## How the chat works

1. You write. While you type, the browser blacks out what it finds: names, amounts, wallets, passwords, seed phrases, addresses, workplaces and more.
2. Claude gets labels, like `[NAME_1]` and `[AMOUNT_1]`. The same person gets the same label for the whole chat, so the answer can still make sense.
3. Your browser puts the real words back. They turn gold, so you can see what Claude never saw. The list of what means what stays in the tab. Close the tab, and it is gone.

<p align="center">
  <img src="public/change.png" alt="The site asks about 34, nurse and lisbon, and a landlord name is already black." width="100%">
</p>

You stay in charge of the black bars.

- Tap a word to hide it, or tap a black bar to let Claude see it.
- Want a whole sentence gone? Highlight it and press **Make private**.
- If it is not sure, for example an age, a job or a town, it asks. One tap hides it. **Hide all** hides every one of them.
- Need help with the maths? Tap the black bar so Claude can see that amount. It cannot count a number it cannot see.

## The wallet stays out of the chat

To use the chat you hold $ZLAUDE and sign once. The signature only proves the wallet holds the coin. Nothing moves.

The browser then picks up blind passes. A pass lets you send one message. It does not carry the wallet address, so the chat never learns which wallet wrote. Passes are kept in the browser, and yesterday's passes are thrown away.

| Hold | Messages a day |
| --- | ---: |
| 2,000,000 | 20 |
| 5,000,000 | 50 |
| 10,000,000 | 100 |

The chat and the API are counted separately. Both spend from the same daily pool.

## The API

Point the Anthropic or OpenAI package at `https://zlaude.fun/api` and change the key. Your users write like normal. Claude gets labels. Your app gets the real words back.

```js
import Anthropic from '@anthropic-ai/sdk'

const claude = new Anthropic({
  apiKey: process.env.ZLAUDE_KEY,
  baseURL: 'https://zlaude.fun/api',
})
```

Every answer includes a receipt: what Claude was sent, and what was hidden. If the hider is not sure about something, the receipt lists it under `unsure`, so your app can ask. Or set `"unsure": "hide"` and those words go black too.

The API hides on our server, not on your device. The real text reaches the server, is hidden, and is not stored. That is less private than the chat.

## In your terminal

```bash
npm install -g https://zlaude.fun/zlaude.tgz

zlaude claude     # Claude Code
zlaude codex      # Codex
```

Names, keys and wallets are swapped for labels on your own computer before the agent sends anything, and put back when it writes a file or runs a command. You use your own login, and nothing goes through our server. How it works and where it stops: [`sdk/`](sdk/README.md).

## What it cannot do

<p align="center">
  <img src="public/leaves.png" alt="The browser hides names. The relay sees the black version. Claude gets labels." width="100%">
</p>

- **It can miss something.** A rare name in lower case, a nickname or a small company can slip through. Look at what Claude gets before you send.
- **Your story can still point to you.** Blacking out a name does not help if the rest of the message only fits one person.
- **The black version is still read by others.** It goes through a relay, an outside company that says it keeps text logs for up to 2 months, and then to Anthropic. We do not control either of them.
- **We see your IP address**, like every website. We turn it into a scrambled code to limit how many messages one connection can pick up. The code changes every day and is deleted within three days.
- **We see which wallets pick up passes.** We have to, to check that they hold the coin. If you pick up passes and write a second later, and nobody else is here, timing can point to you.
- **It is not affiliated with Anthropic or Zcash.**

## Run it

```bash
npm install
cp .env.example .env.local
npm test
npm run dev
```

Fill in `.env.local` from the comments in `.env.example`. The chat stays closed until the coin, the database, the pass key, the RPC and the relay are all set.

The hiding itself is in `lib/redact.ts`. It runs in the browser for the chat, and on the server for the API. `npm test` checks the hiding, the API rules, and that a long crafted message stays fast.

## License

MIT
