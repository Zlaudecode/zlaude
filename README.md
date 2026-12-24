<p align="center">
  <img src="public/banner.png" alt="claude knows your secrets. it doesn't need your name." width="100%">
</p>

<h1 align="center">Zlaude</h1>

<p align="center">
  Claude, without your name on it.<br>
  <a href="https://zlaude.fun">zlaude.fun</a>
  ·
  <a href="https://zlaude.fun/api">API</a>
  ·
  <a href="https://x.com/zlaudedotfun">X</a>
</p>

<p align="center">
  <strong>$ZLAUDE</strong><br>
  <code>54ZiZinbgHh6GLY9e2J3FGw6iTKq5tAqM1net26hmHfF</code>
</p>

Zlaude hides names, amounts, wallets, keys and other personal details before a message is sent to Claude. In the chat, the hiding happens in your browser. The answer comes back with the real words put in again.

## What it does

- The chat blacks out what it finds while you type. Tap a word, or highlight a passage and make it private.
- When it is not sure, for example an age or a job, it asks before you send.
- A holder signs once with a Solana wallet and gets blind passes for the day. The chat never sees the wallet.
- The API speaks the same format as Anthropic's and OpenAI's packages. Change the base URL. With the API, the hiding happens on the server.

## What it does not do

- It is not affiliated with Anthropic or Zcash.
- It can miss a name. Look at what Claude gets before you send.
- The hidden text still goes through a relay, an outside company that passes messages on to Claude, and then to Anthropic. The relay says it keeps text logs for up to 2 months.
- The API is not as private as the chat, because the real text reaches this server before it is hidden. It is not stored.

## Run it

```bash
npm install
cp .env.example .env.local
npm test
npm run dev
```

Fill in `.env.local` from the comments in `.env.example`. The chat stays closed until the coin, the database, the pass key, the RPC and the relay are all set.

## Tests

`npm test` checks the hiding, the API rules, and that a long crafted message stays fast.

## License

MIT
