import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { defineConfig, transformWithOxc } from 'vite'
import react from '@vitejs/plugin-react'
import {
  SITE_NAME, SHARE_IMAGE, SHARE_ALT, PAGE_META, NOT_FOUND_META, PERSON_SCHEMA, absoluteUrl,
} from './src/content/seo.js'

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const headFor = (page) => {
  const tags = [`<title>${escape(page.title)}</title>`]
  if (page.description) tags.push(`<meta name="description" content="${escape(page.description)}" />`)
  if (page.noindex) {
    tags.push('<meta name="robots" content="noindex, nofollow" />')
    return tags.join('\n    ')
  }
  const url = absoluteUrl(page.path)
  tags.push(
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escape(SITE_NAME)}" />`,
    `<meta property="og:title" content="${escape(page.title)}" />`,
    `<meta property="og:description" content="${escape(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    '<meta property="og:locale" content="en_ZA" />',
    `<meta property="og:image" content="${absoluteUrl(page.image ?? SHARE_IMAGE)}" />`,
    `<meta property="og:image:secure_url" content="${absoluteUrl(page.image ?? SHARE_IMAGE)}" />`,
    '<meta property="og:image:type" content="image/jpeg" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${escape(SHARE_ALT)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escape(page.title)}" />`,
    `<meta name="twitter:description" content="${escape(page.description)}" />`,
    `<meta name="twitter:image" content="${absoluteUrl(page.image ?? SHARE_IMAGE)}" />`,
    `<meta name="twitter:image:alt" content="${escape(SHARE_ALT)}" />`,
  )
  if (page.path === '/') tags.push(`<script type="application/ld+json">${JSON.stringify(PERSON_SCHEMA)}</script>`)
  return tags.join('\n    ')
}

const headerCsp = () => JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8'))
  .hosting.headers.flatMap(h => h.headers).find(h => h.key === 'Content-Security-Policy').value

const directive = (csp, name) => csp.split(';').map(d => d.trim()).find(d => d.startsWith(`${name} `)) ?? ''

// The CSP in firebase.json allows the inline theme script and style by hash, so any edit to them must update the hash there too.
const checkInlineBlocks = (html, csp) => {
  for (const [tag, list] of [['script', 'script-src'], ['style', 'style-src-elem']]) {
    for (const [, body] of html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))) {
      const hash = `'sha256-${createHash('sha256').update(body).digest('base64')}'`
      if (!directive(csp, list).includes(hash)) throw new Error(`Inline ${tag} changed: put ${hash} in ${list} in firebase.json`)
    }
  }
}

// Google sign-in needs this, and only /admin signs in. /admin is served from 404.html, which keeps the header's wider policy.
const ADMIN_ONLY = ['https://apis.google.com']
// Every server a public page talks to. A new one must be added here, or the browser blocks the request.
const PUBLIC_CONNECT = [
  "'self'",
  // The CV's layout engine unpacks itself from a data: address, which never leaves the browser.
  'data:',
  'https://firestore.googleapis.com',
  'https://firebaseappcheck.googleapis.com',
  'https://content-firebaseappcheck.googleapis.com',
  'https://firebasestorage.googleapis.com',
  'https://europe-west1-francois-portfolio.cloudfunctions.net',
  'https://www.google.com/recaptcha/',
  'https://avatars.githubusercontent.com',
]

// A second, tighter policy for the public pages. A browser obeys both, so this one can only take away.
const publicCspTag = (csp) => {
  const scripts = directive(csp, 'script-src').split(/\s+/).filter(v => !ADMIN_ONLY.includes(v)).join(' ')
  return `<meta http-equiv="Content-Security-Policy" content="${scripts}; connect-src ${PUBLIC_CONNECT.join(' ')}" />`
}

// The text font is fetched with the page, not after the stylesheet, so the first words do not change shape.
const fontPreload = (bundle) => {
  const font = Object.keys(bundle).find(f => /ibm-plex-sans-latin-wght-normal-[\w-]+\.woff2$/.test(f))
  return font ? `<link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin />` : ''
}

