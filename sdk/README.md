# Zlaude for your terminal

Names, keys and wallets are swapped for labels on your own computer, before an AI sees them. When the answer comes back, the real values are put back in.

```bash
npm install -g https://zlaude.fun/zlaude.tgz

zlaude claude     # instead of claude
zlaude codex      # instead of codex
zlaude clip       # hides what you copy, for every other AI
```

You need Node 22 or newer. For the first two you also need Claude Code or Codex, and you use your own login. There is no Zlaude account and no wallet, and nothing goes through our server.

## Copy and paste

`zlaude clip` watches your clipboard until you press Ctrl-C. Mac only for now.

1. Copy something private. The clipboard now holds labels, like `[NAME_1]` and `[AMOUNT_1]`.
2. Paste it into any AI.
3. Copy the answer. The clipboard now holds the real words.

With `zlaude clip --stand-ins`, names, emails and phone numbers become a made up person instead of a label. Sarah Miller is Emma Clark all the way through. Amounts, wallets and keys stay labels.

Good to know:

- **It covers everything you copy while it runs**, not only what is meant for an AI. Stop it when you are done.
- **The terminal tells you what happened each time.** Wait for the line before you paste.
- **An answer you copied has your real words in it.** To send it to an AI again, copy it once more first.
- **With stand-ins, a real Emma can be taken for the made up one** if you copy a new text about her later. Zlaude then thinks it is an answer, says that it put something back, and hides nothing in it. Use labels if that matters.
- **Passwords from a password manager are left alone**, so you can still log in.
- **Bold text and links become plain text** when something is hidden. Images are left as they are.
- **The list is only in memory.** After you stop, old labels cannot be turned back.

## Coding agents

Your `.env` says `STRIPE_KEY=sk_live_51Hq...`. The model reads `STRIPE_KEY=ZLAUDE_SECRET_1`. When it writes `ZLAUDE_SECRET_1` in a file or a command, your computer puts the real key back first. So the file on your disk is right, and the model never saw the key.

It looks for keys, passwords, `.env` values, private keys, wallets, names, emails, phone numbers, addresses and amounts. Your own name is hidden from the start, because it is in every path and every commit.

`zlaude` starts a small server on your own computer, on an address only the agent is told. The agent talks to that, and it talks straight to Anthropic or OpenAI.

## See it for yourself

```bash
zlaude check .env                    # what would be hidden. Sends nothing
zlaude --save sent.log claude        # writes down exactly what was sent
```

## Your own words

```bash
zlaude --hide "project falcon" claude
zlaude --show AMOUNT codex
```

Or put them in `~/.zlaude.json`:

```json
{ "hide": ["project falcon"], "show": ["AMOUNT"] }
```

A `.zlaude.json` in a project can only hide more. A repo you downloaded cannot turn the hiding off.

## In your own app

```bash
npm install https://zlaude.fun/zlaude.tgz
```

```js
import Anthropic from '@anthropic-ai/sdk'
import { zlaude } from 'zlaude'

const claude = new Anthropic({ fetch: zlaude().fetch })
```

The OpenAI package takes `fetch` the same way. Make a new `zlaude()` for each conversation, so two users never share labels.

## What it cannot do

- **It can miss something.** An unusual name, a nickname or a strange kind of key can slip through. Use `--hide` for what you know is private, and `--save` to check.
- **Anthropic or OpenAI still know your account**, and they read everything that is not hidden, like the code itself.
- **Commands run with the real values.** If the agent runs `curl` with your key, the key is sent there, just like without Zlaude. The same goes for MCP servers. Keep reading what you approve.
- **Images and PDFs are sent as they are.** It tells you when that happens.
- **Half a secret is not recognised**, like the output of `head -c 10 .env`.
- **`zlaude claude` and `zlaude codex` only cover what you start with them**, not the desktop apps or the editor extensions. Use `zlaude clip` there.
- **Codex contacts OpenAI and GitHub on its own when it starts.** That does not go through Zlaude.
- **`/feedback`, remote control and auto-update are off in Claude Code**, because they go around Zlaude.
- **Bedrock, Vertex and Foundry are not supported**, and neither is Windows without WSL.

It is not made by or approved by Anthropic or OpenAI.

## Build it yourself

From the root of the repo:

```bash
npm install
npm run test:sdk
npm run sdk
```

The last one makes the same file as the one on zlaude.fun, and prints its checksum.
