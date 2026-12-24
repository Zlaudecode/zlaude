// Makes public/zlaude.tgz, the file people install. Run: npm run sdk
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, copyFileSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'

const here = import.meta.dirname
rmSync(join(here, 'dist'), { recursive: true, force: true })
await build({
  absWorkingDir: here,
  entryPoints: ['src/cli.ts', 'src/index.ts'],
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  charset: 'utf8',
  // Not minified, so you can read what you install.
  define: { VERSION: JSON.stringify(JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')).version) },
})
chmodSync(join(here, 'dist/cli.js'), 0o755)
copyFileSync(join(here, '../LICENSE'), join(here, 'LICENSE'))
const [{ filename }] = JSON.parse(execFileSync('npm', ['pack', '--json'], { cwd: here, encoding: 'utf8' }))
const out = join(here, '../public/zlaude.tgz')
renameSync(join(here, filename), out)
rmSync(join(here, 'LICENSE'))
console.log(`public/zlaude.tgz  sha256 ${createHash('sha256').update(readFileSync(out)).digest('hex')}`)
