import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

const PROJECT_ROOT = process.cwd()
const MIRROR_PREFIX = '/sqsp-assets'
const MIRROR_ROOT = path.join(PROJECT_ROOT, 'public', MIRROR_PREFIX.slice(1))
const SCAN_DIRS = [
  path.join(PROJECT_ROOT, 'src'),
  path.join(PROJECT_ROOT, 'public', 'site-pages'),
  path.join(PROJECT_ROOT, 'public', 'sqsp-assets'),
]
const TEXT_EXTENSIONS = new Set(['.html', '.js', '.jsx', '.ts', '.tsx', '.css', '.json', '.md'])
const URL_REGEX = /(?:https?:)?\/\/[A-Za-z0-9.-]+(?:squarespace(?:-cdn)?\.com|sqspcdn\.com)[^"'`\s<>)]+/gi
const SQUARESPACE_IMAGE_HOST = 'images.squarespace-cdn.com'
const FETCH_TIMEOUT_MS = 15000
const DOWNLOAD_CONCURRENCY = 8

const isTargetHost = (hostname) =>
  hostname.endsWith('squarespace.com') || hostname.endsWith('squarespace-cdn.com') || hostname.endsWith('sqspcdn.com')

const ensureUrl = (rawUrl) => {
  const absolute = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl
  try {
    const parsed = new URL(absolute)
    if (!isTargetHost(parsed.hostname)) return null
    if (parsed.hostname === SQUARESPACE_IMAGE_HOST) {
      parsed.search = ''
      parsed.hash = ''
    }
    return parsed
  } catch {
    return null
  }
}

const extensionFromContentType = (contentType = '') => {
  const normalized = contentType.toLowerCase().split(';')[0].trim()
  switch (normalized) {
    case 'application/javascript':
    case 'text/javascript':
      return '.js'
    case 'text/css':
      return '.css'
    case 'text/html':
      return '.html'
    case 'application/json':
      return '.json'
    case 'image/png':
      return '.png'
    case 'image/jpeg':
      return '.jpg'
    case 'image/webp':
      return '.webp'
    case 'image/gif':
      return '.gif'
    case 'image/svg+xml':
      return '.svg'
    case 'image/x-icon':
      return '.ico'
    case 'font/woff2':
      return '.woff2'
    case 'font/woff':
      return '.woff'
    default:
      return ''
  }
}

const buildLocalPath = (url, contentType = '') => {
  let pathname = url.pathname || '/'
  if (pathname.endsWith('/')) pathname = `${pathname}index`

  let ext = path.posix.extname(pathname)
  let basePath = pathname

  const queryHash =
    url.search && url.hostname !== SQUARESPACE_IMAGE_HOST
      ? createHash('sha1').update(url.search).digest('hex').slice(0, 10)
      : ''

  if (!ext) {
    const inferred = extensionFromContentType(contentType)
    if (inferred) {
      ext = inferred
      basePath = `${basePath}${inferred}`
    }
  }

  if (queryHash) {
    if (ext) {
      basePath = `${basePath.slice(0, -ext.length)}__${queryHash}${ext}`
    } else {
      basePath = `${basePath}__${queryHash}`
    }
  }

  return `${MIRROR_PREFIX}/${url.hostname}${basePath}`
}

const walk = async (dir, out = []) => {
  let entries = []
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return out
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      await walk(fullPath, out)
      continue
    }

    if (TEXT_EXTENSIONS.has(path.extname(entry.name))) {
      out.push(fullPath)
    }
  }

  return out
}

const collectMatchesByFile = async (files) => {
  const byFile = new Map()
  const allCanonical = new Map()

  for (const filePath of files) {
    const text = await fs.readFile(filePath, 'utf8')
    const rawMatches = Array.from(text.matchAll(URL_REGEX)).map((m) => m[0])
    if (!rawMatches.length) continue

    const uniqueRaw = [...new Set(rawMatches)]
    const localEntries = []

    for (const raw of uniqueRaw) {
      const parsed = ensureUrl(raw)
      if (!parsed) continue
      const canonical = parsed.toString()
      allCanonical.set(canonical, parsed)
      localEntries.push({ raw, canonical })
    }

    if (localEntries.length) {
      byFile.set(filePath, localEntries)
    }
  }

  return { byFile, allCanonical }
}

const fetchWithTimeout = async (url) => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    return await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (Codex Squarespace Asset Mirror)',
        accept: '*/*',
      },
    })
  } finally {
    clearTimeout(timeout)
  }
}