// The page's data comes from these servers, so the connections open while the scripts are still loading.
const DATA_ORIGINS = ['https://firestore.googleapis.com', 'https://content-firebaseappcheck.googleapis.com']
// reCAPTCHA runs before any data is read. Its scripts load without the crossorigin flag, so their connections must too.
const SCRIPT_ORIGINS = ['https://www.google.com', 'https://www.gstatic.com']

// The database code is asked for right after the first paint, so it is downloaded alongside the main script.
const dataPreloads = (bundle) => {
  const chunks = Object.values(bundle).filter(c => c.type === 'chunk')
  const reads = chunks.find(c => c.facadeModuleId?.replace(/\\/g, '/').endsWith('/src/firebase/firestore.js'))
  const files = reads ? [reads.fileName, ...reads.imports.filter(f => !bundle[f]?.isEntry)] : []
  return [
    ...DATA_ORIGINS.map(o => `<link rel="preconnect" href="${o}" crossorigin />`),
    ...SCRIPT_ORIGINS.map(o => `<link rel="preconnect" href="${o}" />`),
    ...files.map(f => `<link rel="modulepreload" href="/${f}" crossorigin />`),
  ].join('\n    ')
}

// One HTML file per page with its own head, plus the sitemap and robots.txt.
const seoPages = () => ({
  name: 'seo-pages',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    // LF everywhere, so a Windows checkout builds the same bytes (and script hash) as CI.
    const shell = bundle['index.html'].source.replace(/\r\n/g, '\n')
    const csp = headerCsp()
    checkInlineBlocks(shell, csp)
    const stripped = shell
      .replace(/\s*<title>[\s\S]*?<\/title>/, '')
      .replace(/\s*<meta name="description"[^>]*>/, '')
      .replace('</head>', `  ${fontPreload(bundle)}\n    ${dataPreloads(bundle)}\n  </head>`)
    const charset = '<meta charset="utf-8" />'
    if (!stripped.includes(charset)) throw new Error('index.html must keep its charset tag: the public security policy goes right after it')
    // The policy tag must come before any script. The 404 page is left out because /admin is served from it.
    const render = (page) => (page === NOT_FOUND_META ? stripped : stripped.replace(charset, `${charset}\n    ${publicCspTag(csp)}`))
      .replace('</head>', `  ${headFor(page)}\n  </head>`)

    for (const page of [...PAGE_META, NOT_FOUND_META]) {
      if (page.file === 'index.html') bundle['index.html'].source = render(page)
      else this.emitFile({ type: 'asset', fileName: page.file, source: render(page) })
    }

    const lastmod = new Date().toISOString().slice(0, 10)
    const urls = PAGE_META.map(p => `  <url><loc>${absoluteUrl(p.path)}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    })

    // Nothing is disallowed: listing a private path here would only advertise it.
    this.emitFile({
      type: 'asset',
      fileName: 'robots.txt',
      source: `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`,
    })
  },
})

export default defineConfig({
  plugins: [
    seoPages(),
    {
      name: 'treat-js-files-as-jsx',
      enforce: 'pre',
      async transform(code, id) {
        if (!id.match(/src\/.*\.js$/)) return null
        return transformWithOxc(code, id, { lang: 'jsx', jsx: { runtime: 'automatic' } })
      },
    },
    react(),
  ],
  envPrefix: ['FIREBASE_', 'ADMIN_'],
  build: {
    // Sounds stay as their own files, so they load after the page and never ride inside the first script.
    assetsInlineLimit: (file) => (file.endsWith('.mp3') ? false : undefined),
  },
  server: {
    port: 3000,
    open: false,
  },
  preview: {
    port: 3000,
  },
  optimizeDeps: {
    rolldownOptions: {
      moduleTypes: { '.js': 'jsx' },
    },
  },
})
