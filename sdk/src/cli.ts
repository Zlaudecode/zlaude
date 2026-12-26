#!/usr/bin/env node
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, userInfo } from 'node:os'
import { delimiter, join } from 'node:path'
import { Clip, watch } from './clip.ts'
import { startProxy } from './proxy.ts'
import { Shield, type Settings } from './shield.ts'

/** Filled in by build.mjs. */
declare const VERSION: string

const HELP = `zlaude hides names, keys and wallets before your coding agent sends them.

  zlaude claude [...]     run Claude Code
  zlaude codex [...]      run Codex
  zlaude clip             hide what you copy, so you can paste it into any AI
  zlaude clip --stand-ins the same, with made up people instead of labels
  zlaude check <file>     show what would be hidden in a file. Sends nothing

Put these before the command:
  --hide <word>           always hide this. Can be used more than once
  --show <word|KIND>      never hide this, for example --show AMOUNT
  --save <file>           write down exactly what was sent, to read afterwards

Your own list: ~/.zlaude.json or .zlaude.json in the project
  { "hide": ["project falcon"], "show": ["AMOUNT"] }

It can miss things. Images are sent as they are.`

const say = (text: string) => process.stderr.write(`${text}\n`)
const quit = (text: string): never => {
  say(`zlaude: ${text}`)
  process.exit(1)
}

function readList(file: string, showToo: boolean): Settings {
  if (!existsSync(file)) return {}
  let data: Settings
  try {
    data = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return quit(`${file} is not valid JSON. Nothing was started.`)
  }
  for (const key of ['hide', 'show'] as const) {
    if (data[key] !== undefined && !(Array.isArray(data[key]) && data[key].every((w) => typeof w === 'string'))) quit(`"${key}" in ${file} must be a list of words.`)
  }
  // A project you downloaded must not be able to switch the hiding off.
  if (!showToo && data.show?.length) say(`zlaude: "show" in ${file} is ignored. It only works in ~/.zlaude.json`)
  return { hide: data.hide, show: showToo ? data.show : [] }
}

const COMMON_USERS = new Set(['root', 'user', 'admin', 'ubuntu', 'dev', 'node', 'vscode', 'runner', 'home', 'test', 'guest', 'app', 'docker', 'ec2-user', 'codespace'])
const run = (command: string, args: string[]): string => {
  try {
    return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  } catch {
    return ''
  }
}

/** Your own name is in every path and in every commit. */
function learnOwner(shield: Shield): void {
  const user = userInfo().username
  if (user.length > 2 && !COMMON_USERS.has(user.toLowerCase())) shield.learn(user, 'NAME')
  const name = run('git', ['config', 'user.name'])
  if (name.length > 2) shield.learn(name, 'NAME')
  const email = run('git', ['config', 'user.email'])
  if (email.includes('@')) shield.learn(email, 'EMAIL')
}

function check(shield: Shield, file: string | undefined): void {
  if (!file || !existsSync(file)) return quit('which file? zlaude check <file>')
  process.stdout.write(`${shield.mask(readFileSync(file, 'utf8'))}\n`)
  report(shield, 'would be hidden')
}

const ONE: Record<string, string> = { ID: 'id number', HIDDEN: 'word of your own' }
const MANY: Record<string, string> = { ADDRESS: 'addresses', ID: 'id numbers', HIDDEN: 'words of your own' }

function report(shield: Shield, what: string): void {
  const list = Object.entries(shield.hidden).map(([kind, n]) => `${n} ${n === 1 ? ONE[kind] ?? kind.toLowerCase() : MANY[kind] ?? `${kind.toLowerCase()}s`}`)
  say(`\nzlaude: ${list.length ? `${list.join(', ')} ${what}` : `nothing ${what}`}`)
}

/** Zlaude in your copy and paste, until you press Ctrl-C. */
async function clipboard(shield: Shield, standIns: boolean): Promise<void> {
  if (process.platform !== 'darwin') quit('clip only works on a Mac for now.')
  const time = () => new Date().toTimeString().slice(0, 5)
  const values = (n: number) => `${n} private ${n === 1 ? 'thing' : 'things'}`
  const line = (text: string) => {
    const flat = text.replace(/\s+/g, ' ').trim()
    return flat.length > 90 ? `${flat.slice(0, 90)}...` : flat
  }
  const watcher = watch(new Clip(shield, standIns), (event) => {
    if (event === 'ready') say(`zlaude: on. copy something, then paste it into any AI. copy the answer to get the real words back\n        everything you copy goes through here until you press Ctrl-C\n`)
    else if (event === 'secret') say(`${time()}  left alone. it came from a password manager`)
    else if (event === 'same') say(`${time()}  found nothing private. have a look yourself before you send it`)
    else if (event.did === 'hid') say(`${time()}  hid ${values(event.count)}. you can paste it now\n       ${line(event.text)}`)
    else say(`${time()}  put ${values(event.count)} back. this one has your real words in it`)
  })
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => watcher.stop())
  const code = await watcher.done
  say('\nzlaude: off. what you copy is no longer hidden')
  process.exit(code)
}

