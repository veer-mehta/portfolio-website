// Renders public/og/<project id>.png (1200x630) for every project with headless Chrome.
// Run after changing a project's title, type, stats or image: `npm run og`.
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runnerImport } from 'vite'

const CHROME =
  process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const root = process.cwd()
const asset = (path) => pathToFileURL(resolve(root, 'public', path.replace(/^\//, ''))).href

const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const page = (project) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @font-face { font-family: Fraunces; font-weight: 700; src: url('${asset('/fonts/fraunces-700.woff2')}'); }
  @font-face { font-family: 'Martian Mono'; font-weight: 100 800; src: url('${asset('/fonts/martian-mono.woff2')}'); }
  * { margin: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: #0a0e0c; color: #fff; }
  body { display: grid; grid-template-columns: 560px 1fr; }
  .text { display: flex; flex-direction: column; padding: 56px 48px 48px 64px; border-right: 1px solid #1f1f1f; }
  .logo { font: 700 22px 'Martian Mono', monospace; color: #d9534f; }
  .type { margin-top: auto; font: 700 15px 'Martian Mono', monospace; letter-spacing: 0.22em; text-transform: uppercase; color: #8a8a8a; }
  h1 { margin-top: 14px; font: 700 76px/1.02 Fraunces, serif; letter-spacing: -0.01em; }
  .stats { display: flex; gap: 36px; margin-top: 40px; }
  .stats dd { font: 700 40px/1 Fraunces, serif; margin: 0; }
  .stats div { display: flex; flex-direction: column-reverse; gap: 10px; }
  .stats dt { font: 700 13px 'Martian Mono', monospace; letter-spacing: 0.06em; color: #d9534f; }
  .url { margin-top: 44px; font: 400 15px 'Martian Mono', monospace; color: #8a8a8a; }
  .shot { background: #050505 url('${asset(project.image)}') center / cover no-repeat; }
</style></head><body>
  <div class="text">
    <span class="logo">vm.</span>
    <span class="type">${escapeHtml(project.type)}</span>
    <h1>${escapeHtml(project.title)}</h1>
    <dl class="stats">${project.stats
      .map((s) => `<div><dt>${escapeHtml(s.label)}</dt><dd>${escapeHtml(s.value)}</dd></div>`)
      .join('')}</dl>
    <span class="url">veermehta.dev/projects/${project.id}</span>
  </div>
  <div class="shot"></div>
</body></html>`

const { module } = await runnerImport('/src/data/projects.jsx', { root })
const outDir = resolve(root, 'public/og')
const work = await mkdtemp(join(tmpdir(), 'og-'))
await mkdir(outDir, { recursive: true })

try {
  for (const project of module.PROJECTS) {
    const html = join(work, `${project.id}.html`)
    const out = resolve(outDir, `${project.id}.png`)
    await writeFile(html, page(project))
    execFileSync(CHROME, [
      '--headless=new',
      '--hide-scrollbars',
      '--allow-file-access-from-files',
      '--force-device-scale-factor=1',
      '--virtual-time-budget=3000',
      '--window-size=1200,630',
      `--screenshot=${out}`,
      pathToFileURL(html).href,
    ], { stdio: 'ignore' })
    console.log(`og: ${out}`)
  }
} finally {
  await rm(work, { recursive: true, force: true })
}