const createDecodedAlias = async (localPath) => {
  if (!localPath.includes('%')) return

  const relativeInsideMirror = localPath.startsWith(`${MIRROR_PREFIX}/`)
    ? localPath.slice(`${MIRROR_PREFIX}/`.length)
    : localPath.replace(/^\/+/, '')

  const decodedRelative = relativeInsideMirror
    .split('/')
    .map((segment) => {
      try {
        return decodeURIComponent(segment)
      } catch {
        return segment
      }
    })
    .join('/')

  if (decodedRelative === relativeInsideMirror) return

  const sourceAbsolutePath = path.join(PROJECT_ROOT, 'public', localPath.slice(1))
  const targetAbsolutePath = path.join(MIRROR_ROOT, decodedRelative)
  if (sourceAbsolutePath === targetAbsolutePath) return

  try {
    await fs.access(targetAbsolutePath)
    return
  } catch {
    // missing alias, create below
  }

  await fs.mkdir(path.dirname(targetAbsolutePath), { recursive: true })
  await fs.copyFile(sourceAbsolutePath, targetAbsolutePath)
}

const downloadMirrors = async (canonicalMap) => {
  const canonicalToLocal = new Map()
  const failures = []
  const queue = [...canonicalMap.entries()]
  let completed = 0

  const worker = async () => {
    while (queue.length) {
      const item = queue.shift()
      if (!item) return
      const [canonical, parsed] = item

      let localPath = buildLocalPath(parsed)
      const absolutePath = path.join(PROJECT_ROOT, 'public', localPath.slice(1))

      try {
        await fs.access(absolutePath)
        canonicalToLocal.set(canonical, localPath)
        await createDecodedAlias(localPath)
      } catch {
        try {
          const response = await fetchWithTimeout(canonical)
          if (!response.ok) {
            failures.push({ canonical, status: response.status })
            completed += 1
            continue
          }

          const contentType = response.headers.get('content-type') || ''
          localPath = buildLocalPath(parsed, contentType)
          const finalAbsolutePath = path.join(PROJECT_ROOT, 'public', localPath.slice(1))

          await fs.mkdir(path.dirname(finalAbsolutePath), { recursive: true })
          const buffer = Buffer.from(await response.arrayBuffer())
          await fs.writeFile(finalAbsolutePath, buffer)
          canonicalToLocal.set(canonical, localPath)
          await createDecodedAlias(localPath)
        } catch (error) {
          const status = error?.name === 'AbortError' ? `timeout>${FETCH_TIMEOUT_MS}ms` : error.message
          failures.push({ canonical, status })
        }
      }

      completed += 1
      if (completed % 25 === 0 || completed === canonicalMap.size) {
        console.log(`[localize-sqsp] Download progress: ${completed}/${canonicalMap.size}`)
      }
    }
  }

  const concurrency = Math.max(1, Math.min(DOWNLOAD_CONCURRENCY, queue.length))
  await Promise.all(Array.from({ length: concurrency }, () => worker()))

  return { canonicalToLocal, failures }
}

const rewriteFiles = async (byFile, canonicalToLocal) => {
  let changedFiles = 0

  for (const [filePath, entries] of byFile.entries()) {
    let text = await fs.readFile(filePath, 'utf8')
    const original = text

    const uniqueRawToLocal = new Map()
    for (const { raw, canonical } of entries) {
      const local = canonicalToLocal.get(canonical)
      if (!local) continue
      uniqueRawToLocal.set(raw, local)
    }

    const sorted = [...uniqueRawToLocal.entries()].sort((a, b) => b[0].length - a[0].length)
    for (const [raw, local] of sorted) {
      text = text.split(raw).join(local)
      const escapedRaw = raw.replaceAll('/', '\\/')
      const escapedLocal = local.replaceAll('/', '\\/')
      text = text.split(escapedRaw).join(escapedLocal)
    }

    if (text !== original) {
      await fs.writeFile(filePath, text, 'utf8')
      changedFiles += 1
    }
  }

  return changedFiles
}

const main = async () => {
  const files = (await Promise.all(SCAN_DIRS.map((dir) => walk(dir)))).flat()
  const { byFile, allCanonical } = await collectMatchesByFile(files)

  if (!allCanonical.size) {
    console.log('[localize-sqsp] No Squarespace URLs found')
    return
  }

  console.log(`[localize-sqsp] Files scanned: ${files.length}`)
  console.log(`[localize-sqsp] Files containing Squarespace URLs: ${byFile.size}`)
  console.log(`[localize-sqsp] Unique canonical URLs: ${allCanonical.size}`)

  await fs.mkdir(MIRROR_ROOT, { recursive: true })
  const { canonicalToLocal, failures } = await downloadMirrors(allCanonical)

  const changedFiles = await rewriteFiles(byFile, canonicalToLocal)

  console.log(`[localize-sqsp] Mirrors downloaded/resolved: ${canonicalToLocal.size}`)
  console.log(`[localize-sqsp] Files rewritten: ${changedFiles}`)

  if (failures.length) {
    console.log(`[localize-sqsp] Failed downloads: ${failures.length}`)
    failures.slice(0, 20).forEach(({ canonical, status }) => {
      console.log(`  - ${status} :: ${canonical}`)
    })
  }
}

main().catch((error) => {
  console.error('[localize-sqsp] Failed:', error)
  process.exitCode = 1
})