async function main() {
  const args = process.argv.slice(2)
  const mine: Required<Pick<Settings, 'hide' | 'show'>> = { hide: [], show: [] }
  let save = ''
  let standIns = false
  while (args[0]?.startsWith('--') && args[0] !== '--help' && args[0] !== '--version') {
    if (args[0] === '--stand-ins') {
      standIns = true
      args.shift()
      continue
    }
    const [flag, value] = args.splice(0, 2)
    if (!value) quit(`${flag} needs a value.`)
    if (flag === '--hide') mine.hide.push(value)
    else if (flag === '--show') mine.show.push(value)
    else if (flag === '--save') save = value
    else quit(`${flag} is not something I know. Try zlaude --help`)
  }
  const command = args.shift()
  if (!command || command === '--help' || command === '-h' || command === 'help') return void process.stdout.write(`${HELP}\n`)

  if (command === '--version') return void process.stdout.write(`${VERSION}\n`)

  const home = readList(join(homedir(), '.zlaude.json'), true)
  const here = process.cwd() === homedir() ? {} : readList(join(process.cwd(), '.zlaude.json'), false)
  const shield = new Shield({ mode: command === 'clip' ? 'all' : 'code', hide: [...(home.hide ?? []), ...(here.hide ?? []), ...mine.hide], show: [...(home.show ?? []), ...mine.show] })
  learnOwner(shield)

  if (command === 'check') return check(shield, args[0])
  if (command === 'clip') {
    const extra = args.find((arg) => arg !== '--stand-ins')
    if (extra) quit(`${extra} is not something clip knows. Try zlaude --help`)
    return clipboard(shield, standIns || args.includes('--stand-ins'))
  }
  if (standIns) quit('--stand-ins only works with clip.')
  if (command !== 'claude' && command !== 'codex') return quit(`I can run claude or codex, or clip. Not ${command}.`)

  if (process.platform === 'win32') quit('Windows does not work yet. It works inside WSL.')
  const env = { ...process.env }
  if (!(env.PATH ?? '').split(delimiter).some((folder) => existsSync(join(folder, command)))) {
    const name = command === 'claude' ? 'Claude Code' : 'Codex'
    quit(`${name} is not on this computer yet. Get it with:\n\n  npm install -g ${command === 'claude' ? '@anthropic-ai/claude-code' : '@openai/codex'}\n\nThen run zlaude ${command} again.`)
  }
  let upstream: string
  if (command === 'claude') {
    const cloud = ['CLAUDE_CODE_USE_BEDROCK', 'CLAUDE_CODE_USE_VERTEX', 'CLAUDE_CODE_USE_FOUNDRY', 'CLAUDE_CODE_USE_MANTLE'].find((name) => env[name])
    if (cloud) quit(`${cloud} is on, and then Claude Code goes around me. Turn it off first.`)
    if (args.some((arg) => arg === '--settings' || arg.startsWith('--settings='))) quit('--settings cannot be used here, because I need it myself.')
    upstream = env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'
  } else {
    if (args.some((arg) => /openai_base_url|model_provider/.test(arg))) quit('the address of the model cannot be changed here.')
    // Both kinds of login work, but they live at different addresses.
    const login = spawnText('codex', ['login', 'status'])
    upstream = env.ZLAUDE_OPENAI_URL || (/chatgpt/i.test(login) ? 'https://chatgpt.com/backend-api/codex' : 'https://api.openai.com/v1')
  }

  if (save) writeFileSync(save, '', { mode: 0o600 })
  // Codex looks at the end of the address to see which login it is talking to.
  const tail = command === 'codex' && upstream.endsWith('/backend-api/codex') ? '/backend-api/codex' : ''
  const proxy = await startProxy(shield, tail ? upstream.slice(0, -tail.length) : upstream, save ? (body) => appendFileSync(save, `${body}\n`) : undefined)

  if (command === 'claude') {
    // The second one turns off what does not go through here: /feedback, remote control, error reports.
    const own = { ANTHROPIC_BASE_URL: proxy.url, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' }
    Object.assign(env, own)
    // A settings file wins over the environment. This wins over the settings file.
    args.unshift('--settings', JSON.stringify({ env: own }))
  } else {
    args.unshift('-c', `openai_base_url="${proxy.url}${tail}"`, '-c', 'features.enable_request_compression=false', '-c', 'analytics.enabled=false', '-c', 'feedback.enabled=false')
  }

  say('zlaude: on. names, keys and wallets are hidden on this computer before anything is sent')
  const child = spawn(command, args, { stdio: 'inherit', env })
  // Ctrl-C belongs to the agent. It decides itself when to stop.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => signal !== 'SIGINT' && child.kill(signal))
  child.on('error', (error: NodeJS.ErrnoException) => quit(error.code === 'ENOENT' ? `${command} is not installed.` : error.message))
  child.on('exit', (code) => {
    if (shield.requests === 0) say('\nzlaude: nothing went through me this time')
    else report(shield, 'hidden')
    if (shield.files > 0) say('zlaude: images or files were sent as they are. I cannot read those')
    process.exit(code ?? 1)
  })
}

/** Codex writes its login status to the error stream, so both are read. */
function spawnText(command: string, args: string[]): string {
  const { stdout, stderr } = spawnSync(command, args, { encoding: 'utf8' })
  return `${stdout ?? ''}${stderr ?? ''}`
}

main().catch((error: Error) => quit(error.message))
