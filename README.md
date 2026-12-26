<p align="center">
  <a href="https://zlaude.fun"><img src="public/banner.png" alt="claude knows your secrets. it doesn't need your name." width="100%"></a>
</p>

<h1 align="center">Zlaude</h1>

<p align="center">
  <strong>Use AI without telling it who you are.</strong><br>
  Names, amounts, wallets and keys are hidden before the AI sees them, and put back in the answer.
</p>

<p align="center">
  <a href="https://github.com/Zlaudecode/zlaude/actions/workflows/test.yml"><img src="https://github.com/Zlaudecode/zlaude/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-ffc42e" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/node-22%2B-ffc42e" alt="Node 22 or newer">
</p>

<p align="center">
  <a href="https://zlaude.fun">Website</a> ·
  <a href="https://zlaude.fun/chat">Chat</a> ·
  <a href="https://zlaude.fun/sdk">SDK</a> ·
  <a href="https://zlaude.fun/api">API</a> ·
  <a href="https://x.com/zlaudedotfun">X</a>
</p>

<p align="center">
  <strong>$ZLAUDE</strong> on Solana<br>
  <code>54ZiZinbgHh6GLY9e2J3FGw6iTKq5tAqM1net26hmHfF</code>
</p>

<img src="public/how.png" alt="You write that Sarah owes you $4,200. Claude gets labels. You see the real words." width="100%">

## Four ways to use it

| | For | Where the hiding happens | Needs the coin |
| --- | --- | --- | --- |
| [**Copy and paste**](#copy-and-paste) | ChatGPT, Gemini, Grok, Claude, anything with a text box | Your Mac | No |
| [**Coding agents**](#coding-agents) | Claude Code and Codex | Your computer | No |
| [**Chat**](#chat) | Talking to Claude on zlaude.fun | Your browser | Yes |
| [**API**](#api) | Your own app | Our server | Yes |

## Install

```bash
npm install -g https://zlaude.fun/zlaude.tgz
```

Needs Node 22 or newer. No account and no wallet.

## Copy and paste

```bash
zlaude clip
```

<img src="public/clip.png" alt="You copy a sentence with a name and an amount, and paste it with labels or with a made up person." width="100%">

Leave it running. Copy something private and paste it into any AI: it lands as labels. Copy the answer, and your clipboard has the real words again. Press Ctrl-C to stop.

Labels can look odd in an email or a contract. With stand-ins, the AI gets a made up person instead, and the same person all the way through:

```bash
zlaude clip --stand-ins
```

Amounts, wallets and keys stay labels. A made up amount would make the AI count wrong.

## Coding agents

```bash
zlaude claude     # Claude Code
zlaude codex      # Codex
```

Agents read your whole repo: the `.env`, the customer in a test, the wallet in a comment. Zlaude swaps those for labels before anything is sent, and puts the real values back when the agent writes a file or runs a command. You use your own login, and nothing goes through our server.

```bash
zlaude check .env     # shows what would be hidden, and sends nothing
```

All options, and how to use it in your own code: [`sdk/`](sdk/README.md).

## Chat

[zlaude.fun/chat](https://zlaude.fun/chat) hides things while you type. Tap a word to hide it, or a black bar to show it. The list of what means what stays in the tab, and is gone when you close it.

You sign once to prove your wallet holds $ZLAUDE. Nothing moves. Your browser then picks up blind passes, one for each message, so the chat never learns which wallet is writing.

| Hold | Messages a day |
| ---: | ---: |
| 2,000,000 | 20 |
| 5,000,000 | 50 |
| 10,000,000 | 100 |

## API

Point the Anthropic or OpenAI package at Zlaude and change the key.

```js
import Anthropic from '@anthropic-ai/sdk'

const claude = new Anthropic({
  apiKey: process.env.ZLAUDE_KEY,
  baseURL: 'https://zlaude.fun/api',
})
```

Every answer comes with a receipt of what was hidden. Get a key and read the rest at [zlaude.fun/api](https://zlaude.fun/api).

## What it cannot do

- **It can miss something.** A rare name, a nickname or a strange kind of key can slip through. Look before you send.
- **Your story can still point to you**, even without your name in it.
- **What is not hidden is read by others.** In the terminal and with copy and paste, that is the AI you use. In the chat and the API, it first goes through a relay, an outside company that says it keeps text logs for up to 2 months.
- **The API hides on our server.** The real text reaches it, but is not stored. The other three hide on your own device.
- **We see your IP address and which wallets pick up passes** on the website. The IP address is scrambled, and deleted within three days.

Zlaude is not made by or approved by Anthropic, OpenAI or Zcash.

## Run it yourself

```bash
git clone https://github.com/Zlaudecode/zlaude.git
cd zlaude
npm install
npm test
```

For the website, copy `.env.example` to `.env.local`, fill it in and run `npm run dev`.

| Folder | What is in it |
| --- | --- |
| [`lib/redact.ts`](lib/redact.ts) | The hiding itself, shared by all four |
| [`sdk/`](sdk) | The terminal tool and the package |
| [`app/`](app) | The website, the chat and the API |
| [`components/`](components) | What the website is built from |

Found something it misses? [Open an issue](https://github.com/Zlaudecode/zlaude/issues) with a made up example, never your real data.

## License

[MIT](LICENSE)
