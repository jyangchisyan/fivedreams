import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { categories } from './src/data/site.js'
import { seoEntries } from './src/data/seo.js'

function legacyHtmlPassthrough() {
  const legacyPrefixes = ['/meworksv2a/', '/U/']
  const legacyFiles = new Set(['/_downloads.html'])

  const shouldHandle = (pathname) =>
    legacyFiles.has(pathname) || legacyPrefixes.some((prefix) => pathname.startsWith(prefix))

  const serveLegacy = (req, res, next) => {
    if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
      next()
      return
    }

    const pathname = decodeURIComponent(req.url.split('?')[0])

    if (!shouldHandle(pathname) || !pathname.endsWith('.html')) {
      next()
      return
    }

    const filePath = path.join(process.cwd(), pathname.replace(/^\//, ''))

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      next()
      return
    }

    res.statusCode = 200
    res.setHeader('Content-Type', 'text/html; charset=utf-8')

    if (req.method === 'HEAD') {
      res.end()
      return
    }

    res.end(fs.readFileSync(filePath))
  }

  return {
    name: 'legacy-html-passthrough',
    configureServer(server) {
      server.middlewares.use(serveLegacy)
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveLegacy)
    },
  }
}

function githubPagesAssets() {
  const base = process.env.SITE_BASE || '/'
  const siteUrl = (process.env.SITE_URL || 'https://jyangchisyan.github.io/fivedreams').replace(/\/$/, '')
  const rebase = (text) => base === '/' ? text : text.replace(/(["'=(])\/(meworksv2a\/|userfile\/|U\/|#\/|_downloads\.html)/g, `$1${base}$2`)
  const replaceMeta = (html, selector, content) => html.replace(
    new RegExp(`(<meta (?:property|name)="${selector}" content=")[^"]*(" \/>)`),
    `$1${content}$2`,
  )
  const escapeHtml = (value) => value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
  const fallbackContent = (entry) => {
    const category = categories.find((item) => entry.path === `/categories/${item.slug}/`)
    const navigation = [
      ['首頁', ''],
      ['主題分類', 'categories/'],
      ['精選內容', 'featured/'],
      ['歷史檔案', 'archive/'],
    ].map(([label, href]) => `<a href="${base}${href}">${label}</a>`).join(' · ')
    const categoryLinks = category
      ? `<ul>${category.children.map((child) => `<li><a href="${base}${child.href.replace(/^\//, '')}">${escapeHtml(child.label)}</a>：${escapeHtml(child.description)}</li>`).join('')}</ul>`
      : ''
    const heading = entry.title.replace(/｜五夢網$/, '')

    return `<main><header><a href="${base}">五夢網</a><nav aria-label="主要導覽">${navigation}</nav></header><article><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(entry.description)}</p>${categoryLinks}</article></main>`
  }
  const renderSeo = (html, entry) => {
    const canonical = `${siteUrl}${entry.path}`
    const image = `${siteUrl}/userfile/38110/logo2.png`
    let output = html
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${entry.title}</title>`)
      .replace(/(<meta\s+name="description"\s+content=")[^"]*("\s*\/>)/, `$1${entry.description}$2`)
      .replace(/(<link rel="canonical" href=")[^"]*(" \/>)/, `$1${canonical}$2`)
      .replace('<div id="app"></div>', `<div id="app">${fallbackContent(entry)}</div>`)

    for (const [selector, content] of Object.entries({
      'og:title': entry.title,
      'og:description': entry.description,
      'og:url': canonical,
      'og:image': image,
      'twitter:title': entry.title,
      'twitter:description': entry.description,
      'twitter:image': image,
    })) output = replaceMeta(output, selector, content)

    return output
  }
  return {
    name: 'github-pages-assets',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('/src/') && /\.(vue|js)$/.test(id)) return base === '/' ? code : code.replace(/(["'=(])\/(meworksv2a\/|U\/|#\/|_downloads\.html)/g, `$1${base}$2`)
    },
    closeBundle() {
      const copy = (source, dest) => {
        for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
          if (entry.name === '.DS_Store') continue
          const from = path.join(source, entry.name)
          const to = path.join(dest, entry.name)
          if (entry.isDirectory()) {
            fs.mkdirSync(to, { recursive: true })
            copy(from, to)
          } else if (!fs.existsSync(to)) {
            if (/\.(html|css|js)$/i.test(entry.name)) fs.writeFileSync(to, rebase(fs.readFileSync(from, 'utf8')))
            else fs.copyFileSync(from, to)
          }
        }
      }
      for (const dir of ['meworksv2a', 'userfile', 'U']) {
        fs.mkdirSync(path.join('dist', dir), { recursive: true })
        copy(dir, path.join('dist', dir))
      }
      fs.writeFileSync(path.join('dist', '_downloads.html'), rebase(fs.readFileSync('_downloads.html', 'utf8')))
      const sourceHtml = fs.readFileSync(path.join('dist', 'index.html'), 'utf8')
      const homeHtml = renderSeo(sourceHtml, seoEntries[0])
      fs.writeFileSync(path.join('dist', 'index.html'), homeHtml)

      for (const entry of seoEntries.slice(1)) {
        const routeDirectory = path.join('dist', entry.path.replace(/^\//, ''))
        fs.mkdirSync(routeDirectory, { recursive: true })
        fs.writeFileSync(path.join(routeDirectory, 'index.html'), renderSeo(sourceHtml, entry))
      }

      fs.writeFileSync(path.join('dist', '404.html'), homeHtml)
    },
  }
}

export default defineConfig({
  base: process.env.SITE_BASE || '/',
  plugins: [githubPagesAssets(), legacyHtmlPassthrough(), vue()],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(process.cwd(), 'index.html'),
        latestNews: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220102.html'),
        basicScience: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220704.html'),
        brainTraining: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220705.html'),
        featuredWorks: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220706.html'),
        famousPeople: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220707.html'),
        everydayKnowledge: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220708.html'),
        oldFarmer: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220709.html'),
        finance: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=220710.html'),
        oldFarmerHistory: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=221276.html'),
        oldFarmerNobel: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=221277.html'),
        oldFarmerBelief: path.resolve(process.cwd(), 'meworksv2a/meworks/page1.aspx﹖no=221278.html'),
      },
    },
  },
  server: {
    port: 5173,
  },
})
