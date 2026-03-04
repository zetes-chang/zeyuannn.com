import { useEffect, useRef, useState } from 'react'
import { localProjectPaths } from '../projectData'

const SQUARESPACE_CDN = 'images.squarespace-cdn.com'
const LOCAL_RASTER_EXT = /\.(png|jpe?g)$/i
const SQUARESPACE_WIDTHS = [320, 480, 640, 768, 960, 1200, 1600, 2000]
const REMOVED_LEGACY_PATHS = new Set(['/citi-cross-platform-unification', '/ux-strategy'])

const normalizePath = (pathname) => pathname.replace(/\/+$/, '') || '/'
const isAbsoluteUrl = (value) => /^[a-z][a-z\d+\-.]*:/i.test(value)
const isSpecialHref = (value) =>
  value.startsWith('#') ||
  value.startsWith('mailto:') ||
  value.startsWith('tel:') ||
  value.startsWith('javascript:') ||
  value.startsWith('data:')
const toPathHref = (url) => `${url.pathname}${url.search}${url.hash}`
const toLegacySlug = (path) => path.replace(/^\/+/, '') || 'home'
const normalizeLegacyRoute = (path) => {
  const normalized = normalizePath(path)
  if (normalized === '/microgame') return '/interring'
  if (normalized === '/tapsonics') return '/tapsonic'
  if (normalized === '/emotep') return '/emotech'
  if (normalized === '/emotutor') return '/emotech'
  return normalized
}
const toLegacySourceSlug = (slug) => {
  if (slug === 'interring') return 'microgame'
  if (slug === 'tapsonic') return 'tapsonics'
  if (slug === 'emotech') return 'emotutor'
  return slug
}
const toNormalizedHrefPath = (value) => {
  if (!value) return null
  try {
    return normalizePath(new URL(value, window.location.origin).pathname)
  } catch {
    return null
  }
}
const remapSitePagesPath = (pathname) =>
  pathname.startsWith('/site-pages/') ? normalizePath(pathname.replace('/site-pages', '')) : normalizePath(pathname)

const buildSquarespaceSrcSet = (src) =>
  SQUARESPACE_WIDTHS.map((width) => {
    const separator = src.includes('?') ? '&' : '?'
    return `${src}${separator}format=${width}w ${width}w`
  }).join(', ')

