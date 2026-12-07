import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, runnerImport } from 'vite'
import react from '@vitejs/plugin-react'

const SITE = 'https://veermehta.dev'

const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function setMetaContent(html, key, value) {
  const pattern = new RegExp(`((?:name|property)="${key}"\\s+content=")[^"]*`)
  if (!pattern.test(html)) throw new Error(`[project-pages] index.html has no ${key} meta tag`)
  return html.replace(pattern, `$1${escapeAttr(value)}`)
}

// Crawlers don't run JS, so each project gets a static copy of index.html with its own meta tags.
function projectPages() {
  let outDir

  return {
    name: 'project-pages',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const { module } = await runnerImport('/src/data/projects.jsx')
      const base = await readFile(resolve(outDir, 'index.html'), 'utf8')

      const pages = [
        ...module.PROJECTS.map((p) => ({
          id: p.id,
          title: p.title,
          summary: p.summary,
          image: `${SITE}/og/${p.id}.png`,
          alt: `${p.title}: ${p.type}`,
        })),
        ...module.TRACKS.map((t) => ({ id: t.id, title: t.title, summary: t.summary })),
      ]

      for (const page of pages) {
        const title = `${page.title} | Veer Mehta`
        const url = `${SITE}/projects/${page.id}`

        let html = base
          .replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(title)}</title>`)
          .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
        const tags = {
          description: page.summary,
          'og:title': title,
          'og:description': page.summary,
          'og:url': url,
          'twitter:title': title,
          'twitter:description': page.summary,
        }
        // Track pages keep the site-wide preview image.
        if (page.image) {
          Object.assign(tags, {
            'og:image': page.image,
            'og:image:type': 'image/png',
            'og:image:alt': page.alt,
            'twitter:image': page.image,
            'twitter:image:alt': page.alt,
          })
        }
        for (const [key, value] of Object.entries(tags)) html = setMetaContent(html, key, value)

        const dir = resolve(outDir, 'projects', page.id)
        await mkdir(dir, { recursive: true })
        await writeFile(resolve(dir, 'index.html'), html)
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), projectPages()],
})