const buildSwapRateSvgDataUri = () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="520" viewBox="0 0 1200 520">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f1c3f"/>
          <stop offset="100%" stop-color="#1e356c"/>
        </linearGradient>
        <linearGradient id="fixedLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#93c5fd"/>
          <stop offset="100%" stop-color="#60a5fa"/>
        </linearGradient>
        <linearGradient id="floatLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#f9a8d4"/>
          <stop offset="100%" stop-color="#fda4af"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1200" height="520" rx="28" fill="url(#bg)"/>
      <g opacity="0.18" stroke="#e2e8f0" stroke-width="1">
        <line x1="96" y1="390" x2="1104" y2="390"/>
        <line x1="96" y1="320" x2="1104" y2="320"/>
        <line x1="96" y1="250" x2="1104" y2="250"/>
        <line x1="96" y1="180" x2="1104" y2="180"/>
      </g>
      <g stroke="#e2e8f0" stroke-width="2" opacity="0.5">
        <line x1="96" y1="110" x2="96" y2="390"/>
        <line x1="96" y1="390" x2="1104" y2="390"/>
      </g>
      <line x1="120" y1="220" x2="1080" y2="220" stroke="url(#fixedLine)" stroke-width="8" stroke-linecap="round"/>
      <polyline points="120,320 260,298 390,330 520,272 650,302 780,246 910,278 1040,222"
        fill="none" stroke="url(#floatLine)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="245" cy="220" r="7" fill="#bfdbfe"/>
      <circle cx="585" cy="220" r="7" fill="#bfdbfe"/>
      <circle cx="925" cy="220" r="7" fill="#bfdbfe"/>
      <circle cx="260" cy="298" r="7" fill="#fbcfe8"/>
      <circle cx="520" cy="272" r="7" fill="#fbcfe8"/>
      <circle cx="780" cy="246" r="7" fill="#fbcfe8"/>
      <text x="120" y="86" fill="#f8fafc" font-size="36" font-family="Ubuntu, sans-serif" font-weight="700">Fixed vs. Floating Swap Payment Pattern</text>
      <rect x="120" y="418" width="24" height="12" rx="6" fill="#60a5fa"/>
      <text x="154" y="430" fill="#dbeafe" font-size="24" font-family="Ubuntu, sans-serif">Fixed rate payment stays stable over time</text>
      <rect x="120" y="454" width="24" height="12" rx="6" fill="#fda4af"/>
      <text x="154" y="466" fill="#fecdd3" font-size="24" font-family="Ubuntu, sans-serif">Floating rate payment moves with market benchmark</text>
      <text x="114" y="410" fill="#cbd5e1" font-size="20" font-family="Ubuntu, sans-serif">Lower</text>
      <text x="100" y="138" fill="#cbd5e1" font-size="20" font-family="Ubuntu, sans-serif">Higher</text>
      <text x="1044" y="416" fill="#cbd5e1" font-size="20" font-family="Ubuntu, sans-serif">Time</text>
    </svg>
  `.trim()

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const toLocalWebpPath = (value) => {
  if (!value || !value.startsWith('/site-pages/')) return null
  const [pathname, query = ''] = value.split('?')
  if (!LOCAL_RASTER_EXT.test(pathname)) return null
  const webpPath = pathname.replace(LOCAL_RASTER_EXT, '.webp')
  return query ? `${webpPath}?${query}` : webpPath
}

export default function LegacyProjectContent({ path }) {
  const [html, setHtml] = useState('')
  const contentRef = useRef(null)
  const normalizedPath = normalizeLegacyRoute(path)
  const isChartingPage = normalizedPath === '/charting-3'
  const isHedgingPage = normalizedPath === '/hedging-asset-loan-origination'
  const isSiriPage = normalizedPath === '/siri'
  const isWordsPage = normalizedPath === '/words-matters'
  const isFadedPage = normalizedPath === '/faded'
  const isBmwPage = normalizedPath === '/bmw'
  const isEmotechPage = normalizedPath === '/emotech'
  const isInterringPage = normalizedPath === '/interring'
  const isTapsonicPage = normalizedPath === '/tapsonic'

  useEffect(() => {
    let cancelled = false
    const slug = toLegacySlug(normalizedPath)
    const sourceSlug = toLegacySourceSlug(slug)
    const sourcePath = `/site-pages/${sourceSlug}/index.html`
    const sourceBase = new URL(`/site-pages/${sourceSlug}/`, window.location.origin)

    fetch(sourcePath)
      .then((res) => {
        if (!res.ok) throw new Error(`Missing source for ${path}`)
        return res.text()
      })
      .then((text) => {
        if (cancelled) return

        const doc = new DOMParser().parseFromString(text, 'text/html')
        const mainContent = doc.querySelector('#page .main-content') || doc.querySelector('.main-content')
        if (!mainContent) {
          setHtml(
            `<div class="legacy-missing"><h2>Page Source Missing</h2><p>Could not parse page source at <code>${sourcePath}</code>. Check that this file exists and includes <code>.main-content</code>.</p></div>`
          )
          return
        }

        mainContent.querySelectorAll('script').forEach((node) => node.remove())
        mainContent.querySelectorAll('.sqs-block-horizontalrule, hr').forEach((node) => node.remove())

        mainContent.querySelectorAll('a[href]').forEach((anchor) => {
          const path = toNormalizedHrefPath(anchor.getAttribute('href'))
          if (!path || !REMOVED_LEGACY_PATHS.has(path)) return

          const menuEntry = anchor.closest('li.page-collection, li.mobile-folder, li.folder-collection')
          if (menuEntry) {
            menuEntry.remove()
            return
          }

          anchor.remove()
        })

        mainContent.querySelectorAll('li.mobile-folder, li.folder-collection').forEach((folder) => {
          const hasProjectLinks = folder.querySelector('li.page-collection a[href]')
          if (!hasProjectLinks) folder.remove()
        })

        const normalizeInlineText = (node) => {
          if (node.closest('.code-block, .sqs-code-container, pre, code')) return

          node.querySelectorAll('br').forEach((br) => br.replaceWith(' '))

          const walker = doc.createTreeWalker(node, NodeFilter.SHOW_TEXT)
          const textNodes = []
          while (walker.nextNode()) {
            textNodes.push(walker.currentNode)
          }

          textNodes.forEach((textNode) => {
            textNode.textContent = (textNode.textContent || '').replace(/\s+/g, ' ')
          })

          if (textNodes.length) {
            const first = textNodes[0]
            const last = textNodes[textNodes.length - 1]
            first.textContent = (first.textContent || '').replace(/^\s+/, '')
            last.textContent = (last.textContent || '').replace(/\s+$/, '')
          }

          node.style.removeProperty('white-space')
          node.style.removeProperty('max-width')
          node.style.removeProperty('width')
        }

        mainContent.querySelectorAll('p').forEach((node) => {
          normalizeInlineText(node)
          const textContent = (node.textContent || '').trim()
          if (!textContent && !node.querySelector('img, video, iframe, br')) {
            node.remove()
            return
          }
          if (/^[_\-—–]{6,}$/.test(textContent)) node.remove()
        })

        mainContent.querySelectorAll('li, blockquote, figcaption').forEach((node) => {
          normalizeInlineText(node)
        })

        mainContent.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((node) => {
          normalizeInlineText(node)

          const textNodes = Array.from(node.childNodes).filter(
            (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()
          )
          const target = textNodes.at(-1)
          if (!target) return
          target.textContent = (target.textContent || '').replace(/\s*[—–-]+\s*$/, '')

          const normalizedHeading = (node.textContent || '').replace(/\s+/g, ' ').trim()
          if (normalizedHeading) {
            node.textContent = normalizedHeading.replace(/\s*[—–-]+\s*$/, '')
          }

          const headingText = (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
          const isMetaLabel =
            /^(my role|role|team|my team|timeline|duration|client|tools?)\b/.test(headingText) &&
            headingText.length <= 40
          if (isMetaLabel) node.classList.add('legacy-meta-label')

          if (headingText.includes('case study')) {
            node.classList.add('legacy-case-heading')
          }
        })

        mainContent.querySelectorAll('.sqs-video-wrapper[data-html]').forEach((node) => {
          const embedded = node.getAttribute('data-html')
          if (embedded) node.innerHTML = embedded
        })

        mainContent
          .querySelectorAll('.sqs-block-content, .sqs-html-content, .sqs-layout .col')
          .forEach((node) => {
            node.style.removeProperty('max-width')
            node.style.removeProperty('width')
            node.style.removeProperty('min-width')
          })

        const rewriteAssetUrl = (value) => {
          if (!value || isSpecialHref(value)) return value
          if (value.startsWith('//')) return value
          if (value.startsWith('/')) {
            if (value.startsWith('/site-pages/')) return value
            if (value.startsWith(`/${sourceSlug}/`)) return `/site-pages${value}`
            return value
          }
          if (isAbsoluteUrl(value)) return value
          const resolved = new URL(value, sourceBase)
          return toPathHref(resolved)
        }

        if (slug === 'bmw') {
          const normalizeHeadingText = (value) =>
            (value || '')
              .replace(/\s*[—–-]+\s*$/, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()

          const heroHeading = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) => {
            const headingText = normalizeHeadingText(node.textContent)
            return headingText.startsWith('bmw') && headingText.includes('ignite for future mobility')
          })
          if (heroHeading) {
            heroHeading.classList.add('bmw-hero-title')
            const heroRow = heroHeading.closest('.sqs-row')
            if (heroRow) heroRow.classList.add('bmw-hero-row')
          }

          const heroLogoImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('bmw+group+romania_logo_2021-10-18.png')
          })
          const heroLogoBlock = heroLogoImage?.closest('.sqs-block-image')
          if (heroLogoBlock) heroLogoBlock.classList.add('bmw-hero-logo')

          const introCopy = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()
              .startsWith('the bmw tech office china')
          )
          if (introCopy) introCopy.classList.add('bmw-full-width-copy')

          const startupLinks = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()
              .startsWith('bmw startup garage program')
          )
          if (startupLinks) startupLinks.classList.add('bmw-full-width-copy', 'bmw-startup-links')

          const summaryHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find(
            (node) => normalizeHeadingText(node.textContent) === 'summary'
          )
          if (summaryHeading) {
            summaryHeading.textContent = 'Summary'
            summaryHeading.classList.add('bmw-summary-heading')
          }

          const summaryCopy = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()
              .startsWith('in such a versatile team during my six month intership at bmw tech office china')
          )
          if (summaryCopy) summaryCopy.classList.add('bmw-summary-copy')

          const summaryChartImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('frame+4.jpg')
          })
          const summaryChartBlock = summaryChartImage?.closest('.sqs-block-image')
          if (summaryChartBlock) summaryChartBlock.classList.add('bmw-summary-chart')

          if (summaryCopy && summaryChartBlock && !mainContent.querySelector('.bmw-summary-split')) {
            const summaryCopyBlock = summaryCopy.closest('.sqs-block')
            const summaryChartRootBlock = summaryChartBlock.closest('.sqs-block')
            const sharedParent =
              summaryCopyBlock &&
              summaryChartRootBlock &&
              summaryCopyBlock.parentElement === summaryChartRootBlock.parentElement
                ? summaryCopyBlock.parentElement
                : null

            if (sharedParent) {
              const summarySplit = doc.createElement('div')
              summarySplit.className = 'bmw-summary-split'

              const summaryTextCol = doc.createElement('div')
              summaryTextCol.className = 'bmw-summary-split-text'

              const summaryMediaCol = doc.createElement('div')
              summaryMediaCol.className = 'bmw-summary-split-media'

              sharedParent.insertBefore(summarySplit, summaryCopyBlock)
              summaryTextCol.appendChild(summaryCopyBlock)
              summaryMediaCol.appendChild(summaryChartRootBlock)
              summarySplit.appendChild(summaryTextCol)
              summarySplit.appendChild(summaryMediaCol)
            }
          }

          const industryHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) => {
            const headingText = normalizeHeadingText(node.textContent)
            return headingText === 'industry insigts' || headingText === 'industry insights'
          })
          if (industryHeading) {
            industryHeading.textContent = 'Industry Insights'
            industryHeading.classList.add('bmw-industry-heading')
          }

          const industryCopy = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith('due to the nda')
          )
          if (industryCopy) industryCopy.classList.add('bmw-full-width-copy', 'bmw-industry-copy')

          const industryIconImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('layer+1.png')
          })
          const industryIconBlock = industryIconImage?.closest('.sqs-block-image')
          if (industryIconBlock) industryIconBlock.classList.add('bmw-industry-icon')

          const educationHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            normalizeHeadingText(node.textContent).includes('14th five-year plan implication on automobile industry')
          )
          if (educationHeading) educationHeading.classList.add('bmw-education-heading')

          const educationNote = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()
              .includes('view more in our editional report')
          )
          if (educationNote) educationNote.classList.add('bmw-full-width-copy', 'bmw-education-note')

          const gameIconImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('game-center-isometric-illustration')
          })
          const gameIconBlock = gameIconImage?.closest('.sqs-block-image')
          if (gameIconBlock) gameIconBlock.classList.add('bmw-game-icon')

          const gameHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            normalizeHeadingText(node.textContent).includes('china game market overview, present and outlook')
          )
          if (gameHeading) gameHeading.classList.add('bmw-game-heading')
        }

        if (slug === 'charting-3') {
          const frameDividerPattern =
            /1624104845620-3XYTKE7TXUOQCM8Y5KRM\/Frame%2B1\.jpg|1624104845620-3XYTKE7TXUOQCM8Y5KRM\/Frame\+1\.jpg/i
          const markerText = 'example charts visualization and analysis samples in charting 3.0'

          const markerNode = Array.from(mainContent.querySelectorAll('p, h1, h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes(markerText)
          )
          const markerBlock = markerNode?.closest('.sqs-block')

          let sourceBlock = markerBlock?.previousElementSibling || null
          while (sourceBlock && !sourceBlock.querySelector('img')) {
            sourceBlock = sourceBlock.previousElementSibling
          }

          if (sourceBlock) {
            const urls = Array.from(sourceBlock.querySelectorAll('img'))
              .map(
                (img) =>
                  img.getAttribute('data-src') ||
                  img.getAttribute('data-image') ||
                  img.getAttribute('data-original') ||
                  img.getAttribute('src')
              )
              .filter((url) => url && !frameDividerPattern.test(url))
              .map((url) => rewriteAssetUrl(url))

            const uniqueUrls = Array.from(new Set(urls))
            if (uniqueUrls.length > 1) {
              const carousel = doc.createElement('div')
              carousel.className = 'charting-carousel'
              carousel.setAttribute('role', 'region')
              carousel.setAttribute('aria-label', 'Charting 3.0 examples carousel')

              const track = doc.createElement('div')
              track.className = 'charting-carousel-track'
              track.setAttribute('aria-live', 'off')

              const looped = [...uniqueUrls, ...uniqueUrls]
              looped.forEach((url, idx) => {
                const item = doc.createElement('figure')
                item.className = 'charting-carousel-item'

                const image = doc.createElement('img')
                image.setAttribute('src', url)
                image.setAttribute('alt', `Charting 3.0 example ${idx % uniqueUrls.length + 1}`)
                image.setAttribute('loading', 'lazy')
                image.setAttribute('decoding', 'async')

                item.appendChild(image)
                track.appendChild(item)
              })

              carousel.appendChild(track)
              sourceBlock.classList.add('charting-carousel-block')
              sourceBlock.innerHTML = ''
              sourceBlock.appendChild(carousel)
            }
          }

          mainContent.querySelectorAll('img').forEach((img) => {
            const srcCandidate = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`
            if (!frameDividerPattern.test(srcCandidate)) return
            const block = img.closest('.sqs-block')
            if (block) {
              block.remove()
            } else {
              img.remove()
            }
          })

          mainContent.querySelectorAll('[style*="white-space:pre-wrap"]').forEach((node) => {
            node.classList.add('charting-full-width-text')
            node.style.removeProperty('max-width')
            node.style.setProperty('width', '100%')
          })

          const chartingMainHeading = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            (node.textContent || '').toLowerCase().includes('charting 3.0:')
          )
          if (chartingMainHeading) {
            chartingMainHeading.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
            chartingMainHeading.textContent = (chartingMainHeading.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
            chartingMainHeading.classList.add('charting-main-title', 'charting-full-width-text')
          }

          const chartingOverviewHeading = Array.from(mainContent.querySelectorAll('h1, h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes('challenge overview')
          )
          if (chartingOverviewHeading) {
            chartingOverviewHeading.textContent = 'Challenge overview'
            chartingOverviewHeading.classList.add('charting-left-heading')
            chartingOverviewHeading.style.removeProperty('text-align')
          }
        }

        if (slug === 'hedging-asset-loan-origination') {
          mainContent.querySelectorAll('p, li, blockquote, figcaption, h1, h2, h3, h4, h5, h6').forEach((node) => {
            normalizeInlineText(node)
          })

          const haloMainTitle = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            (node.textContent || '').toLowerCase().includes('hedging asset loan origination:')
          )
          if (haloMainTitle) {
            haloMainTitle.textContent =
              'Hedging Asset Loan Origination: Streamlining FX Portfolio Hedging to Eliminate Manual Effort'
            haloMainTitle.classList.add('halo-main-title')
          }

          const appearanceCaption = Array.from(mainContent.querySelectorAll('.image-caption p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('apprenance of hedging asset and loan origination tool')
          )
          if (appearanceCaption) {
            const imageBlock = appearanceCaption.closest('.sqs-block-image')
            if (imageBlock) imageBlock.classList.add('halo-tool-preview')
          }

          const roleHeading = Array.from(mainContent.querySelectorAll('h1, h2, h3, h4')).find((node) =>
            (node.textContent || '').toLowerCase().includes('my role')
          )
          if (roleHeading) {
            roleHeading.textContent = 'Role'
            roleHeading.classList.add('halo-meta-heading')
            const roleBody = roleHeading.parentElement?.querySelector('p')
            if (roleBody) {
              roleBody.textContent = 'UX research • Business analysis • Product design • Design systems • QA handoff'
              roleBody.classList.add('halo-meta-copy')
            }
          }

          const teamHeading = Array.from(mainContent.querySelectorAll('h1, h2, h3, h4')).find((node) =>
            (node.textContent || '').toLowerCase().includes('team')
          )
          if (teamHeading) {
            teamHeading.textContent = 'Team'
            teamHeading.classList.add('halo-meta-heading')
            const teamBody = teamHeading.parentElement?.querySelector('p')
            if (teamBody) {
              teamBody.textContent =
                '1 product designer • 2 business managers (London & New York) • 6 front-end engineers • 3 back-end engineers • 1 database engineer • 9-month delivery'
              teamBody.classList.add('halo-meta-copy')
            }
          }

          const roleTeamRow = roleHeading?.closest('.sqs-row') || teamHeading?.closest('.sqs-row')
          if (roleTeamRow) roleTeamRow.classList.add('halo-role-team-row')

          const swapHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes('understanding swap: fixed vs. floating loan rates')
          )
          if (swapHeading) {
            swapHeading.textContent = 'Understanding Swap: Fixed vs. Floating Loan Rates'
            swapHeading.classList.add('halo-left-heading')
            const swapBlock = swapHeading.closest('.sqs-block')
            if (swapBlock && !mainContent.querySelector('.halo-swap-visual')) {
              const visualBlock = doc.createElement('div')
              visualBlock.className = 'sqs-block html-block sqs-block-html halo-swap-visual-block'

              const content = doc.createElement('div')
              content.className = 'sqs-block-content'

              const figure = doc.createElement('figure')
              figure.className = 'halo-swap-visual'

              const image = doc.createElement('img')
              image.setAttribute('src', buildSwapRateSvgDataUri())
              image.setAttribute('alt', 'Fixed-rate and floating-rate loan swap comparison chart.')
              image.setAttribute('loading', 'lazy')
              image.setAttribute('decoding', 'async')

              const caption = doc.createElement('figcaption')
              caption.textContent = 'Fixed stays predictable; floating tracks benchmark market movement.'

              figure.appendChild(image)
              figure.appendChild(caption)
              content.appendChild(figure)
              visualBlock.appendChild(content)
              swapBlock.insertAdjacentElement('afterend', visualBlock)
            }
          }

          const problemHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes('problem:')
          )
          if (problemHeading) {
            problemHeading.textContent =
              'Problem: Excessive manual labor involved in the process, 9+ stakeholders and 2-day rates booking'
            problemHeading.classList.add('halo-left-heading')
          }

          const conciseProblemItems = [
            {
              match: '1.manual and time consuming process',
              text: '<strong>1. Manual and time-consuming process</strong> Booking still depends on spreadsheet handoffs and email confirmations, which slows execution and increases error risk.',
            },
            {
              match: '2. fragmented information display',
              text: '<strong>2. Fragmented information display</strong> Portfolio, pricing, and risk data live in separate tools, so users struggle to see a single source of truth.',
            },
            {
              match: '3. limited client control and visibility',
              text: '<strong>3. Limited client control and visibility</strong> Clients cannot directly track rate changes and hedge status in real time, creating unnecessary dependency on internal teams.',
            },
          ]

          const problemRow = Array.from(mainContent.querySelectorAll('.sqs-row')).find((row) => {
            const rowText = (row.textContent || '').toLowerCase()
            return conciseProblemItems.every((item) => rowText.includes(item.match))
          })
          if (problemRow) {
            problemRow.classList.add('halo-problem-grid-row')
            Array.from(problemRow.querySelectorAll('.sqs-block-html')).forEach((block) => {
              block.classList.add('halo-problem-card')
            })
          }

          mainContent.querySelectorAll('p').forEach((node) => {
            const text = (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
            conciseProblemItems.forEach((item) => {
              if (text.startsWith(item.match)) {
                node.innerHTML = item.text
              }
            })

            if (text.startsWith('at the outset of the project, we began with just a sample excel sheet')) {
              node.textContent =
                'We started with a sample Excel file and a rough structure, without a PM-defined brief. By working directly with stakeholders, we distilled requirements into three practical modules: Portfolio View, Risk Hedging Journey, and Client Relationship Management.'
              node.classList.add('halo-full-width-copy')
            }

            if (text.startsWith('in the final design of the halo hedging asset and loan origination tool')) {
              node.textContent =
                "In the final HALO design, we mapped information hierarchy to each client's workflow. Portfolio data sits on the left, market context on the right, so users can move from position review to decision-making in a clear, natural sequence."
              node.classList.add('halo-full-width-copy')
            }

            if (text.startsWith('in the process where external clients upload their customized portfolios')) {
              node.textContent =
                'When clients upload custom portfolios and confirm swap rates, our goal is to make each step understandable for users who may be finance experts but not heavy IT-system users. The flow is simplified to reduce friction and improve confidence at every step.'
              node.classList.add('halo-full-width-copy')
            }
          })

          const citiQuote = Array.from(mainContent.querySelectorAll('h1, h2, h3, p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('what sets citi apart in the user experience industry')
          )
          if (citiQuote) {
            const block = citiQuote.closest('.sqs-block')
            if (block) block.remove()
          }

          const portfolioHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes('01 portfolio view')
          )
          if (portfolioHeading) {
            portfolioHeading.textContent = '01 Portfolio View: Put all the scattered information in one spot'
            portfolioHeading.classList.add('halo-left-heading')
          }

          const stepCaptionMap = [
            {
              marker: '1️⃣ users begin by reviewing the hedged portfolio overview',
              text: '1️⃣ Review the Hedged Portfolio Overview to check notional value, weighted fixed rate, and MTM.',
            },
            {
              marker: '2️⃣ from there, they shift focus to market rate insights',
              text: '2️⃣ Compare portfolio performance against current GBP SONIA market rate trends.',
            },
            {
              marker: '3️⃣ finally, the workflow leads to the swap profile',
              text: '3️⃣ Move to Swap Profile to track active swaps and execution timelines.',
            },
          ]

          mainContent.querySelectorAll('.image-caption p').forEach((node) => {
            const text = (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
            stepCaptionMap.forEach((item) => {
              if (text.startsWith(item.marker)) {
                node.textContent = item.text
                node.classList.add('halo-portfolio-step-caption')
                const imageBlock = node.closest('.sqs-block-image')
                if (imageBlock) imageBlock.classList.add('halo-portfolio-step-card')
              }
            })
          })

          const portfolioStepBlocks = Array.from(mainContent.querySelectorAll('.sqs-block-image.halo-portfolio-step-card'))
          if (portfolioStepBlocks.length === 3 && !mainContent.querySelector('.halo-portfolio-step-row--rebuilt')) {
            const sourceRows = Array.from(
              new Set(portfolioStepBlocks.map((block) => block.closest('.sqs-row')).filter(Boolean))
            )
            const anchorRow = sourceRows[0]

            if (anchorRow) {
              const rebuiltRow = doc.createElement('div')
              rebuiltRow.className = 'row sqs-row halo-portfolio-step-row halo-portfolio-step-row--rebuilt'

              portfolioStepBlocks.forEach((block) => {
                const col = doc.createElement('div')
                col.className = 'col sqs-col-4 span-4'
                col.appendChild(block)
                rebuiltRow.appendChild(col)
              })

              anchorRow.insertAdjacentElement('beforebegin', rebuiltRow)
              sourceRows.forEach((row) => row.remove())
            }
          }

          const clientQuote = Array.from(mainContent.querySelectorAll('h1, h2, h3, p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('we realized that our clients are finance professionals')
          )
          if (clientQuote) {
            clientQuote.classList.add('halo-client-quote')
            const quoteBlock = clientQuote.closest('.sqs-block')
            if (quoteBlock) quoteBlock.classList.add('halo-client-quote-block')
          }

          const fixHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes('how we fix the problem')
          )
          if (fixHeading) {
            fixHeading.textContent = 'How we fix the problem: Overload of Information Showing at Once'
            fixHeading.classList.add('halo-fix-heading', 'halo-left-heading')
          }
        }

        if (slug === 'siri') {
          const siriMainTitle = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            (node.textContent || '').toLowerCase().includes('hey siri')
          )
          if (siriMainTitle) {
            siriMainTitle.classList.add('siri-main-title')
          }

          mainContent.querySelectorAll('.sqs-block-image img').forEach((img) => {
            const srcRef = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''}`.toLowerCase()
            if (!srcRef.includes('applesiriicon2017')) return
            const imageBlock = img.closest('.sqs-block-image')
            if (imageBlock) imageBlock.classList.add('siri-logo-media')
          })

          mainContent.querySelectorAll('.sqs-row').forEach((row) => {
            const rowText = (row.textContent || '').toLowerCase()
            if (rowText.includes('hey siri') && row.querySelector('.siri-logo-media')) {
              row.classList.add('siri-hero-row')
            }
          })
        }

        if (slug === 'interring') {
          const normalizeInterringHeading = (value = '') =>
            value
              .replace(/\s*[—–-]+\s*$/, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()

          const heroHeading = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            normalizeInterringHeading(node.textContent || '').includes('towards understanding design micro-games')
          )

          const heroLogoImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('logo_s.png')
          })

          if (heroHeading) {
            const cleanedHeroTitle = (heroHeading.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .replace(/^interrings\s*:/i, 'Interring:')
              .replace(/^interrings\b/i, 'Interring')
            if (cleanedHeroTitle) heroHeading.textContent = cleanedHeroTitle
            heroHeading.classList.add('interring-main-title')

            if (!heroHeading.parentElement?.querySelector('.interring-hero-title-row')) {
              const titleRow = doc.createElement('div')
              titleRow.className = 'interring-hero-title-row'
              heroHeading.insertAdjacentElement('beforebegin', titleRow)
              titleRow.appendChild(heroHeading)

              if (heroLogoImage) {
                const logoFigure = doc.createElement('figure')
                logoFigure.className = 'interring-hero-logo'

                const logoImage = doc.createElement('img')
                const logoSrc =
                  heroLogoImage.getAttribute('src') ||
                  heroLogoImage.getAttribute('data-src') ||
                  heroLogoImage.getAttribute('data-image') ||
                  ''
                const logoSrcSet = heroLogoImage.getAttribute('srcset')
                const logoSizes = heroLogoImage.getAttribute('sizes')
                const logoAlt = (heroLogoImage.getAttribute('alt') || '').trim() || 'Chi 2021 logo'

                if (logoSrc) logoImage.setAttribute('src', logoSrc)
                if (logoSrcSet) logoImage.setAttribute('srcset', logoSrcSet)
                if (logoSizes) logoImage.setAttribute('sizes', logoSizes)
                logoImage.setAttribute('alt', logoAlt)

                logoFigure.appendChild(logoImage)
                titleRow.appendChild(logoFigure)

                const sourceLogoBlock = heroLogoImage.closest('.sqs-block')
                const sourceLogoCol = sourceLogoBlock?.closest('.col')
                const sourceLogoRow = sourceLogoBlock?.closest('.sqs-row')

                if (sourceLogoBlock) sourceLogoBlock.remove()
                if (sourceLogoCol && !sourceLogoCol.querySelector('.sqs-block')) sourceLogoCol.remove()
                if (
                  sourceLogoRow &&
                  !sourceLogoRow.querySelector(
                    '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
                  )
                ) {
                  sourceLogoRow.remove()
                }
              }
            }
          }

          const headingRules = [
            { key: 'microgames', label: 'Microgames', aliases: ['micro-games', 'microgames'] },
            { key: 'interring', label: 'Interring', aliases: ['interrings', 'interring'] },
            { key: 'fabrication', label: 'Fabrication', aliases: ['fabrication'] },
            { key: 'methodology', label: 'Methodology', aliases: ['methodology'] },
            { key: 'conclusion', label: 'Conclusion', aliases: ['conclusion'] },
          ]

          mainContent.querySelectorAll('h2, h3').forEach((heading) => {
            if (heroHeading && heading.isSameNode(heroHeading)) return

            const normalized = normalizeInterringHeading(heading.textContent || '')
            const matched = headingRules.find((rule) =>
              rule.aliases.some((alias) => normalized === alias || normalized.startsWith(`${alias} `))
            )
            if (!matched) return

            heading.textContent = matched.label
            heading.classList.add('interring-section-heading', `interring-section-heading--${matched.key}`)
          })

          mainContent.querySelectorAll('p, li, blockquote').forEach((node) => {
            node.classList.add('interring-full-width-copy')
          })

          const introParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()
              .startsWith('current game research mainly focused on recovery activities outside of the workplace during leisure times')
          )
          if (introParagraph) {
            introParagraph.classList.add('interring-intro-copy')
          }

          const microgamesImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('microgame_timelines')
          })
          const microgamesImageBlock = microgamesImage?.closest('.sqs-block-image')
          if (microgamesImageBlock) {
            microgamesImageBlock.classList.add('interring-microgames-media')
          }

          const interringGifImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('ezgif-4-11260a8bb13a.gif')
          })
          const interringGifBlock = interringGifImage?.closest('.sqs-block-image')
          if (interringGifBlock) {
            interringGifBlock.classList.add('interring-detail-gif-media')
          }

          const fabricationGifImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('concept_gif.gif')
          })
          const fabricationGifBlock = fabricationGifImage?.closest('.sqs-block-image')
          if (fabricationGifBlock) {
            fabricationGifBlock.classList.add('interring-fabrication-gif-media')
          }
        }

        if (slug === 'tapsonic') {
          const normalizeTapsonicHeading = (value = '') =>
            value
              .replace(/\s*[—–-]+\s*$/, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()

          const heroHeading = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            normalizeTapsonicHeading(node.textContent || '').startsWith('tapsonic')
          )

          const heroLogoImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('assets2020logo')
          })

          if (heroHeading) {
            const cleanedHeroTitle = (heroHeading.textContent || '').replace(/\s+/g, ' ').trim()
            if (cleanedHeroTitle) heroHeading.textContent = cleanedHeroTitle
            heroHeading.classList.add('tapsonic-main-title')

            if (!heroHeading.parentElement?.querySelector('.tapsonic-hero-title-row')) {
              const titleRow = doc.createElement('div')
              titleRow.className = 'tapsonic-hero-title-row'
              heroHeading.insertAdjacentElement('beforebegin', titleRow)
              titleRow.appendChild(heroHeading)

              if (heroLogoImage) {
                const logoFigure = doc.createElement('figure')
                logoFigure.className = 'tapsonic-hero-logo'

                const logoImage = doc.createElement('img')
                const logoSrc =
                  heroLogoImage.getAttribute('src') ||
                  heroLogoImage.getAttribute('data-src') ||
                  heroLogoImage.getAttribute('data-image') ||
                  ''
                const logoSrcSet = heroLogoImage.getAttribute('srcset')
                const logoSizes = heroLogoImage.getAttribute('sizes')
                const logoAlt = (heroLogoImage.getAttribute('alt') || '').trim() || 'ASSETS 2020 logo'

                if (logoSrc) logoImage.setAttribute('src', logoSrc)
                if (logoSrcSet) logoImage.setAttribute('srcset', logoSrcSet)
                if (logoSizes) logoImage.setAttribute('sizes', logoSizes)
                logoImage.setAttribute('alt', logoAlt)

                logoFigure.appendChild(logoImage)
                titleRow.appendChild(logoFigure)

                const sourceLogoBlock = heroLogoImage.closest('.sqs-block')
                const sourceLogoCol = sourceLogoBlock?.closest('.col')
                const sourceLogoRow = sourceLogoBlock?.closest('.sqs-row')

                if (sourceLogoBlock) sourceLogoBlock.remove()
                if (sourceLogoCol && !sourceLogoCol.querySelector('.sqs-block')) sourceLogoCol.remove()
                if (
                  sourceLogoRow &&
                  !sourceLogoRow.querySelector(
                    '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
                  )
                ) {
                  sourceLogoRow.remove()
                }
              }
            }
          }

          const sectionRules = [
            { key: 'interaction', label: 'Interaction', aliases: ['interaction'] },
            { key: 'methodology', label: 'Methodology', aliases: ['methodology'] },
            { key: 'conclusion', label: 'Conclusion', aliases: ['conclusion'] },
          ]

          mainContent.querySelectorAll('h2, h3').forEach((heading) => {
            const normalized = normalizeTapsonicHeading(heading.textContent || '')
            const matched = sectionRules.find((rule) =>
              rule.aliases.some((alias) => normalized === alias || normalized.startsWith(`${alias} `))
            )
            if (!matched) return

            heading.textContent = matched.label
            heading.classList.add('tapsonic-section-heading', `tapsonic-section-heading--${matched.key}`)
          })

          const conclusionHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find(
            (heading) => normalizeTapsonicHeading(heading.textContent || '') === 'conclusion'
          )
          if (conclusionHeading) conclusionHeading.classList.add('tapsonic-conclusion-heading')

          mainContent.querySelectorAll('p, li, blockquote').forEach((node) => {
            node.classList.add('tapsonic-full-width-copy')
          })

          const coDesignParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('co-design procedure')
          )
          if (coDesignParagraph) {
            coDesignParagraph.innerHTML = coDesignParagraph.innerHTML
              .replace(/<br\s*\/?>\s*[_\-—–]{6,}/gi, '')
              .replace(/[_\-—–]{6,}/g, '')
            coDesignParagraph.classList.add('tapsonic-full-width-copy')
          }

          const supervisorParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('supervisor')
          )
          if (supervisorParagraph) {
            supervisorParagraph.innerHTML = supervisorParagraph.innerHTML
              .replace(/<br\s*\/?>\s*[_\-—–]{6,}/gi, ' ')
              .replace(/^[_\-—–\s]+/, '')
            supervisorParagraph.classList.add('tapsonic-meta-line', 'tapsonic-full-width-copy')
          }

          const paperParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) => {
            const text = (node.textContent || '').toLowerCase()
            return text.includes('paper') && !!node.querySelector('a[href*="dl.acm.org"]')
          })
          if (paperParagraph) {
            const paperAnchor = paperParagraph.querySelector('a[href*="dl.acm.org"]')
            const paperHref =
              (paperAnchor?.getAttribute('href') || '').trim() || 'https://dl.acm.org/doi/10.1145/3373625.3417075'
            paperParagraph.innerHTML = `<em>Please view our paper for more information: </em><a class="tapsonic-paper-link" href="${paperHref}">Paper</a>`
            paperParagraph.classList.add('tapsonic-paper-line', 'tapsonic-full-width-copy')
          }

          const isSpacerOnlyCol = (col) => {
            const hasMeaningfulContent = col.querySelector(
              '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
            )
            if (hasMeaningfulContent) return false
            return !!col.querySelector('.spacer-block, .sqs-block-spacer')
          }

          mainContent.querySelectorAll('.sqs-row').forEach((row) => {
            const cols = Array.from(row.children).filter((child) => child.classList.contains('col'))
            if (cols.length !== 2) return

            const textCol = cols.find((col) => col.querySelector('h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'))
            const spacerCol = cols.find((col) => col !== textCol && isSpacerOnlyCol(col))
            if (!textCol || !spacerCol) return

            const hasSideBySideMedia = textCol.querySelector('.sqs-block-image, .sqs-video-wrapper, iframe, video')
            if (hasSideBySideMedia) return

            spacerCol.remove()
            textCol.classList.remove('sqs-col-11', 'span-11')
            textCol.classList.add('sqs-col-12', 'span-12')
          })
        }

        if (slug === 'words-matters') {
          const transparentMacbookPath = '/site-pages/words-matters/images/macbook-transparent.png'

          const wordsMainTitle = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            (node.textContent || '').toLowerCase().includes('words matter:')
          )
          if (wordsMainTitle) {
            wordsMainTitle.textContent = 'Words matter: Unabridged or fragmented, only in a fleeting glimpse.'
            wordsMainTitle.classList.add('words-main-title')
          }

          const metaParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('supervisor')
          )
          if (metaParagraph) {
            const text = (metaParagraph.textContent || '').replace(/^[_\-—–\s]+/, '').trim()
            if (text) {
              metaParagraph.innerHTML = '<strong>Supervisor</strong>: Dr Kristoffer Laigaard Nielbo<br><strong>Photo</strong>: KJ Zhan'
            }
            metaParagraph.classList.add('words-meta-line')
          }

          mainContent.querySelectorAll('h2, h3').forEach((heading) => {
            const headingText = (heading.textContent || '').replace(/[—-]/g, '').trim().toLowerCase()
            if (headingText === 'concept' || headingText === 'exhibition' || headingText === 'summary') {
              const headingRow = heading.closest('.sqs-row')
              heading.textContent = headingText.charAt(0).toUpperCase() + headingText.slice(1)
              heading.classList.add('words-section-title')
              if (headingText === 'concept') {
                heading.classList.add('words-concept-heading')
                if (headingRow) headingRow.classList.add('words-concept-heading-row')
              }
              if (headingText === 'exhibition') {
                heading.classList.add('words-exhibition-heading')
                if (headingRow) headingRow.classList.add('words-exhibition-heading-row')
              }
              if (headingText === 'summary') {
                heading.classList.add('words-summary-heading')
                if (headingRow) headingRow.classList.add('words-summary-heading-row')
              }
            }
          })

          const conceptBody = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').toLowerCase().startsWith('the project started with data gathering via social media platforms')
          )
          if (conceptBody) {
            conceptBody.classList.add('words-full-width-copy')
            const conceptCol = conceptBody.closest('.col')
            if (conceptCol) {
              conceptCol.classList.add('words-concept-body-col')
              const conceptRow = conceptCol.closest('.sqs-row')
              if (conceptRow) conceptRow.classList.add('words-concept-body-row')
            }
          }

          const stepsSource = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('1. data gathering')
          )
          if (stepsSource && !mainContent.querySelector('.words-process-steps')) {
            const stepsBlock = doc.createElement('div')
            stepsBlock.className = 'sqs-block html-block sqs-block-html words-process-steps-block'
            stepsBlock.innerHTML = [
              '<div class="sqs-block-content"><div class="sqs-html-content">',
              '<h3 class="words-process-title">Sentiment-to-Mirror Pipeline</h3>',
              '<ol class="words-process-steps">',
              '<li><span class="step-index">01</span><span class="step-label">Data gathering</span></li>',
              '<li><span class="step-index">02</span><span class="step-label">Tokenize data</span></li>',
              '<li><span class="step-index">03</span><span class="step-label">Remove the unrelated codes</span></li>',
              '<li><span class="step-index">04</span><span class="step-label">Sentimental analysis</span></li>',
              '<li><span class="step-index">05</span><span class="step-label">Generalise results</span></li>',
              '<li><span class="step-index">06</span><span class="step-label">Trigger step motors for mirror displacement</span></li>',
              '</ol></div></div>',
            ].join('')

            const anchorBlock = (conceptBody && conceptBody.closest('.sqs-block')) || stepsSource.closest('.sqs-block')
            if (anchorBlock) anchorBlock.insertAdjacentElement('afterend', stepsBlock)

            const oldStepBlock = stepsSource.closest('.sqs-block')
            if (oldStepBlock) {
              const oldCol = oldStepBlock.closest('.col')
              oldStepBlock.remove()
              if (oldCol && !oldCol.querySelector('.sqs-block')) oldCol.remove()
            }
          }

          const conceptVisualRow = Array.from(mainContent.querySelectorAll('.sqs-row')).find((row) => {
            const imageRefs = Array.from(row.querySelectorAll('.sqs-block-image img')).map(
              (img) => ((img.getAttribute('src') || '') + ' ' + (img.getAttribute('data-src') || '')).toLowerCase()
            )
            return imageRefs.some((src) => src.includes('macbook.jpg')) && imageRefs.some((src) => src.includes('words_gif'))
          })
          if (conceptVisualRow) {
            conceptVisualRow.classList.add('words-concept-visual-row')
            const imageBlocks = Array.from(conceptVisualRow.querySelectorAll('.sqs-block-image'))
            if (imageBlocks[0]) imageBlocks[0].classList.add('words-figure-one')
            if (imageBlocks[1]) imageBlocks[1].classList.add('words-figure-two')

            const macbookImage = Array.from(conceptVisualRow.querySelectorAll('img')).find((img) =>
              `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
                img.getAttribute('data-image') || ''
              }`
                .toLowerCase()
                .includes('macbook.jpg')
            )

            if (macbookImage) {
              macbookImage.setAttribute('src', transparentMacbookPath)
              macbookImage.setAttribute('data-src', transparentMacbookPath)
              macbookImage.setAttribute('data-image', transparentMacbookPath)
              macbookImage.setAttribute('data-original', transparentMacbookPath)
              macbookImage.setAttribute('alt', 'MacBook visualization')
              macbookImage.setAttribute('sizes', '(max-width: 640px) 100vw, (max-width: 1024px) 40vw, 32vw')
              macbookImage.removeAttribute('srcset')
            }
          } else {
            const firstImageBlock = mainContent.querySelector('.sqs-block-image')
            if (firstImageBlock) firstImageBlock.classList.add('words-figure-one')
          }

          const exhibitionParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').toLowerCase().startsWith('the installation encouraged the audience to scroll down')
          )
          if (exhibitionParagraph) exhibitionParagraph.classList.add('words-full-width-copy')

          const summaryBody = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').toLowerCase().startsWith('i cherished the summertime in denmark')
          )
          if (summaryBody) {
            summaryBody.classList.add('words-full-width-copy')
            const summaryRow = summaryBody.closest('.sqs-row')
            if (summaryRow) summaryRow.classList.add('words-summary-body-row')
          }

          const exhibitionGallery = mainContent.querySelector('.sqs-block-gallery')
          if (exhibitionGallery && !mainContent.querySelector('.words-exhibition-carousel')) {
            const urls = Array.from(exhibitionGallery.querySelectorAll('img'))
              .map((img) => img.getAttribute('data-image') || img.getAttribute('data-src') || img.getAttribute('src'))
              .filter(Boolean)
              .map((url) => rewriteAssetUrl(url))

            const uniqueUrls = Array.from(new Set(urls))
            if (uniqueUrls.length) {
              const itemsHtml = [...uniqueUrls, ...uniqueUrls]
                .map((url, index) =>
                  '<figure class="words-exhibition-item"><img src="' +
                  url +
                  '" alt="Exhibition view ' + ((index % uniqueUrls.length) + 1) + '" loading="lazy" decoding="async" /></figure>'
                )
                .join('')

              exhibitionGallery.classList.add('words-exhibition-gallery')
              exhibitionGallery.innerHTML =
                '<div class="words-exhibition-carousel" role="region" aria-label="Words Matter exhibition carousel"><div class="words-exhibition-track">' +
                itemsHtml +
                '</div></div>'
            }
          }
        }

        if (slug === 'faded') {
          const normalizeFadedHeading = (value) =>
            (value || '')
              .replace(/\s*[—–-]+\s*$/, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()

          const getNextRow = (row) => {
            let candidate = row?.nextElementSibling || null
            while (candidate && !candidate.classList.contains('sqs-row')) {
              candidate = candidate.nextElementSibling
            }
            return candidate
          }

          const headingRules = [
            { key: 'concept', label: 'Concept', aliases: ['concept'] },
            { key: 'inspiration', label: 'Inspiration', aliases: ['inspiration'] },
            { key: 'material', label: 'Material', aliases: ['material'] },
            { key: 'fabrication', label: 'Fabrication', aliases: ['fabrication'] },
            { key: 'emotion-recognition', label: 'Emotion recognition', aliases: ['emotion recongtion', 'emotion recognition'] },
            { key: 'exhibition', label: 'Exhibition', aliases: ['exhibition'] },
            { key: 'acknowledgement', label: 'Acknowledgement', aliases: ['acknowledgement', 'acknowledgment'] },
          ]

          const findHeadingByAliases = (aliases) =>
            Array.from(mainContent.querySelectorAll('h2, h3')).find((heading) => {
              const normalizedHeading = normalizeFadedHeading(heading.textContent)
              return aliases.some((alias) => normalizedHeading === alias || normalizedHeading.includes(alias))
            })

          headingRules.forEach((rule) => {
            const heading = findHeadingByAliases(rule.aliases)
            if (!heading) return

            heading.textContent = rule.label
            heading.classList.add('faded-section-heading', `faded-section-heading--${rule.key}`)

            const headingRow = heading.closest('.sqs-row')
            if (!headingRow) return

            headingRow.classList.add('faded-section-heading-row', `faded-section-heading-row--${rule.key}`)
            const bodyRow = getNextRow(headingRow)
            if (bodyRow) {
              bodyRow.classList.add('faded-row-after-heading', `faded-row-after-heading--${rule.key}`)
            }
          })

          const inspirationBodyRow = mainContent.querySelector('.faded-row-after-heading--inspiration')
          if (inspirationBodyRow) {
            inspirationBodyRow.querySelectorAll('p').forEach((paragraph) => {
              paragraph.classList.add('faded-full-width-copy')
            })
          }

          const parameterParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) => {
            const text = (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
            return text.includes('below are some of the parameteres') || text.includes('below we have some parameters')
          })
          if (parameterParagraph) {
            const cleanedParameters = (parameterParagraph.textContent || '')
              .replace(/[—–_\-]{6,}/g, ' ')
              .replace(/\s+/g, ' ')
              .replace(
                /below\s+are\s+some\s+of\s+the\s+parameteres\s+i\s+have\s+experiemented\s+with:/i,
                'Below we have some parameters I experimented with:'
              )
              .replace(/below\s+we\s+have\s+some\s+parameters[^:]*:/i, 'Below we have some parameters I experimented with:')
              .trim()
            parameterParagraph.textContent = cleanedParameters
            parameterParagraph.classList.add('faded-full-width-copy', 'faded-parameters-copy')
          }

          const primaryVideoFrame = Array.from(mainContent.querySelectorAll('iframe')).find((frame) =>
            (frame.getAttribute('src') || '').includes('I-OdmJ-pOyo')
          )
          if (primaryVideoFrame) {
            primaryVideoFrame.closest('.sqs-row')?.classList.add('faded-primary-video-row')
          }

          const exhibitionGallery = mainContent.querySelector('.sqs-block-gallery')
          if (exhibitionGallery && !mainContent.querySelector('.faded-exhibition-carousel')) {
            const exhibitionHeadingRow = mainContent.querySelector('.faded-section-heading-row--exhibition')
            const galleryRow = exhibitionGallery.closest('.sqs-row') || exhibitionGallery.closest('.sqs-block')?.parentElement

            // Collect images from standalone image blocks between Exhibition heading and gallery
            const standaloneUrls = []
            if (exhibitionHeadingRow && galleryRow) {
              let cur = exhibitionHeadingRow.nextElementSibling
              while (cur && cur !== galleryRow) {
                if (cur.classList.contains('sqs-row')) {
                  Array.from(cur.querySelectorAll('.sqs-block-image img')).forEach((img) => {
                    const url = img.getAttribute('data-image') || img.getAttribute('data-src') || img.getAttribute('src')
                    if (url) standaloneUrls.push(rewriteAssetUrl(url))
                  })
                  cur.classList.add('faded-exhibition-standalone-row')
                }
                cur = cur.nextElementSibling
              }
            }

            const galleryUrls = Array.from(exhibitionGallery.querySelectorAll('img'))
              .map((img) => img.getAttribute('data-image') || img.getAttribute('data-src') || img.getAttribute('src'))
              .filter(Boolean)
              .map((url) => rewriteAssetUrl(url))

            const uniqueUrls = Array.from(new Set(galleryUrls))
            if (uniqueUrls.length) {
              const itemsHtml = [...uniqueUrls, ...uniqueUrls]
                .map(
                  (url, index) =>
                    '<figure class="faded-exhibition-item"><img src="' +
                    url +
                    '" alt="Exhibition view ' +
                    ((index % uniqueUrls.length) + 1) +
                    '" loading="lazy" decoding="async" /></figure>'
                )
                .join('')

              exhibitionGallery.classList.add('faded-exhibition-gallery')
              exhibitionGallery.innerHTML =
                '<div class="faded-exhibition-carousel" role="region" aria-label="Faded exhibition carousel"><div class="faded-exhibition-track">' +
                itemsHtml +
                '</div></div>'
            }
          }

          const exhibitionCopy = Array.from(mainContent.querySelectorAll('p')).find((node) => {
            const text = (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
            return text.startsWith('for me') && text.includes('i am ready to restart now')
          })

          if (exhibitionCopy) {
            exhibitionCopy.classList.add('faded-full-width-copy', 'faded-exhibition-copy')

            const copyBlock = exhibitionCopy.closest('.sqs-block')
            const copyColumn = copyBlock?.closest('.col')
            const galleryColumn = exhibitionGallery?.closest('.col')
            if (copyBlock && copyColumn && galleryColumn && copyColumn !== galleryColumn) {
              galleryColumn.appendChild(copyBlock)
              if (!copyColumn.querySelector('.sqs-block')) copyColumn.remove()
            }
          }

          const acknowledgementHeading = mainContent.querySelector('.faded-section-heading--acknowledgement')
          const acknowledgementBlock = acknowledgementHeading?.closest('.sqs-block')
          if (acknowledgementHeading && acknowledgementBlock) {
            acknowledgementHeading.classList.add('faded-ack-heading')
            acknowledgementBlock.querySelectorAll('p').forEach((paragraph) => {
              paragraph.classList.add('faded-ack-copy', 'faded-full-width-copy')
            })
          }
        }

        if (slug === 'emotech') {
          const normalizeHeadingText = (value = '') =>
            value
              .replace(/\s*[—–-]+\s*$/, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()

          const toHeadingKey = (value = '') => normalizeHeadingText(value).replace(/\s+/g, '-')

          const getImageDimensions = (img) => {
            const dimText = (img.getAttribute('data-image-dimensions') || '').trim()
            const dimMatch = dimText.match(/^(\d+)x(\d+)$/)
            if (dimMatch) {
              const width = Number(dimMatch[1])
              const height = Number(dimMatch[2])
              if (width > 0 && height > 0) return { width, height }
            }

            const widthAttr = Number(img.getAttribute('width') || 0)
            const heightAttr = Number(img.getAttribute('height') || 0)
            if (widthAttr > 0 && heightAttr > 0) return { width: widthAttr, height: heightAttr }
            return null
          }

          const emotechSectionNames = new Set(['related work', 'interface', 'methodology', 'conclusion'])
          let emotechHeadingIndex = 0

          mainContent.querySelectorAll('h2').forEach((heading) => {
            const normalized = normalizeHeadingText(heading.textContent || '')
            if (!emotechSectionNames.has(normalized)) return

            const cleaned = (heading.textContent || '').replace(/\s*[—–-]+\s*$/, '').replace(/\s+/g, ' ').trim()
            if (cleaned) heading.textContent = cleaned

            const key = toHeadingKey(heading.textContent || '')
            heading.classList.add('emotech-section-heading', `emotech-section-heading--${key}`)

            const block = heading.closest('.sqs-block')
            if (block) {
              block.classList.add('emotech-heading-block', `emotech-heading-block--${key}`)
              if (emotechHeadingIndex === 0) block.classList.add('emotech-heading-block--first')
            }

            emotechHeadingIndex += 1
          })

          const heroHeading = Array.from(mainContent.querySelectorAll('h1')).find((node) =>
            normalizeHeadingText(node.textContent || '').startsWith('emotech')
          )

          const heroLogoImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img, index) => {
            if (index > 5) return false
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            const dims = getImageDimensions(img)
            if (!dims) return false
            const ratio = dims.width / dims.height
            return (
              refs.includes('1594490755244-gdxi0xl0cpcpybejq3qm/images.png') ||
              (ratio >= 3 && dims.height <= 180 && dims.width <= 820)
            )
          })

          if (heroHeading) {
            heroHeading.classList.add('emotech-main-title')

            if (!heroHeading.parentElement?.querySelector('.emotech-hero-title-row')) {
              const titleRow = doc.createElement('div')
              titleRow.className = 'emotech-hero-title-row'
              heroHeading.insertAdjacentElement('beforebegin', titleRow)
              titleRow.appendChild(heroHeading)

              if (heroLogoImage) {
                const logoFigure = doc.createElement('figure')
                logoFigure.className = 'emotech-hero-logo'

                const logoAlt = (heroLogoImage.getAttribute('alt') || '').trim() || 'Emotech logo'
                const lightLogo = doc.createElement('img')
                lightLogo.className = 'emotech-logo-asset emotech-logo-asset--light'
                lightLogo.setAttribute('src', '/assets/emotech/emotech-logo-black.png')
                lightLogo.setAttribute('alt', logoAlt)
                lightLogo.setAttribute('loading', 'eager')
                lightLogo.setAttribute('decoding', 'async')

                const darkLogo = doc.createElement('img')
                darkLogo.className = 'emotech-logo-asset emotech-logo-asset--dark'
                darkLogo.setAttribute('src', '/assets/emotech/emotech-logo-white.png')
                darkLogo.setAttribute('alt', '')
                darkLogo.setAttribute('aria-hidden', 'true')
                darkLogo.setAttribute('loading', 'eager')
                darkLogo.setAttribute('decoding', 'async')

                logoFigure.appendChild(lightLogo)
                logoFigure.appendChild(darkLogo)
                titleRow.appendChild(logoFigure)

                const sourceLogoBlock = heroLogoImage.closest('.sqs-block')
                const sourceLogoCol = sourceLogoBlock?.closest('.col')
                const sourceLogoRow = sourceLogoBlock?.closest('.sqs-row')

                if (sourceLogoBlock) sourceLogoBlock.remove()
                if (sourceLogoCol && !sourceLogoCol.querySelector('.sqs-block')) sourceLogoCol.remove()
                if (
                  sourceLogoRow &&
                  !sourceLogoRow.querySelector(
                    '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
                  )
                ) {
                  sourceLogoRow.remove()
                }
              }
            }
          }

          const interfaceStepBlocks = []
          mainContent.querySelectorAll('p').forEach((paragraph) => {
            const stepMatch = (paragraph.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()
              .match(/^step\s*([1-3])\b/)
            if (!stepMatch) return

            const stepNumber = Number(stepMatch[1])
            const textBlock = paragraph.closest('.sqs-block')
            if (!textBlock) return

            let mediaBlock = textBlock.previousElementSibling
            while (mediaBlock && !mediaBlock.classList.contains('sqs-block-image')) {
              mediaBlock = mediaBlock.previousElementSibling
            }

            if (!mediaBlock) return
            interfaceStepBlocks[stepNumber - 1] = { stepNumber, textBlock, mediaBlock }
          })

          const orderedInterfaceSteps = interfaceStepBlocks.filter(Boolean)
          if (orderedInterfaceSteps.length === 3 && !mainContent.querySelector('.emotech-interface-steps-row')) {
            const sourceRows = Array.from(
              new Set(
                orderedInterfaceSteps
                  .flatMap(({ textBlock, mediaBlock }) => [textBlock.closest('.sqs-row'), mediaBlock.closest('.sqs-row')])
                  .filter(Boolean)
              )
            )
            const anchorRow = sourceRows[0]

            if (anchorRow) {
              const rebuiltRow = doc.createElement('div')
              rebuiltRow.className = 'row sqs-row emotech-interface-steps-row'

              orderedInterfaceSteps.forEach(({ stepNumber, textBlock, mediaBlock }) => {
                const col = doc.createElement('div')
                col.className = 'col sqs-col-4 span-4 emotech-interface-step-col'

                const card = doc.createElement('div')
                card.className = 'emotech-interface-step-card'

                mediaBlock.classList.add('emotech-interface-step-media')
                textBlock.classList.add('emotech-interface-step-copy', `emotech-interface-step-copy--${stepNumber}`)

                card.appendChild(mediaBlock)
                card.appendChild(textBlock)
                col.appendChild(card)
                rebuiltRow.appendChild(col)
              })

              anchorRow.insertAdjacentElement('beforebegin', rebuiltRow)
              sourceRows.forEach((row) => row.remove())
            }
          }
        }

        // WORDS_MARKER
        mainContent.querySelectorAll('[src]').forEach((node) => {
          const src = node.getAttribute('src')
          if (!src) return
          node.setAttribute('src', rewriteAssetUrl(src))
        })

        mainContent.querySelectorAll('[poster]').forEach((node) => {
          const poster = node.getAttribute('poster')
          if (!poster) return
          node.setAttribute('poster', rewriteAssetUrl(poster))
        })

        mainContent.querySelectorAll('[srcset]').forEach((node) => {
          const srcset = node.getAttribute('srcset')
          if (!srcset) return
          const rewritten = srcset
            .split(',')
            .map((part) => {
              const trimmed = part.trim()
              if (!trimmed) return trimmed
              const [url, ...descriptor] = trimmed.split(/\s+/)
              const mappedUrl = rewriteAssetUrl(url)
              return descriptor.length ? `${mappedUrl} ${descriptor.join(' ')}` : mappedUrl
            })
            .join(', ')
          node.setAttribute('srcset', rewritten)
        })

        mainContent.querySelectorAll('iframe').forEach((frame) => {
          frame.setAttribute('loading', 'lazy')
          frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
        })

        mainContent.querySelectorAll('video').forEach((video) => {
          video.setAttribute('preload', 'metadata')
          video.setAttribute('playsinline', '')
          video.setAttribute('muted', '')
          video.setAttribute('controls', '')
        })

        mainContent.querySelectorAll('img').forEach((img) => {
          const fallback =
            img.getAttribute('data-image') ||
            img.getAttribute('data-src') ||
            img.getAttribute('data-original')

          if (fallback && /^https?:\/\//i.test(fallback)) {
            img.setAttribute('src', fallback)
          }

          const currentSrc = img.getAttribute('src') || ''
          const webpSrc = toLocalWebpPath(currentSrc)
          if (webpSrc) {
            img.setAttribute('data-fallback-src', currentSrc)
            img.setAttribute('src', webpSrc)
            img.setAttribute(
              'onerror',
              "if(this.dataset.fallbackSrc){this.src=this.dataset.fallbackSrc;this.removeAttribute('onerror')}"
            )
          }

          if (!img.getAttribute('srcset') && currentSrc.includes(SQUARESPACE_CDN)) {
            img.setAttribute('srcset', buildSquarespaceSrcSet(currentSrc))
          }

          if (!img.getAttribute('sizes')) {
            img.setAttribute('sizes', '100vw')
          }

          img.setAttribute('loading', 'lazy')
          img.setAttribute('decoding', 'async')
          img.classList.add('legacy-progressive-image', 'is-loading')
        })

        const getImageDimensions = (img) => {
          const dimText = (img.getAttribute('data-image-dimensions') || '').trim()
          const dimMatch = dimText.match(/^(\d+)x(\d+)$/)
          if (dimMatch) {
            const width = Number(dimMatch[1])
            const height = Number(dimMatch[2])
            if (width > 0 && height > 0) return { width, height }
          }

          const widthAttr = Number(img.getAttribute('width') || 0)
          const heightAttr = Number(img.getAttribute('height') || 0)
          if (widthAttr > 0 && heightAttr > 0) return { width: widthAttr, height: heightAttr }
          return null
        }

        mainContent.querySelectorAll('.sqs-block-image img').forEach((img, index) => {
          const dims = getImageDimensions(img)
          if (!dims) return
          const block = img.closest('.sqs-block-image')
          if (!block) return
          const ratio = dims.width / dims.height
          const longestEdge = Math.max(dims.width, dims.height)
          const isLeadImage = index < 4

          if (dims.height / dims.width > 1.25) {
            block.classList.add('is-portrait-media')
          }

          const isSquareLogo =
            ratio >= 0.72 && ratio <= 1.45 && (longestEdge <= 520 || (isLeadImage && longestEdge <= 1700))
          const isWordmarkLogo =
            ratio >= 1.6 && ratio <= 7 && (dims.height <= 220 || (isLeadImage && dims.height <= 650)) && dims.width <= 3200

          if (isSquareLogo) {
            block.classList.add('is-logo-media', 'is-first-row-logo')
          }

          if (isWordmarkLogo) {
            block.classList.add('is-logo-wordmark', 'is-first-row-logo')
          }

          if (dims.width >= 2600 || dims.height >= 1800) {
            block.classList.add('is-large-media')
          }
        })

        mainContent.querySelectorAll('.sqs-layout .sqs-row').forEach((row) => {
          const imageBlocks = Array.from(row.querySelectorAll('.sqs-block-image')).filter((node) =>
            node.querySelector('img')
          )
          const hasVideo = !!row.querySelector('.sqs-video-wrapper, iframe, video')
          const hasText = !!row.querySelector('h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote')
          if (imageBlocks.length === 1 && !hasVideo && !hasText) {
            imageBlocks[0].classList.add('is-single-row-media')
          }

          const hasUsefulContent = row.querySelector(
            '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
          )
          if (!hasUsefulContent) row.remove()
        })

        mainContent.querySelectorAll('a[href]').forEach((node) => {
          const href = node.getAttribute('href')
          if (!href || isSpecialHref(href)) return
          try {
            const resolved = new URL(href, sourceBase)
            const mappedPath = normalizeLegacyRoute(remapSitePagesPath(resolved.pathname))
            if (localProjectPaths.has(mappedPath)) {
              node.setAttribute('href', mappedPath)
              node.removeAttribute('target')
              node.removeAttribute('rel')
            } else if (resolved.pathname.startsWith('/site-pages/')) {
              node.setAttribute('href', toPathHref(resolved))
              node.setAttribute('target', '_blank')
              node.setAttribute('rel', 'noreferrer')
            } else if (resolved.pathname.startsWith('/')) {
              node.setAttribute('target', '_blank')
              node.setAttribute('rel', 'noreferrer')
            }
          } catch {
            // Keep source href if parsing fails.
          }
        })

        setHtml(mainContent.innerHTML)
      })
      .catch(() => {
        if (cancelled) return
        setHtml(
          '<div class="legacy-missing"><h2>Page Source Missing</h2><p>This page was not found in the local dump yet. Re-export this page and I can migrate it immediately.</p></div>'
        )
      })

    return () => {
      cancelled = true
    }
  }, [normalizedPath])

  useEffect(() => {
    if (!html || !contentRef.current) return

    const images = Array.from(contentRef.current.querySelectorAll('img.legacy-progressive-image'))
    const cleanups = []

    images.forEach((img) => {
      const markLoaded = () => img.classList.remove('is-loading')

      if (img.complete) {
        markLoaded()
        return
      }

      img.addEventListener('load', markLoaded, { once: true })
      img.addEventListener('error', markLoaded, { once: true })
      cleanups.push(() => {
        img.removeEventListener('load', markLoaded)
        img.removeEventListener('error', markLoaded)
      })
    })


    return () => {
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [html])

  const legacyContentClassName = [
    'legacy-project-content',
    isChartingPage && 'is-charting-page',
    isHedgingPage && 'is-hedging-page',
    isSiriPage && 'is-siri-page',
    isWordsPage && 'is-words-page',
    isFadedPage && 'is-faded-page',
    isBmwPage && 'is-bmw-page',
    isEmotechPage && 'is-emotech-page',
    isInterringPage && 'is-interring-page',
    isTapsonicPage && 'is-tapsonic-page',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section className={legacyContentClassName} aria-label="Project content">
      {html ? <div ref={contentRef} dangerouslySetInnerHTML={{ __html: html }} /> : null}
    </section>
  )
}
