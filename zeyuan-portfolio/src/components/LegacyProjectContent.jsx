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
  if (normalized === '/charting-3') return '/charting'
  if (normalized === '/microgame') return '/interring'
  if (normalized === '/tapsonics') return '/tapsonic'
  if (normalized === '/emotep') return '/emotech'
  if (normalized === '/emotutor') return '/emotech'
  if (normalized === '/pass-i-on') return '/passion'
  return normalized
}
const toLegacySourceSlug = (slug) => {
  if (slug === 'charting') return 'charting-3'
  if (slug === 'interring') return 'microgame'
  if (slug === 'tapsonic') return 'tapsonics'
  if (slug === 'emotech') return 'emotutor'
  if (slug === 'passion') return 'pass-i-on'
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

const HALO_SWAP_WIKI_IMAGE = 'https://upload.wikimedia.org/wikipedia/commons/8/81/Vanilla_interest_rate_swap_with_bank.png'
const HALO_SWAP_WIKI_SOURCE = 'https://commons.wikimedia.org/wiki/File:Vanilla_interest_rate_swap_with_bank.png'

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
  const isChartingPage = normalizedPath === '/charting'
  const isHedgingPage = normalizedPath === '/hedging-asset-loan-origination'
  const isSiriPage = normalizedPath === '/siri'
  const isWordsPage = normalizedPath === '/words-matters'
  const isFadedPage = normalizedPath === '/faded'
  const isBmwPage = normalizedPath === '/bmw'
  const isGovtBondPage = normalizedPath === '/govt-bond'
  const isUsageMetricsPage = normalizedPath === '/usage-metrics'
  const isEmotechPage = normalizedPath === '/emotech'
  const isSiemensPage = normalizedPath === '/siemens'
  const isInterringPage = normalizedPath === '/interring'
  const isTapsonicPage = normalizedPath === '/tapsonic'
  const isPassionPage = normalizedPath === '/passion'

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

        if (slug === 'govt-bond') {
          const normalizeGovtText = (value = '') =>
            value
              .toLowerCase()
              .replace(/[^a-z0-9\s]/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()

          const mainHeading = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) => {
            const headingText = normalizeGovtText(node.textContent || '')
            return headingText.startsWith('govt bond analyzer')
          })
          if (mainHeading) {
            mainHeading.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
            mainHeading.textContent = (mainHeading.textContent || '').replace(/\s+/g, ' ').trim()
            mainHeading.classList.add('govt-bond-main-title')
            mainHeading.closest('.sqs-row')?.classList.add('govt-bond-hero-title-row')
          }

          const cityVelocityLogoImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find(
            (img) => {
              const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
                img.getAttribute('data-image') || ''
              }`.toLowerCase()
              return refs.includes('1651078066307-4psvi3fvx1k5nvswvbe4')
            }
          )
          const cityVelocityLogoBlock = cityVelocityLogoImage?.closest('.sqs-block-image')
          if (cityVelocityLogoBlock) {
            const cityVelocityLogoAsset = '/site-pages/govt-bond/images/city-velocity-logo-transparent.png'
            if (cityVelocityLogoImage) {
              cityVelocityLogoImage.setAttribute('src', cityVelocityLogoAsset)
              cityVelocityLogoImage.setAttribute('data-image', cityVelocityLogoAsset)
              cityVelocityLogoImage.setAttribute('data-src', cityVelocityLogoAsset)
              cityVelocityLogoImage.setAttribute('data-original', cityVelocityLogoAsset)
              cityVelocityLogoImage.setAttribute('sizes', '100vw')
              cityVelocityLogoImage.removeAttribute('srcset')
            }
            cityVelocityLogoBlock.classList.add('govt-bond-hero-logo')
            cityVelocityLogoBlock.closest('.sqs-row')?.classList.add('govt-bond-hero-title-row')
          }

          const metaHeadings = Array.from(mainContent.querySelectorAll('h1, h2, h3, h4')).filter((heading) => {
            const headingText = normalizeGovtText(heading.textContent || '')
            return (
              headingText === 'my role' ||
              headingText === 'role' ||
              headingText === 'team' ||
              headingText === 'my team' ||
              headingText === 'the team' ||
              headingText === 'timeline'
            )
          })

          const metaRows = new Set(metaHeadings.map((heading) => heading.closest('.sqs-row')).filter(Boolean))
          if (metaRows.size) {
            metaRows.forEach((row) => row.remove())
          } else {
            metaHeadings.forEach((heading) => heading.closest('.sqs-block')?.remove())
          }

          Array.from(mainContent.querySelectorAll('p')).forEach((node) => {
            const text = normalizeGovtText(node.textContent || '')
            if (text === 'feb oct 2022') {
              const row = node.closest('.sqs-row')
              if (row) {
                row.remove()
                return
              }
              const block = node.closest('.sqs-block')
              if (block) {
                block.remove()
                return
              }
              node.remove()
            }
          })

          mainContent.querySelectorAll('p, li, blockquote, h1, h2, h3, h4, h5, h6').forEach((node) => {
            node.classList.add('govt-bond-full-width-copy')
          })

          const introParagraphs = Array.from(mainContent.querySelectorAll('p')).filter((node) => {
            const text = normalizeGovtText(node.textContent || '')
            return (
              text.startsWith('professional financial applications can present a considerable obstacle') ||
              text.startsWith(
                'one such tool available to global institutional traders on citivelocity is the govt bond analyzer'
              )
            )
          })
          introParagraphs.forEach((node) => node.classList.add('govt-bond-intro-copy'))

          const introRow = introParagraphs[0]?.closest('.sqs-row')
          if (introRow) {
            introRow.classList.add('govt-bond-intro-row')
            Array.from(introRow.querySelectorAll(':scope > .col')).forEach((col) => {
              const hasMeaningfulContent = col.querySelector(
                'h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote, .sqs-block-image, .sqs-video-wrapper, iframe, video'
              )
              if (!hasMeaningfulContent || col.classList.contains('sqs-col-0') || col.classList.contains('span-0')) {
                col.remove()
              }
            })
          }

          const problemHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) => {
            const headingText = normalizeGovtText(node.textContent || '')
            return (
              headingText.includes('problem') &&
              headingText.includes('various entry points result in disjointed tools')
            )
          })
          if (problemHeading) {
            problemHeading.classList.add('govt-bond-problem-heading')
          }

          const layoutHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) => {
            const headingText = normalizeGovtText(node.textContent || '')
            return headingText.includes('layout') && headingText.includes('building hierarchies to break down functions in complex systems')
          })
          if (layoutHeading) {
            layoutHeading.classList.add('govt-bond-layout-heading')
          }

          const widgetsHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) => {
            const headingText = normalizeGovtText(node.textContent || '')
            return (
              headingText.includes('widgets') &&
              headingText.includes('data visulisation and butterfly calculation') &&
              headingText.includes('embedded in widgets')
            )
          })
          if (widgetsHeading) {
            widgetsHeading.classList.add('govt-bond-widgets-heading')
          }

          const problemImageCaption = Array.from(
            mainContent.querySelectorAll('.image-caption p, figcaption, .image-caption-wrapper p')
          ).find((node) => {
            const text = normalizeGovtText(node.textContent || '')
            return text.includes('developed government bond analytical tools') && text.includes('positioned')
          })
          const problemImageBlock = problemImageCaption?.closest('.sqs-block-image')
          if (problemImageBlock) {
            problemImageBlock.classList.add('govt-bond-problem-media')
          }
        }

        if (slug === 'bmw') {
          const normalizeHeadingText = (value) =>
            (value || '')
              .replace(/\s*[—–-]+\s*$/, '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()

          mainContent.querySelectorAll('p, li').forEach((node) => {
            node.classList.add('bmw-full-width-copy')
          })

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
          const industryCopy = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith('due to the nda')
          )

          const industryHeadingBlock = industryHeading?.closest('.sqs-block')
          const industryCopyBlock = industryCopy?.closest('.sqs-block')
          if (industryHeadingBlock) industryHeadingBlock.remove()
          if (industryCopyBlock && industryCopyBlock !== industryHeadingBlock) industryCopyBlock.remove()

          const industryIconImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('layer+1.png')
          })
          if (industryIconImage) {
            const carNoBgAsset = '/site-pages/bmw/images/car-transparent.webp'
            industryIconImage.setAttribute('src', carNoBgAsset)
            industryIconImage.setAttribute('data-image', carNoBgAsset)
            industryIconImage.setAttribute('data-src', carNoBgAsset)
            industryIconImage.setAttribute('data-original', carNoBgAsset)
            industryIconImage.setAttribute('sizes', '100vw')
            industryIconImage.removeAttribute('srcset')
          }
          const industryIconBlock = industryIconImage?.closest('.sqs-block-image')
          const industryIconRootBlock = industryIconBlock?.closest('.sqs-block')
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

          const educationRootBlock = educationHeading?.closest('.sqs-block') || educationNote?.closest('.sqs-block')
          if (industryIconRootBlock && educationRootBlock) {
            educationRootBlock.insertAdjacentElement('afterend', industryIconRootBlock)
          }

          const gameIconImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('game-center-isometric-illustration')
          })
          if (gameIconImage) {
            const gameNoBgAsset = '/site-pages/bmw/images/game-transparent.webp'
            gameIconImage.setAttribute('src', gameNoBgAsset)
            gameIconImage.setAttribute('data-image', gameNoBgAsset)
            gameIconImage.setAttribute('data-src', gameNoBgAsset)
            gameIconImage.setAttribute('data-original', gameNoBgAsset)
            gameIconImage.setAttribute('sizes', '100vw')
            gameIconImage.removeAttribute('srcset')
          }
          const gameIconBlock = gameIconImage?.closest('.sqs-block-image')
          const gameIconRootBlock = gameIconBlock?.closest('.sqs-block')
          if (gameIconBlock) gameIconBlock.classList.add('bmw-game-icon')

          const gameHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            normalizeHeadingText(node.textContent).includes('china game market overview, present and outlook')
          )
          if (gameHeading) gameHeading.classList.add('bmw-game-heading')

          const gameRootBlock = gameHeading?.closest('.sqs-block')
          if (gameIconRootBlock && gameRootBlock) {
            gameRootBlock.insertAdjacentElement('afterend', gameIconRootBlock)
          }
        }

        if (slug === 'charting') {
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
              carousel.setAttribute('aria-label', 'Charting examples carousel')

              const track = doc.createElement('div')
              track.className = 'charting-carousel-track'
              track.setAttribute('aria-live', 'off')

              const looped = [...uniqueUrls, ...uniqueUrls]
              looped.forEach((url, idx) => {
                const item = doc.createElement('figure')
                item.className = 'charting-carousel-item'

                const image = doc.createElement('img')
                image.setAttribute('src', url)
                image.setAttribute('alt', `Charting example ${idx % uniqueUrls.length + 1}`)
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
            ['charting 3.0:', 'charting:'].some((needle) =>
              (node.textContent || '').toLowerCase().includes(needle)
            )
          )
          if (chartingMainHeading) {
            chartingMainHeading.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
            chartingMainHeading.textContent = (chartingMainHeading.textContent || '')
              .replace(/\bcharting\s*3\.0\b/gi, 'Charting')
              .replace(/\s+/g, ' ')
              .trim()
            chartingMainHeading.classList.add('charting-main-title', 'charting-full-width-text')
          }

          mainContent.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading) => {
            const walker = doc.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
            while (walker.nextNode()) {
              walker.currentNode.textContent = (walker.currentNode.textContent || '').replace(
                /(\bcase\s*study)\s*#\s*(\d+)/gi,
                '$1 $2'
              )
            }
          })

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
            const titleIntro = `A redesign case study for Citi's FX hedging workflow, built to replace a spreadsheet-heavy process with a structured digital journey. At project kickoff, the team had no polished product brief, only fragmented Excel samples, rate-booking rules, and operational constraints from multiple desks. We translated that complexity into a clear end-to-end experience covering portfolio review, self-hedge execution, and client onboarding. The design focused on three outcomes: reducing manual handoffs between teams, improving real-time visibility of risk and pricing context, and making day-to-day operations easier for users with deep finance knowledge but limited tolerance for complicated tools. We simplified the information architecture, aligned screens to the actual decision sequence traders follow, and introduced step-by-step guidance for clients during upload, rate confirmation, and booking actions. Beyond visual cleanup, the redesign also improves governance readiness by surfacing key checkpoints, exceptions, and responsibility boundaries at each stage. This means fewer back-and-forth emails, less duplicated validation, and stronger confidence in execution quality under real trading pressure.`
            const nextBlockParagraph = haloMainTitle.parentElement?.querySelector('p')
            if (nextBlockParagraph) {
              nextBlockParagraph.textContent = titleIntro
              nextBlockParagraph.classList.add('halo-title-intro', 'halo-full-width-copy')
            } else {
              const introParagraph = doc.createElement('p')
              introParagraph.textContent = titleIntro
              introParagraph.className = 'halo-title-intro halo-full-width-copy'
              haloMainTitle.insertAdjacentElement('afterend', introParagraph)
            }
          }

          const appearanceCaption = Array.from(mainContent.querySelectorAll('.image-caption p')).find((node) =>
            (node.textContent || '').toLowerCase().includes('apprenance of hedging asset and loan origination tool')
          )
          if (appearanceCaption) {
            const imageBlock = appearanceCaption.closest('.sqs-block-image')
            if (imageBlock) imageBlock.classList.add('halo-tool-preview')
          }

          const normalizeMetaText = (value = '') =>
            value
              .toLowerCase()
              .replace(/[^a-z0-9\s]/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()

          const metaHeadings = Array.from(mainContent.querySelectorAll('h1, h2, h3, h4')).filter((node) => {
            const text = normalizeMetaText(node.textContent || '')
            return text === 'my role' || text === 'role' || text === 'my team' || text === 'team'
          })
          const roleTeamRows = new Set(metaHeadings.map((heading) => heading.closest('.sqs-row')).filter(Boolean))

          if (roleTeamRows.size) {
            roleTeamRows.forEach((row) => row.remove())
          } else {
            metaHeadings.forEach((heading) => heading.closest('.sqs-block')?.remove())
          }

          const swapHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes('understanding swap: fixed vs. floating loan rates')
          )
          if (swapHeading) {
            swapHeading.textContent = 'Understanding Swap: Fixed vs. Floating Loan Rates'
            swapHeading.classList.add('halo-left-heading')
            const swapBlock = swapHeading.closest('.sqs-block')
            const swapIntroParagraph = Array.from(swapBlock?.querySelectorAll('p') || []).find((node) =>
              (node.textContent || '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase()
                .startsWith('a loan swap between fixed rates and floating rates is a financial agreement')
            )
            if (swapIntroParagraph && !swapBlock?.querySelector('.halo-swap-rate-stack')) {
              const rateStack = doc.createElement('div')
              rateStack.className = 'halo-swap-rate-stack'

              const fixedParagraph = doc.createElement('p')
              fixedParagraph.innerHTML =
                "<strong>Fixed Rate:</strong> One party agrees to pay a set interest rate, like 5%, for the entire term of the loan. This means they'll always pay 5% each year, no matter if market rates go up or down."

              const floatingParagraph = doc.createElement('p')
              floatingParagraph.innerHTML =
                '<strong>Floating Rate:</strong> The other party agrees to pay an interest rate that can change. For example, they might pay the benchmark rate (like 3% LIBOR) plus an extra 2%, meaning their rate could start at 5% but change if LIBOR goes up or down. So, if LIBOR rises to 4%, their rate would jump to 6%.'

              rateStack.appendChild(fixedParagraph)
              rateStack.appendChild(floatingParagraph)
              swapIntroParagraph.insertAdjacentElement('afterend', rateStack)
            }

            Array.from(mainContent.querySelectorAll('p')).forEach((node) => {
              const text = (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
              const isLegacyFixed = text.startsWith('fixed rate') && text.includes('one party agrees to pay a set interest rate')
              const isLegacyFloating =
                text.startsWith('floating rate') && text.includes('the other party agrees to pay an interest rate that can change')
              if ((isLegacyFixed || isLegacyFloating) && !node.closest('.halo-swap-rate-stack')) {
                node.closest('.sqs-block')?.remove()
              }
            })

            if (swapBlock && !mainContent.querySelector('.halo-swap-visual')) {
              const visualBlock = doc.createElement('div')
              visualBlock.className = 'sqs-block html-block sqs-block-html halo-swap-visual-block'

              const content = doc.createElement('div')
              content.className = 'sqs-block-content'

              const figure = doc.createElement('figure')
              figure.className = 'halo-swap-visual'

              const image = doc.createElement('img')
              image.setAttribute('src', HALO_SWAP_WIKI_IMAGE)
              image.setAttribute(
                'alt',
                'Vanilla interest rate swap flow (fixed versus floating) from Wikimedia Commons.'
              )
              image.classList.add('halo-swap-visual-image')
              image.setAttribute('loading', 'lazy')
              image.setAttribute('decoding', 'async')

              const caption = doc.createElement('figcaption')
              caption.append('Source: ')
              const sourceLink = doc.createElement('a')
              sourceLink.setAttribute('href', HALO_SWAP_WIKI_SOURCE)
              sourceLink.setAttribute('target', '_blank')
              sourceLink.setAttribute('rel', 'noreferrer')
              sourceLink.textContent = 'Wikimedia Commons'
              caption.append(sourceLink)
              caption.append(' (Vanilla interest rate swap with bank, author: Suicup, license: CC BY-SA 3.0).')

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
              text: '1.Manual and time-consuming process:Booking still depends on spreadsheet handoffs and email confirmations, which slows execution and increases error risk.',
            },
            {
              match: '2. fragmented information display',
              text: '2.Fragmented information display:Portfolio, pricing, and risk data live in separate tools, so users struggle to see a single source of truth.',
            },
            {
              match: '3. limited client control and visibility',
              text: '3.Limited client control and visibility:Clients cannot directly track rate changes and hedge status in real time, creating unnecessary dependency on internal teams.',
            },
          ]

          if (problemHeading && !problemHeading.parentElement?.querySelector('.halo-problem-stack')) {
            const problemStack = doc.createElement('div')
            problemStack.className = 'halo-problem-stack'
            conciseProblemItems.forEach((item) => {
              const paragraph = doc.createElement('p')
              paragraph.innerHTML = item.text
              problemStack.appendChild(paragraph)
            })
            problemHeading.insertAdjacentElement('afterend', problemStack)
          }
          Array.from(mainContent.querySelectorAll('p')).forEach((node) => {
            const text = (node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
            const isLegacyProblemItem = conciseProblemItems.some((item) => text.startsWith(item.match))
            if (isLegacyProblemItem && !node.closest('.halo-problem-stack')) {
              node.closest('.sqs-block')?.remove()
            }
          })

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

          const clientManagementHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            (node.textContent || '').toLowerCase().includes('03 client management')
          )
          if (clientManagementHeading) clientManagementHeading.classList.add('halo-left-heading')

          const clientManagementImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('cda.png') || refs.includes('9f55624e-5bfd-41ba-9313-00253538bf95')
          })
          if (clientManagementImage) {
            const localClientImagePath = '/site-pages/hedging-asset-loan-origination/images/client-management-cda.webp'
            clientManagementImage.setAttribute('src', localClientImagePath)
            clientManagementImage.setAttribute('data-src', localClientImagePath)
            clientManagementImage.setAttribute('data-image', localClientImagePath)
            clientManagementImage.setAttribute('loading', 'eager')
            clientManagementImage.setAttribute('fetchpriority', 'high')
            clientManagementImage.removeAttribute('srcset')
            clientManagementImage.closest('.sqs-block-image')?.classList.add('halo-client-management-image')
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
            const fixBlock = fixHeading.closest('.sqs-block')
            if (fixBlock) fixBlock.classList.add('halo-fix-block')
          }
        }

        if (slug === 'usage-metrics') {
          const normalizeUsageText = (value = '') => value.replace(/\s+/g, ' ').trim().toLowerCase()

          const isSpacerOnlyCol = (col) => {
            const hasContent = col.querySelector(
              '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
            )
            if (hasContent) return false
            return !!col.querySelector('.spacer-block, .sqs-block-spacer')
          }

          const hasUsefulRowContent = (row) =>
            !!row?.querySelector('.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote')

          const getNextRow = (startRow, stopRow = null) => {
            let next = startRow?.nextElementSibling || null
            while (next) {
              if (stopRow && next === stopRow) return null
              if (next.classList.contains('sqs-row')) return next
              next = next.nextElementSibling
            }
            return null
          }

          const cleanupRow = (row) => {
            if (!row) return
            Array.from(row.querySelectorAll(':scope > .col')).forEach((col) => {
              const hasContent = col.querySelector(
                '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
              )
              if (!hasContent && col.querySelector('.spacer-block, .sqs-block-spacer')) col.remove()
            })
            if (!hasUsefulRowContent(row)) row.remove()
          }

          const safeInsertBefore = (parent, node, referenceNode = null) => {
            if (!parent || !node) return false
            if (referenceNode && referenceNode.parentElement !== parent) return false
            parent.insertBefore(node, referenceNode || null)
            return true
          }

          const findTopLevelChild = (node, container) => {
            if (!node || !container) return null
            let cursor = node
            while (cursor && cursor.parentElement !== container) {
              cursor = cursor.parentElement
            }
            return cursor?.parentElement === container ? cursor : null
          }

          const usageMainHeading = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            normalizeUsageText(node.textContent || '').includes('usage metrics')
          )
          if (usageMainHeading) {
            usageMainHeading.classList.add('usage-main-title')
            usageMainHeading.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
            usageMainHeading.textContent = (usageMainHeading.textContent || '').replace(/\s+/g, ' ').trim()
            usageMainHeading.closest('.sqs-block')?.classList.add('usage-intro-block')
          }

          const usageIntroFollowup = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            normalizeUsageText(node.textContent || '').startsWith('to overcome this challenge, we have developed a user-friendly data exploration')
          )
          if (usageIntroFollowup) usageIntroFollowup.classList.add('usage-intro-followup')

          const usageMetaRows = new Set()
          Array.from(mainContent.querySelectorAll('h1, h2, h3, h4')).forEach((heading) => {
            const text = normalizeUsageText(heading.textContent || '')
            const isMetaHeading =
              text.includes('my role') || text.includes('the team') || text.includes('timeline')
            if (!isMetaHeading) return

            const col = heading.closest('.col')
            if (!col) return
            const row = col.closest('.sqs-row')
            if (row) usageMetaRows.add(row)
            col.remove()
          })
          usageMetaRows.forEach((row) => cleanupRow(row))

          mainContent.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote, figcaption').forEach((node) => {
            node.classList.add('usage-full-width-copy')
          })
          mainContent.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote').forEach((node) => {
            if (node.style?.marginLeft) node.style.removeProperty('margin-left')
          })

          // Remove decorative gradient/dot divider strips (Frame 1) from this page.
          mainContent.querySelectorAll('.sqs-block-image img').forEach((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            const isFrameDivider =
              refs.includes('1624104845620-3xytke7txuoqcm8y5krm') && (refs.includes('frame%2b1.jpg') || refs.includes('frame+1.jpg'))
            if (!isFrameDivider) return
            const block = img.closest('.sqs-block')
            if (block) block.remove()
          })

          // Remove the usage dashboard overview screenshot requested by user.
          mainContent.querySelectorAll('.sqs-block-image img').forEach((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            const isDashboardOverviewShot =
              refs.includes('a1f14edc-c990-4647-af96-9bc80b9b7d24') ||
              refs.includes('frame+6+%282%29.png') ||
              refs.includes('frame+6+(2).png')
            if (!isDashboardOverviewShot) return
            const row = img.closest('.sqs-row')
            const block = img.closest('.sqs-block')
            if (block) block.remove()
            cleanupRow(row)
          })

          const searchBrowseRow = Array.from(mainContent.querySelectorAll('.sqs-row')).find((row) => {
            const nonSpacerCols = Array.from(row.querySelectorAll(':scope > .col')).filter((col) => !isSpacerOnlyCol(col))
            if (nonSpacerCols.length < 2) return false

            const hasSearchCol = nonSpacerCols.some((col) => normalizeUsageText(col.textContent || '').includes('search view'))
            const hasBrowseCol = nonSpacerCols.some((col) => normalizeUsageText(col.textContent || '').includes('browse view'))
            const hasImagePair =
              nonSpacerCols.filter((col) => {
                const colText = normalizeUsageText(col.textContent || '')
                return (colText.includes('search view') || colText.includes('browse view')) && col.querySelector('.sqs-block-image')
              }).length >= 2

            return hasSearchCol && hasBrowseCol && hasImagePair
          })
          if (searchBrowseRow) {
            searchBrowseRow.classList.add('usage-search-browse-row')
            Array.from(searchBrowseRow.querySelectorAll(':scope > .col')).forEach((col) => {
              if (isSpacerOnlyCol(col)) {
                col.remove()
                return
              }

              const colText = normalizeUsageText(col.textContent || '')
              if (!colText.includes('search view') && !colText.includes('browse view')) return

              col.classList.add('usage-search-browse-col')

              const mediaBlocks = Array.from(
                col.querySelectorAll(':scope > .sqs-block.sqs-block-image, :scope > .sqs-block.image-block')
              )
              mediaBlocks.forEach((block) => block.classList.add('usage-search-browse-media'))

              const htmlBlocks = Array.from(
                col.querySelectorAll(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block')
              )
              htmlBlocks.forEach((block) => {
                const blockText = normalizeUsageText(block.textContent || '')
                if (!blockText) {
                  block.remove()
                  return
                }
                block.classList.add('usage-search-browse-copy')
                col.appendChild(block)
              })
            })
          }

          const usageHostCol = mainContent.querySelector('.sqs-layout > .row.sqs-row > .col')
          if (usageHostCol) {
            const usageDashboardSummaryBlock = Array.from(
              usageHostCol.querySelectorAll(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block')
            ).find((block) =>
              normalizeUsageText(block.textContent || '').startsWith('after build search query, display usage dashboard')
            )
            if (usageDashboardSummaryBlock) usageDashboardSummaryBlock.remove()

            const terminologyBlock = Array.from(
              usageHostCol.querySelectorAll(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block')
            ).find((block) => {
              const text = normalizeUsageText(block.textContent || '')
              return text.includes('attribute (region)') && text.includes('entity (nam, emea, apac)')
            })

            const findTerminologyMediaRow = (startNode) => {
              let cursor = startNode?.nextElementSibling || null
              while (cursor) {
                const cursorText = normalizeUsageText(cursor.textContent || '')
                if (
                  cursor.matches('.sqs-block.sqs-block-html, .sqs-block.html-block') &&
                  cursorText.includes('problem overview')
                ) {
                  return null
                }

                if (cursor.classList.contains('sqs-row')) {
                  Array.from(cursor.querySelectorAll(':scope > .col')).forEach((col) => {
                    if (isSpacerOnlyCol(col)) col.remove()
                  })

                  const cols = Array.from(cursor.querySelectorAll(':scope > .col'))
                  const hasTextCol = cols.some((col) =>
                    col.querySelector(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block')
                  )
                  const hasImageCol = cols.some((col) =>
                    col.querySelector(':scope > .sqs-block.sqs-block-image, :scope > .sqs-block.image-block')
                  )
                  if (hasImageCol && !hasTextCol) return cursor
                }

                cursor = cursor.nextElementSibling
              }
              return null
            }

            if (terminologyBlock) {
              const terminologyMediaRow = findTerminologyMediaRow(terminologyBlock)
              const mediaSourceCol = terminologyMediaRow
                ? Array.from(terminologyMediaRow.querySelectorAll(':scope > .col')).find((col) =>
                    col.querySelector(':scope > .sqs-block.sqs-block-image, :scope > .sqs-block.image-block')
                  )
                : null

              if (terminologyMediaRow && mediaSourceCol) {
                const mediaBlocks = Array.from(
                  mediaSourceCol.querySelectorAll(':scope > .sqs-block.sqs-block-image, :scope > .sqs-block.image-block')
                )
                if (mediaBlocks.length) {
                  const terminologyRow = document.createElement('div')
                  terminologyRow.className = 'row sqs-row usage-terminology-row'

                  const textCol = document.createElement('div')
                  textCol.className = 'col sqs-col-6 span-6 usage-terminology-text-col'

                  const mediaCol = document.createElement('div')
                  mediaCol.className = 'col sqs-col-6 span-6 usage-terminology-media-col'

                  terminologyBlock.classList.add('usage-terminology-copy')
                  textCol.appendChild(terminologyBlock)

                  mediaBlocks.forEach((block) => {
                    block.classList.add('usage-terminology-media')
                    mediaCol.appendChild(block)
                  })

                  terminologyRow.appendChild(textCol)
                  terminologyRow.appendChild(mediaCol)
                  const inserted = safeInsertBefore(usageHostCol, terminologyRow, terminologyMediaRow)
                  if (inserted) terminologyMediaRow.remove()
                }
              }
            }

            const problemSummaryBlocks = Array.from(
              usageHostCol.querySelectorAll(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block')
            ).filter((block) => {
              const text = normalizeUsageText(block.textContent || '')
              return /0[1-3]\s+users/.test(text) && text.includes('problem') && text.includes('design goal')
            })

            const isProblemSummaryBlock = (node) => {
              if (!node?.matches?.('.sqs-block.sqs-block-html, .sqs-block.html-block')) return false
              const text = normalizeUsageText(node.textContent || '')
              return /0[1-3]\s+users/.test(text) && text.includes('problem') && text.includes('design goal')
            }

            const findNextProblemMediaSection = (startNode) => {
              const textBlocks = []
              let cursor = startNode.nextElementSibling
              while (cursor) {
                const cursorText = normalizeUsageText(cursor.textContent || '')
                if (
                  cursor.matches('.sqs-block.sqs-block-html, .sqs-block.html-block') &&
                  cursorText.startsWith('design: step back and replicate users')
                ) {
                  return { row: null, textBlocks }
                }

                if (isProblemSummaryBlock(cursor)) {
                  return { row: null, textBlocks }
                }

                if (cursor.classList.contains('sqs-row')) {
                  const mediaCol = Array.from(cursor.querySelectorAll(':scope > .col')).find((col) =>
                    col.querySelector(':scope > .sqs-block.sqs-block-image, :scope > .sqs-block.image-block')
                  )
                  if (mediaCol) return { row: cursor, textBlocks }
                }

                if (cursor.matches('.sqs-block.sqs-block-html, .sqs-block.html-block')) {
                  textBlocks.push(cursor)
                }
                cursor = cursor.nextElementSibling
              }
              return { row: null, textBlocks }
            }

            problemSummaryBlocks.forEach((summaryBlock) => {
              const { row: targetRow, textBlocks } = findNextProblemMediaSection(summaryBlock)
              if (!targetRow) return

              // Move the visual section row to the text anchor position so each 01/02/03 section stays contiguous.
              safeInsertBefore(usageHostCol, targetRow, summaryBlock)

              Array.from(targetRow.querySelectorAll(':scope > .col')).forEach((col) => {
                if (isSpacerOnlyCol(col)) col.remove()
              })

              const rowCols = Array.from(targetRow.querySelectorAll(':scope > .col'))
              const mediaCol =
                rowCols.find((col) =>
                  col.querySelector(':scope > .sqs-block.sqs-block-image, :scope > .sqs-block.image-block')
                ) || null
              let textCol =
                rowCols.find(
                  (col) =>
                    col.querySelector(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block') &&
                    !col.querySelector(':scope > .sqs-block.sqs-block-image, :scope > .sqs-block.image-block')
                ) || null

              if (!mediaCol) return

              if (!textCol) {
                textCol = document.createElement('div')
                textCol.className = 'col sqs-col-6 span-6 usage-problem-text-col'
                safeInsertBefore(targetRow, textCol, mediaCol)
              }

              const blocksForText = [summaryBlock, ...textBlocks].filter((block) => block?.parentElement)
              const insertAnchor =
                textCol.querySelector(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block') || textCol.firstChild

              blocksForText.forEach((block) => {
                block.classList.add('usage-problem-section-copy')
                const inserted = insertAnchor ? safeInsertBefore(textCol, block, insertAnchor) : false
                if (!inserted) textCol.appendChild(block)
                block
                  .querySelectorAll('h1, h2, h3, h4, p, li')
                  .forEach((node) => node.classList.add('usage-full-width-copy'))
              })

              targetRow.classList.add('usage-problem-row')
              const summaryText = normalizeUsageText(summaryBlock.textContent || '')
              if (summaryText.includes('02 users')) targetRow.classList.add('usage-problem-row-02')
              if (summaryText.includes('03 users')) targetRow.classList.add('usage-problem-row-03')
              textCol.classList.add('usage-problem-text-col')
              mediaCol.classList.add('usage-problem-media-col')
              mediaCol.querySelectorAll('.sqs-block-image').forEach((block) => block.classList.add('usage-problem-media'))
            })

            const problemOneTextSnippets = [
              '01 users wants to see all 8 regions but current design only display 3',
              'problem: displaying all attributes can limit the number of entities presented design goal: display more featured entities in ui',
              'as we added more filters, the browse drawer expanded to over 32 attributes and over 100 entities',
              'for example, a user may want to see all 8 supercountries in the region attribute, but the current design only displays 3',
            ]

            Array.from(usageHostCol.querySelectorAll('.sqs-block.sqs-block-html, .sqs-block.html-block')).forEach((block) => {
              if (block.closest('.usage-problem-text-col')) return
              const text = normalizeUsageText(block.textContent || '')
              if (!text) return
              const shouldRemoveProblemOneGhostBlock = problemOneTextSnippets.some((snippet) => text.includes(snippet))
              if (shouldRemoveProblemOneGhostBlock) block.remove()
            })
          }

          const stripInlineLeftMargin = (root) => {
            if (!root) return
            const targets = []
            if (root.matches?.('h1, h2, h3, h4, h5, h6, p, li, blockquote')) targets.push(root)
            targets.push(...root.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote'))
            targets.forEach((node) => {
              if (node.style?.marginLeft) node.style.removeProperty('margin-left')
            })
          }

          const isTopLevelNodeBetween = (node, startNode, endNode = null) => {
            if (!node || !startNode) return false
            if (node === startNode) return true
            const afterStart = !!(startNode.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)
            const beforeEnd = endNode ? !!(node.compareDocumentPosition(endNode) & Node.DOCUMENT_POSITION_FOLLOWING) : true
            return afterStart && beforeEnd
          }

          const allHeadings = Array.from(mainContent.querySelectorAll('h1, h2, h3, h4'))
          const problemOverviewHeading = allHeadings.find((heading) =>
            normalizeUsageText(heading.textContent || '').includes('problem overview')
          )
          const problemThreeHeading = allHeadings.find((heading) => {
            const text = normalizeUsageText(heading.textContent || '')
            return text.includes('03 users') && text.includes('result in no results')
          })
          const designHeading = allHeadings.find((heading) =>
            normalizeUsageText(heading.textContent || '').includes('design: step back and replicate users')
          )
          const deliverHeading = allHeadings.find((heading) =>
            normalizeUsageText(heading.textContent || '').startsWith('deliver:')
          )
          const feedbackHeading = allHeadings.find((heading) =>
            normalizeUsageText(heading.textContent || '').startsWith('feedback:')
          )
          if (problemOverviewHeading) problemOverviewHeading.classList.add('usage-problem-overview-heading')
          if (problemThreeHeading) problemThreeHeading.classList.add('usage-problem-03-heading')
          if (deliverHeading) deliverHeading.classList.add('usage-deliver-heading')

          if (usageHostCol && deliverHeading && !usageHostCol.querySelector('.usage-deliver-media-row')) {
            const deliverStartNode = deliverHeading.closest('.sqs-block, .sqs-row')
            const deliverEndNode = feedbackHeading?.closest('.sqs-block, .sqs-row') || null
            const deliverImageBlocks = []

            let cursor = deliverStartNode?.nextElementSibling || null
            while (cursor) {
              if (deliverEndNode && cursor === deliverEndNode) break

              if (cursor.matches('.sqs-block.sqs-block-image, .sqs-block.image-block')) {
                deliverImageBlocks.push(cursor)
              }

              if (cursor.classList.contains('sqs-row')) {
                Array.from(cursor.querySelectorAll(':scope > .col')).forEach((col) => {
                  if (isSpacerOnlyCol(col)) col.remove()
                })
                const rowImages = Array.from(
                  cursor.querySelectorAll(':scope > .col > .sqs-block.sqs-block-image, :scope > .col > .sqs-block.image-block')
                )
                deliverImageBlocks.push(...rowImages)
              }

              cursor = cursor.nextElementSibling
            }

            const uniqueDeliverImages = deliverImageBlocks.filter((block, index, arr) => arr.indexOf(block) === index)
            if (uniqueDeliverImages.length >= 2) {
              const firstImageBlock = uniqueDeliverImages[0]
              const secondImageBlock = uniqueDeliverImages[1]
              const firstSourceRow = firstImageBlock.closest('.sqs-row')
              const secondSourceRow = secondImageBlock.closest('.sqs-row')
              const firstTopLevelNode = findTopLevelChild(firstSourceRow || firstImageBlock, usageHostCol)
              const feedbackTopLevelNode = findTopLevelChild(deliverEndNode, usageHostCol)
              const insertAnchor = firstTopLevelNode || feedbackTopLevelNode || null

              const deliverMediaRow = document.createElement('div')
              deliverMediaRow.className = 'row sqs-row usage-deliver-media-row'

              const leftCol = document.createElement('div')
              leftCol.className = 'col sqs-col-6 span-6 usage-deliver-media-col'

              const rightCol = document.createElement('div')
              rightCol.className = 'col sqs-col-6 span-6 usage-deliver-media-col'

              firstImageBlock.classList.add('usage-deliver-media')
              secondImageBlock.classList.add('usage-deliver-media')
              leftCol.appendChild(firstImageBlock)
              rightCol.appendChild(secondImageBlock)
              deliverMediaRow.appendChild(leftCol)
              deliverMediaRow.appendChild(rightCol)

              const inserted = safeInsertBefore(usageHostCol, deliverMediaRow, insertAnchor)
              if (!inserted) usageHostCol.appendChild(deliverMediaRow)
              cleanupRow(firstSourceRow)
              if (secondSourceRow && secondSourceRow !== firstSourceRow) cleanupRow(secondSourceRow)
            }
          }

          if (usageHostCol && feedbackHeading) {
            const feedbackStartNode = feedbackHeading.closest('.sqs-block, .sqs-row')
            let cursor = feedbackStartNode?.nextElementSibling || null

            while (cursor) {
              const cursorText = normalizeUsageText(cursor.textContent || '')
              if (
                cursor.matches('.sqs-block.sqs-block-html, .sqs-block.html-block') &&
                cursorText.startsWith('future scope:')
              ) {
                break
              }

              if (cursor.classList.contains('sqs-row')) {
                Array.from(cursor.querySelectorAll(':scope > .col')).forEach((col) => {
                  if (isSpacerOnlyCol(col)) col.remove()
                })

                const rowCols = Array.from(cursor.querySelectorAll(':scope > .col'))
                const textCols = rowCols.filter((col) =>
                  col.querySelector(':scope > .sqs-block.sqs-block-html, :scope > .sqs-block.html-block')
                )
                const has68 = textCols.some((col) =>
                  normalizeUsageText(col.textContent || '').includes('68% increase in satisfaction rate')
                )
                const has37 = textCols.some((col) =>
                  normalizeUsageText(col.textContent || '').includes('37% reduce in api calls')
                )

                if (has68 && has37) {
                  cursor.classList.add('usage-feedback-row')
                  textCols.forEach((col) => {
                    col.classList.add('usage-feedback-col')
                    const text = normalizeUsageText(col.textContent || '')
                    if (text.includes('68% increase')) col.classList.add('usage-feedback-col-left')
                    if (text.includes('37% reduce')) col.classList.add('usage-feedback-col-right')
                  })
                  break
                }
              }

              cursor = cursor.nextElementSibling
            }
          }

          if (usageHostCol) {
            const topLevelNodes = Array.from(usageHostCol.children).filter(
              (node) => node.classList?.contains('sqs-block') || node.classList?.contains('sqs-row')
            )

            const problemStartNode = problemOverviewHeading?.closest('.sqs-block, .sqs-row') || null
            const designStartNode = designHeading?.closest('.sqs-block, .sqs-row') || null
            const deliverStartNode = deliverHeading?.closest('.sqs-block, .sqs-row') || null

            if (problemStartNode) {
              topLevelNodes.forEach((node) => {
                if (isTopLevelNodeBetween(node, problemStartNode, designStartNode)) stripInlineLeftMargin(node)
              })
            }

            if (designStartNode) {
              topLevelNodes.forEach((node) => {
                if (isTopLevelNodeBetween(node, designStartNode, deliverStartNode)) stripInlineLeftMargin(node)
              })
            }
          }

          if (designHeading) {
            designHeading.classList.add('usage-design-main-heading')
            const designStartRow = designHeading.closest('.sqs-row')
            const designEndRow = deliverHeading?.closest('.sqs-row') || null

            const isRowBetween = (row) => {
              if (!designStartRow || row === designStartRow) return false
              const afterStart = !!(designStartRow.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING)
              const beforeEnd = designEndRow
                ? !!(row.compareDocumentPosition(designEndRow) & Node.DOCUMENT_POSITION_FOLLOWING)
                : true
              return afterStart && beforeEnd
            }

            Array.from(mainContent.querySelectorAll('.sqs-row'))
              .filter((row) => isRowBetween(row))
              .forEach((row) => {
                Array.from(row.querySelectorAll(':scope > .col')).forEach((col) => {
                  if (isSpacerOnlyCol(col)) col.remove()
                })

                const directCols = Array.from(row.querySelectorAll(':scope > .col'))
                const imageCols = directCols.filter((col) => col.querySelector(':scope > .sqs-block-image'))
                const hasTextCol = directCols.some((col) => col.querySelector(':scope > .sqs-block-html, :scope > .html-block'))

                if (imageCols.length >= 2 && !hasTextCol) {
                  row.classList.add('usage-design-media-row')
                  imageCols.forEach((col) => {
                    col.classList.add('usage-design-media-col')
                    col.querySelectorAll(':scope > .sqs-block-image').forEach((block) => block.classList.add('usage-design-media'))
                  })
                }
              })
          }
        }

        if (slug === 'siri') {
          const normalizeSiriText = (value = '') =>
            value
              .replace(/\s+/g, ' ')
              .replace(/\s*[—–-]+\s*$/, '')
              .trim()

          const toDocOrder = (nodes) =>
            nodes.slice().sort((a, b) => {
              if (a === b) return 0
              return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
            })

          const findImageBlockByMatcher = (matcher) => {
            const image = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
              const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
                img.getAttribute('data-image') || ''
              }`
                .replace(/\s+/g, ' ')
                .toLowerCase()
              return matcher(refs)
            })
            return image?.closest('.sqs-block-image') || null
          }

          const findStepBlock = (stepNumber) =>
            Array.from(mainContent.querySelectorAll('.sqs-block.sqs-block-html, .sqs-block.html-block')).find((block) =>
              normalizeSiriText(block.textContent || '').toLowerCase().startsWith(`step ${stepNumber}`)
            ) || null

          const siriMainTitle = Array.from(mainContent.querySelectorAll('h1, h2')).find((node) =>
            (node.textContent || '').toLowerCase().includes('hey siri')
          )
          if (siriMainTitle) {
            siriMainTitle.textContent = 'Hey Siri, Help me pick a lunar new year gift'
            siriMainTitle.classList.add('siri-main-title')
          }

          const siriLabelRules = [
            { matcher: /^background\b/i, label: 'Background' },
            { matcher: /^challenges?\b/i, label: 'Challenges' },
            { matcher: /^(solution|soluiton)\b/i, label: 'Solution' },
            { matcher: /^design process\b/i, label: 'Design process' },
          ]

          mainContent.querySelectorAll('p, h2, h3').forEach((node) => {
            const text = normalizeSiriText(node.textContent || '')
            if (!text || text.length > 28) return
            const rule = siriLabelRules.find((entry) => entry.matcher.test(text))
            if (!rule) return
            node.textContent = rule.label
            node.classList.add('siri-section-label')
          })

          mainContent.querySelectorAll('h1, h2, h3, p, li, blockquote').forEach((node) => {
            node.classList.add('siri-full-width-copy')
          })

          const siriMockupHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            normalizeSiriText(node.textContent || '').toLowerCase().includes('05. mockups that well merge graphical and voice interface')
          )
          if (siriMockupHeading) {
            siriMockupHeading.textContent = '05. Mockups that well merge graphical and voice interface'
          }

          const siriLabelsToRemove = new Set(['takeaways', 'design process'])
          mainContent.querySelectorAll('p, h2, h3').forEach((node) => {
            if (!siriLabelsToRemove.has(normalizeSiriText(node.textContent || '').toLowerCase())) return
            const block = node.closest('.sqs-block')
            if (block) {
              block.remove()
            } else {
              node.remove()
            }
          })

          const siriBackgroundHeading = Array.from(mainContent.querySelectorAll('h2')).find((node) => {
            const text = normalizeSiriText(node.textContent || '').toLowerCase()
            return (
              text.includes('creating engaging and personalized gift recommendations in siri') ||
              text.includes('creating engaging personal gift recommendation in siri')
            )
          })
          if (siriBackgroundHeading) {
            const backgroundRow = siriBackgroundHeading.closest('.sqs-row')
            const backgroundBlock = siriBackgroundHeading.closest('.sqs-block')
            if (backgroundRow) {
              backgroundRow.remove()
            } else if (backgroundBlock) {
              backgroundBlock.remove()
            } else {
              siriBackgroundHeading.remove()
            }
          }

          const siriSolutionHeading = Array.from(mainContent.querySelectorAll('h2')).find((node) => {
            const text = normalizeSiriText(node.textContent || '').toLowerCase()
            return (
              text.includes('keyword-based gift recommendation via conversational ai') ||
              text.includes('solution: keyword-based gift recommendation via conversational ai')
            )
          })
          if (siriSolutionHeading) {
            const solutionRow = siriSolutionHeading.closest('.sqs-row')
            const solutionBlock = siriSolutionHeading.closest('.sqs-block')
            if (solutionRow) {
              solutionRow.remove()
            } else if (solutionBlock) {
              solutionBlock.remove()
            } else {
              siriSolutionHeading.remove()
            }
          }

          mainContent.querySelectorAll('.sqs-block-image img').forEach((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            if (
              (refs.includes('1624104845620-3xytke7txuoqcm8y5krm') &&
                (refs.includes('frame%2b1.jpg') || refs.includes('frame+1.jpg'))) ||
              refs.includes('5b44330a049e86cae8ae66e5_home_manager.png')
            ) {
              const block = img.closest('.sqs-block')
              if (block) {
                block.remove()
              } else {
                img.remove()
              }
            }
          })

          const siriOverviewSections = [
            {
              key: 'background',
              label: 'Background',
              headingMatcher: 'creating engaging and personalized gift recommendations in siri',
              headingText: 'Creating engaging personal gift recommendation in Siri',
            },
            {
              key: 'challenges',
              label: 'Challenges',
              headingMatcher: 'how do we normalize the gift recommendations process in the form of voice assistant',
              headingText: 'How do we normalize the gift recommendation process in voice assistant form?',
            },
            {
              key: 'solution',
              label: 'Solution',
              headingMatcher: 'keyword-based gift recommendation via conversational ai',
              headingText: 'Keyword-based gift recommendation via conversational AI',
            },
          ]

          siriOverviewSections.forEach(({ key, label, headingMatcher, headingText }) => {
            const heading = Array.from(mainContent.querySelectorAll('h2')).find((node) =>
              normalizeSiriText(node.textContent || '').toLowerCase().includes(headingMatcher)
            )
            if (!heading) return

            heading.textContent = `${label}: ${headingText}`
            heading.classList.add('siri-overview-heading', `siri-overview-heading--${key}`)

            const headingScope = heading.parentElement
            if (headingScope) {
              Array.from(headingScope.querySelectorAll('p.siri-section-label')).forEach((node) => {
                if (normalizeSiriText(node.textContent || '').toLowerCase() === label.toLowerCase()) {
                  node.remove()
                }
              })
            }

            const overviewRow = heading.closest('.sqs-row')
            if (overviewRow) overviewRow.classList.add('siri-overview-row', `siri-overview-row--${key}`)
          })

          mainContent.querySelectorAll('h2, h3').forEach((heading) => {
            const headingText = normalizeSiriText(heading.textContent || '')
            const stepMatch = headingText.match(/^(\d{2})\./)
            if (!stepMatch) return

            const stepNumber = Number(stepMatch[1])
            heading.classList.add('siri-process-step-heading', `siri-process-step-heading--${stepNumber}`)

            const stepRow = heading.closest('.sqs-row')
            if (stepRow && stepNumber >= 1 && stepNumber <= 3) {
              stepRow.classList.add('siri-process-text-row', `siri-process-text-row--${stepNumber}`)
            }
          })

          ;[1, 2, 3].forEach((stepNumber) => {
            if (mainContent.querySelector(`.siri-process-text-row--${stepNumber}.siri-process-text-row--rebuilt`)) return

            const stepHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
              normalizeSiriText(node.textContent || '').startsWith(String(stepNumber).padStart(2, '0') + '.')
            )
            if (!stepHeading) return

            const sourceRow = stepHeading.closest('.sqs-row')
            const headingBlock = stepHeading.closest('.sqs-block')
            if (!sourceRow || !headingBlock) return

            const bodyBlock = Array.from(sourceRow.querySelectorAll('.sqs-block.sqs-block-html, .sqs-block.html-block'))
              .filter((block) => block !== headingBlock)
              .find((block) => {
                const firstParagraph = block.querySelector('p')
                if (!firstParagraph) return false
                const text = normalizeSiriText(block.textContent || '').toLowerCase()
                if (!text) return false
                if (/^\d{2}\./.test(text)) return false
                return true
              })

            if (!bodyBlock) return

            const rebuiltRow = doc.createElement('div')
            rebuiltRow.className = `row sqs-row siri-process-text-row siri-process-text-row--${stepNumber} siri-process-text-row--rebuilt`

            const headingCol = doc.createElement('div')
            headingCol.className = 'col sqs-col-6 span-6 siri-process-text-col siri-process-text-col--heading'

            const bodyCol = doc.createElement('div')
            bodyCol.className = 'col sqs-col-6 span-6 siri-process-text-col siri-process-text-col--body'

            headingCol.appendChild(headingBlock)
            bodyCol.appendChild(bodyBlock)
            rebuiltRow.appendChild(headingCol)
            rebuiltRow.appendChild(bodyCol)

            sourceRow.insertAdjacentElement('beforebegin', rebuiltRow)
            sourceRow.remove()
          })

          const stepFourHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            normalizeSiriText(node.textContent || '').startsWith('04.')
          )
          if (stepFourHeading && !mainContent.querySelector('.siri-step-four-heading-row')) {
            const stepFourSourceRow = stepFourHeading.closest('.sqs-row')
            const stepFourHeadingCol = stepFourHeading.closest('.col')
            const stepFourHeadingBlock = stepFourHeading.closest('.sqs-block')

            if (stepFourSourceRow && stepFourHeadingCol && stepFourHeadingBlock) {
              const stripColumnSpanClasses = (colNode) => {
                colNode.classList.forEach((className) => {
                  if (/^sqs-col-\d+$/.test(className) || /^span-\d+$/.test(className)) {
                    colNode.classList.remove(className)
                  }
                })
              }

              const stepFourBodyBlocks = Array.from(stepFourSourceRow.querySelectorAll('.sqs-block'))
                .filter((block) => block !== stepFourHeadingBlock)
                .filter((block) => !block.classList.contains('spacer-block') && !block.classList.contains('sqs-block-spacer'))

              const stepFourHeadingHtml = stepFourHeading.closest('.sqs-html-content')
              if (stepFourHeadingHtml) {
                const introNodes = []
                let cursor = stepFourHeading.nextSibling
                while (cursor) {
                  const current = cursor
                  cursor = cursor.nextSibling
                  if (current.nodeType === Node.TEXT_NODE && !(current.textContent || '').trim()) continue
                  introNodes.push(current)
                }

                if (introNodes.length) {
                  const introBlock = doc.createElement('div')
                  introBlock.className = 'sqs-block html-block sqs-block-html siri-step-four-intro-block'

                  const introBlockContent = doc.createElement('div')
                  introBlockContent.className = 'sqs-block-content'

                  const introHtml = doc.createElement('div')
                  introHtml.className = 'sqs-html-content'
                  introNodes.forEach((node) => introHtml.appendChild(node))

                  introBlockContent.appendChild(introHtml)
                  introBlock.appendChild(introBlockContent)
                  stepFourBodyBlocks.unshift(introBlock)
                }
              }

              stepFourSourceRow.classList.add('siri-step-four-heading-row')
              stepFourHeadingBlock.classList.add('siri-step-four-heading-block')
              stepFourHeading.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
              stripColumnSpanClasses(stepFourHeadingCol)
              stepFourHeadingCol.classList.add('sqs-col-12', 'span-12')

              Array.from(stepFourHeadingCol.querySelectorAll(':scope > .sqs-block')).forEach((block) => {
                if (block !== stepFourHeadingBlock) block.remove()
              })

              Array.from(stepFourSourceRow.children)
                .filter((child) => child.classList.contains('col') && child !== stepFourHeadingCol)
                .forEach((col) => col.remove())

              if (stepFourBodyBlocks.length) {
                const stepFourContentRow = doc.createElement('div')
                stepFourContentRow.className = 'row sqs-row siri-step-four-content-row'

                const stepFourContentCol = doc.createElement('div')
                stepFourContentCol.className = 'col sqs-col-12 span-12 siri-step-four-content-col'

                stepFourBodyBlocks.forEach((block) => stepFourContentCol.appendChild(block))
                stepFourContentRow.appendChild(stepFourContentCol)
                stepFourSourceRow.insertAdjacentElement('afterend', stepFourContentRow)
              }
            }
          }

          const stepFiveHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((node) =>
            normalizeSiriText(node.textContent || '').startsWith('05.')
          )
          if (stepFiveHeading) {
            const stepFiveRow = stepFiveHeading.closest('.sqs-row')
            const stepFiveCol = stepFiveHeading.closest('.col')
            const stepFiveBlock = stepFiveHeading.closest('.sqs-block')

            if (stepFiveRow && stepFiveCol && stepFiveBlock) {
              stepFiveHeading.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
              stepFiveHeading.textContent = (stepFiveHeading.textContent || '').replace(/\s+/g, ' ').trim()

              stepFiveRow.classList.add('siri-step-five-row')
              stepFiveBlock.classList.add('siri-step-five-heading-block')

              stepFiveCol.classList.forEach((className) => {
                if (/^sqs-col-\d+$/.test(className) || /^span-\d+$/.test(className)) {
                  stepFiveCol.classList.remove(className)
                }
              })
              stepFiveCol.classList.add('sqs-col-12', 'span-12')

              Array.from(stepFiveRow.children)
                .filter((child) => child.classList.contains('col') && child !== stepFiveCol)
                .forEach((col) => {
                  const hasMeaningfulContent = col.querySelector(
                    '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
                  )
                  const hasSpacer = col.querySelector('.spacer-block, .sqs-block-spacer')
                  if (!hasMeaningfulContent && hasSpacer) col.remove()
                })
            }
          }

          mainContent.querySelectorAll('.sqs-block-image img').forEach((img) => {
            const srcRef = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''}`.toLowerCase()
            if (!srcRef.includes('applesiriicon2017')) return
            const imageBlock = img.closest('.sqs-block-image')
            if (imageBlock) imageBlock.classList.add('siri-logo-media')
          })

          const siriProcessVisualOne = findImageBlockByMatcher(
            (refs) => refs.includes('1624102635329') && refs.includes('frame+2.png')
          )
          const siriProcessVisualTwo = findImageBlockByMatcher(
            (refs) => refs.includes('1623076563939') && refs.includes('frame+1.png')
          )
          const siriProcessVisualThree = findImageBlockByMatcher(
            (refs) => refs.includes('1624100820390') && (refs.includes('1%402x.png') || refs.includes('1@2x.png'))
          )

          if (siriProcessVisualOne) siriProcessVisualOne.classList.add('siri-process-visual', 'siri-process-visual--one')
          if (siriProcessVisualTwo) siriProcessVisualTwo.classList.add('siri-process-visual', 'siri-process-visual--two')
          if (siriProcessVisualThree) {
            siriProcessVisualThree.classList.add(
              'siri-process-visual',
              'siri-process-visual--three',
              'siri-process-visual--carded'
            )
          }

          ;[siriProcessVisualOne, siriProcessVisualTwo, siriProcessVisualThree].filter(Boolean).forEach((visual) => {
            const visualCol = visual.closest('.col')
            const visualRow = visual.closest('.sqs-row')

            if (visualCol) {
              visualCol.classList.remove('sqs-col-11', 'span-11', 'sqs-col-10', 'span-10', 'sqs-col-9', 'span-9', 'sqs-col-8', 'span-8', 'sqs-col-7', 'span-7', 'sqs-col-6', 'span-6')
              visualCol.classList.add('sqs-col-12', 'span-12', 'siri-process-visual-col')
            }

            if (!visualRow) return
            visualRow.classList.add('siri-process-visual-row')

            Array.from(visualRow.children)
              .filter((child) => child.classList.contains('col') && child !== visualCol)
              .forEach((col) => {
                const hasMeaningfulContent = col.querySelector(
                  '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
                )
                const hasSpacer = col.querySelector('.spacer-block, .sqs-block-spacer')
                const isEmptySpacerCol = !hasMeaningfulContent && !!hasSpacer

                if (isEmptySpacerCol) col.remove()
              })
          })

          const userLabel = Array.from(mainContent.querySelectorAll('p')).find(
            (node) => normalizeSiriText(node.textContent || '').toLowerCase() === 'user'
          )
          const systemLabel = Array.from(mainContent.querySelectorAll('p')).find(
            (node) => normalizeSiriText(node.textContent || '').toLowerCase() === 'system'
          )

          if (userLabel) {
            userLabel.textContent = 'User'
            userLabel.classList.add('siri-dialogue-label', 'siri-dialogue-label--user')
          }
          if (systemLabel) {
            systemLabel.textContent = 'System'
            systemLabel.classList.add('siri-dialogue-label', 'siri-dialogue-label--system')
          }

          const userColumn = userLabel?.closest('.col') || null
          const systemTopColumn = systemLabel?.closest('.col.sqs-col-6') || null
          const dialogueRow = userColumn?.closest('.sqs-row') || null

          if (dialogueRow && systemTopColumn && dialogueRow.contains(systemTopColumn)) {
            dialogueRow.classList.add('siri-dialogue-row')
            userColumn.classList.add('siri-dialogue-column', 'siri-dialogue-column--user')
            systemTopColumn.classList.add('siri-dialogue-column', 'siri-dialogue-column--system')

            const systemInnerRow = systemTopColumn.querySelector(':scope > .sqs-row')
            if (systemInnerRow) systemInnerRow.classList.add('siri-dialogue-system-row')
          }

          const userCardBlock = userColumn?.querySelector('.sqs-block-code, .code-block')
          const systemCardBlock = systemTopColumn?.querySelector('.sqs-block-code, .code-block')
          if (userCardBlock) userCardBlock.classList.add('siri-dialogue-card', 'siri-dialogue-card--user')
          if (systemCardBlock) systemCardBlock.classList.add('siri-dialogue-card', 'siri-dialogue-card--system')

          const embedDialogueLabelInCard = (labelNode, cardBlock, role, labelText) => {
            if (!labelNode || !cardBlock) return

            const cardContent =
              cardBlock.querySelector(role === 'user' ? '.div1' : '.div2') ||
              cardBlock.querySelector('.div1, .div2') ||
              cardBlock.querySelector('.sqs-code-container')

            if (cardContent) {
              const existing = cardContent.querySelector(`.siri-dialogue-label.siri-dialogue-label--${role}`)
              if (existing) {
                existing.textContent = labelText
              } else {
                const cardLabel = doc.createElement('p')
                cardLabel.className = `siri-dialogue-label siri-dialogue-label--${role} siri-dialogue-label--inside`
                cardLabel.textContent = labelText
                cardContent.prepend(cardLabel)
              }
            }

            const labelBlock = labelNode.closest('.sqs-block')
            const labelBlockText = normalizeSiriText(labelBlock?.textContent || '').toLowerCase()
            if (labelBlock && labelBlockText === labelText.toLowerCase()) {
              labelBlock.remove()
            } else {
              labelNode.remove()
            }
          }

          embedDialogueLabelInCard(userLabel, userCardBlock, 'user', 'User')
          embedDialogueLabelInCard(systemLabel, systemCardBlock, 'system', 'System')

          const mockupSteps = [
            {
              step: 1,
              media: findImageBlockByMatcher((refs) => refs.includes('1623581769643') && refs.includes('con1.png')),
              copy: findStepBlock(1),
            },
            {
              step: 2,
              media: findImageBlockByMatcher((refs) => refs.includes('1624084383042') && refs.includes('frame+12.png')),
              copy: findStepBlock(2),
            },
            {
              step: 3,
              media: findImageBlockByMatcher((refs) => refs.includes('1624084307357') && refs.includes('frame+4.png')),
              copy: findStepBlock(3),
            },
          ]

          const hasAllMockupSteps = mockupSteps.every((entry) => entry.media && entry.copy)
          if (hasAllMockupSteps && !mainContent.querySelector('.siri-mockup-grid')) {
            const sourceRows = Array.from(
              new Set(
                mockupSteps.flatMap(({ media, copy }) => [media?.closest('.sqs-row'), copy?.closest('.sqs-row')]).filter(Boolean)
              )
            )
            const [anchorRow] = toDocOrder(sourceRows)

            if (anchorRow) {
              const rebuiltRow = doc.createElement('div')
              rebuiltRow.className = 'row sqs-row siri-mockup-grid'

              mockupSteps.forEach(({ step, media, copy }) => {
                if (!media || !copy) return

                const col = doc.createElement('div')
                col.className = 'col sqs-col-4 span-4 siri-mockup-grid-col'

                const card = doc.createElement('div')
                card.className = 'siri-mockup-card'

                media.classList.add('siri-mockup-media', `siri-mockup-media--step-${step}`)
                copy.classList.add('siri-mockup-copy', `siri-mockup-copy--step-${step}`)

                const mockupStepHeading = copy.querySelector('h3, h2')
                if (mockupStepHeading) mockupStepHeading.classList.add('siri-mockup-step-title')
                const mockupStepHeadingStrong = copy.querySelector('p strong')
                if (mockupStepHeadingStrong) mockupStepHeadingStrong.classList.add('siri-mockup-step-title')

                card.appendChild(media)
                card.appendChild(copy)
                col.appendChild(card)
                rebuiltRow.appendChild(col)
              })

              anchorRow.insertAdjacentElement('beforebegin', rebuiltRow)
              sourceRows.forEach((row) => row.remove())
            }
          }

          const conciseTakeawayCopyHeading = Array.from(mainContent.querySelectorAll('h2')).find((heading) =>
            normalizeSiriText(heading.textContent || '')
              .toLowerCase()
              .includes('a concise interaction flow is mandatory for multimodal interface')
          )
          const iterativeTakeawayCopyHeading = Array.from(mainContent.querySelectorAll('h2')).find((heading) =>
            normalizeSiriText(heading.textContent || '')
              .toLowerCase()
              .includes('iterative disambiguate process and adaptive function framework')
          )

          const conciseTakeawayCopy = conciseTakeawayCopyHeading?.closest('.sqs-block') || null
          const iterativeTakeawayCopy = iterativeTakeawayCopyHeading?.closest('.sqs-block') || null

          const conciseTakeawayMedia = findImageBlockByMatcher(
            (refs) => refs.includes('1624093674086') && refs.includes('0_9pyynvro2pcd3kuu')
          )
          const iterativeTakeawayMedia = findImageBlockByMatcher(
            (refs) => refs.includes('1624092758136') && refs.includes('home_manager')
          )

          // If the original iterative image is missing, reuse 0_9Pyy... for the iterative card (user-requested placement).
          const reuseConciseMediaForIterative =
            !!iterativeTakeawayCopy && !iterativeTakeawayMedia && !!conciseTakeawayMedia

          const takeawayEntries = [
            {
              key: 'concise',
              copy: conciseTakeawayCopy,
              media: reuseConciseMediaForIterative ? null : conciseTakeawayMedia,
            },
            {
              key: 'iterative',
              copy: iterativeTakeawayCopy,
              media: iterativeTakeawayMedia || conciseTakeawayMedia || null,
            },
          ].filter(({ copy }) => !!copy)

          if (takeawayEntries.length && !mainContent.querySelector('.siri-takeaway-grid')) {
            const sourceRows = Array.from(
              new Set(takeawayEntries.flatMap(({ copy, media }) => [copy?.closest('.sqs-row'), media?.closest('.sqs-row')]).filter(Boolean))
            )
            const [anchorRow] = toDocOrder(sourceRows)

            if (anchorRow) {
              const rebuiltRow = doc.createElement('div')
              rebuiltRow.className = 'row sqs-row siri-takeaway-grid'

              takeawayEntries.forEach(({ key, copy, media }) => {
                if (!copy) return

                const col = doc.createElement('div')
                col.className = 'col sqs-col-4 span-4 siri-takeaway-grid-col'

                const card = doc.createElement('div')
                card.className = 'siri-takeaway-card'

                copy.classList.add('siri-takeaway-copy')
                if (media) {
                  media.classList.add('siri-takeaway-media')
                } else {
                  card.classList.add('siri-takeaway-card--no-media')
                }

                const takeawayHeading = copy.querySelector('h2, h3')
                if (takeawayHeading) {
                  takeawayHeading.classList.add('siri-takeaway-card-heading')
                  if (key === 'iterative') {
                    takeawayHeading.classList.add('siri-takeaway-heading--iterative')
                  }
                  card.appendChild(takeawayHeading)
                }

                card.appendChild(copy)
                if (media) card.appendChild(media)
                col.appendChild(card)
                rebuiltRow.appendChild(col)
              })

              anchorRow.insertAdjacentElement('beforebegin', rebuiltRow)
              sourceRows.forEach((row) => row.remove())
            }
          }

          mainContent.querySelectorAll('.sqs-row').forEach((row) => {
            const rowText = (row.textContent || '').toLowerCase()
            if (rowText.includes('hey siri') && row.querySelector('.siri-logo-media')) {
              row.classList.add('siri-hero-row')

              const rowCols = Array.from(row.children).filter((child) => child.classList.contains('col'))
              const heroTextCol = rowCols.find((col) => col.querySelector('h1, h2'))
              if (heroTextCol) {
                heroTextCol.classList.remove('sqs-col-8', 'span-8')
                heroTextCol.classList.add('sqs-col-10', 'span-10')
              }

              rowCols.forEach((col) => {
                if (col === heroTextCol) return

                const hasMeaningfulContent = col.querySelector(
                  '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
                )
                const hasSpacer = col.querySelector('.spacer-block, .sqs-block-spacer')
                const isEmptySpacerCol = !hasMeaningfulContent && !!hasSpacer

                if (isEmptySpacerCol && col.classList.contains('sqs-col-2')) {
                  col.remove()
                }
              })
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

        if (slug === 'siemens') {
          const normalizeSiemensText = (value = '') => value.replace(/\s+/g, ' ').trim().toLowerCase()

          const heroHeading = Array.from(mainContent.querySelectorAll('h1')).find((node) =>
            normalizeSiemensText(node.textContent || '').startsWith('siemens healthineers')
          )
          if (heroHeading) {
            heroHeading.classList.add('siemens-main-title')
            const heroRow = heroHeading.closest('.sqs-row')
            heroRow?.classList.add('siemens-hero-row')
            heroHeading.closest('.col')?.classList.add('siemens-hero-title-col')
          }

          const heroLogos = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).filter((img, index) => {
            if (index > 8) return false
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('siemens_healthineers_logo') || refs.includes('ittlogo_new')
          })

          heroLogos.forEach((logo) => {
            const refs = `${logo.getAttribute('src') || ''} ${logo.getAttribute('data-src') || ''} ${
              logo.getAttribute('data-image') || ''
            }`.toLowerCase()
            const block = logo.closest('.sqs-block-image')
            if (!block) return

            block.classList.add('siemens-hero-logo')
            if (refs.includes('siemens_healthineers_logo')) block.classList.add('siemens-hero-logo--siemens')
            if (refs.includes('ittlogo_new')) block.classList.add('siemens-hero-logo--think-tank')

            const logoCol = block.closest('.col')
            logoCol?.classList.add('siemens-hero-logo-col')
            logoCol?.closest('.sqs-row')?.classList.add('siemens-hero-row')
          })

          const responsibilityHeading = Array.from(mainContent.querySelectorAll('h2, h3')).find((heading) =>
            normalizeSiemensText(heading.textContent || '').includes('my responsibilities range from')
          )
          if (responsibilityHeading) {
            responsibilityHeading.textContent = 'My responsibility'
            responsibilityHeading.classList.add('siemens-responsibility-heading')
          }

          mainContent.querySelectorAll('p, li, blockquote').forEach((node) => {
            node.classList.add('siemens-full-width-copy')
          })

          const strategyImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) => {
            const refs = `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('data-image') || ''
            }`.toLowerCase()
            return refs.includes('frame%2b2.jpg') || refs.includes('frame+2.jpg')
          })
          if (strategyImage) {
            const strategyNoBgAsset = '/site-pages/siemens/images/frame-2-no-bg.png'
            strategyImage.setAttribute('src', strategyNoBgAsset)
            strategyImage.setAttribute('data-image', strategyNoBgAsset)
            strategyImage.setAttribute('data-src', strategyNoBgAsset)
            strategyImage.removeAttribute('srcset')
            strategyImage.closest('.sqs-block-image')?.classList.add('siemens-strategy-map')
          }

          const roadmapHeading = Array.from(mainContent.querySelectorAll('h2, h3, p')).find((node) =>
            normalizeSiemensText(node.textContent || '').includes('itt roadmap')
          )
          if (roadmapHeading) {
            roadmapHeading.textContent = 'ITT Roadmap'
            roadmapHeading.classList.add('siemens-roadmap-heading')
          }

          const roadmapLocationImage = Array.from(mainContent.querySelectorAll('img')).find((img) => {
            const refs = `${img.getAttribute('data-image') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('src') || ''
            }`.toLowerCase()
            return refs.includes('locations-and-regional-headquarters')
          })

          const roadmapMethodologyImage = Array.from(mainContent.querySelectorAll('img')).find((img) => {
            const refs = `${img.getAttribute('data-image') || ''} ${img.getAttribute('data-src') || ''} ${
              img.getAttribute('src') || ''
            }`.toLowerCase()
            return refs.includes('methodology_')
          })

          const roadmapLocationUrl =
            roadmapLocationImage &&
            rewriteAssetUrl(
              roadmapLocationImage.getAttribute('data-image') ||
                roadmapLocationImage.getAttribute('data-src') ||
                roadmapLocationImage.getAttribute('src')
            )

          const roadmapMethodologyUrl =
            roadmapMethodologyImage &&
            rewriteAssetUrl(
              roadmapMethodologyImage.getAttribute('data-image') ||
                roadmapMethodologyImage.getAttribute('data-src') ||
                roadmapMethodologyImage.getAttribute('src')
            )

          if (
            roadmapHeading &&
            roadmapLocationUrl &&
            roadmapMethodologyUrl &&
            !mainContent.querySelector('.siemens-roadmap-gallery-stack')
          ) {
            const headingBlock = roadmapHeading.closest('.sqs-block')
            const roadmapContainer = doc.createElement('div')
            roadmapContainer.className = 'siemens-roadmap-gallery-stack'
            roadmapContainer.innerHTML =
              '<figure class="siemens-roadmap-image siemens-roadmap-image--locations">' +
              '<img src="' +
              roadmapLocationUrl +
              '" alt="Locations and regional headquarters roadmap" loading="lazy" decoding="async" />' +
              '</figure>' +
              '<figure class="siemens-roadmap-image siemens-roadmap-image--methodology">' +
              '<img src="' +
              roadmapMethodologyUrl +
              '" alt="Innovation Think Tank methodology roadmap" loading="lazy" decoding="async" />' +
              '</figure>'

            if (headingBlock) {
              headingBlock.insertAdjacentElement('afterend', roadmapContainer)
            } else {
              roadmapHeading.insertAdjacentElement('afterend', roadmapContainer)
            }
          }

          const roadmapGalleryBlocks = Array.from(mainContent.querySelectorAll('.sqs-block-gallery')).filter((gallery) => {
            const refs = `${gallery.innerHTML}`.toLowerCase()
            return refs.includes('methodology_') || refs.includes('locations-and-regional-headquarters')
          })
          roadmapGalleryBlocks.forEach((gallery) => {
            gallery.classList.add('siemens-roadmap-gallery-original')
          })
        }

        if (slug === 'passion') {
          const normalizePassionText = (value = '') =>
            value
              .replace(/\s+/g, ' ')
              .replace(/&amp;/g, '&')
              .trim()
              .toLowerCase()

          const hasMeaningfulColumnContent = (col) =>
            !!col?.querySelector(
              '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
            )

          const pruneSpacerColumns = (row) => {
            if (!row) return
            const directCols = Array.from(row.children).filter((child) => child.classList.contains('col'))
            directCols.forEach((col) => {
              if (!hasMeaningfulColumnContent(col)) col.remove()
            })
          }

          const flattenTextRow = (row) => {
            if (!row) return
            row.classList.add('passion-single-column-row')
            pruneSpacerColumns(row)
            row.querySelectorAll('.sqs-row').forEach((nestedRow) => {
              nestedRow.classList.add('passion-nested-single-column-row')
              pruneSpacerColumns(nestedRow)
            })
          }

          const getImageRef = (img) =>
            `${img.getAttribute('src') || ''} ${img.getAttribute('data-src') || ''} ${img.getAttribute('data-image') || ''}`.toLowerCase()

          const findRowByKeywords = (keywords) =>
            Array.from(mainContent.querySelectorAll('.sqs-row')).find((row) => {
              const rowText = normalizePassionText(row.textContent || '')
              return keywords.every((keyword) => rowText.includes(keyword))
            })

          const findHeadingByPrefixes = (prefixes) =>
            Array.from(mainContent.querySelectorAll('h2, h3')).find((node) => {
              const normalized = normalizePassionText(node.textContent || '')
              return prefixes.some((prefix) => normalized.startsWith(prefix))
            })

          const createSplitRow = ({ rowClass, textBlock, mediaBlock, anchorRow, extraRows = [] }) => {
            if (!rowClass || !textBlock || !mediaBlock || !anchorRow) return null
            if (mainContent.querySelector(`.${rowClass}`)) return null

            const splitRow = doc.createElement('div')
            splitRow.className = `row sqs-row passion-split-row ${rowClass}`

            const textCol = doc.createElement('div')
            textCol.className = 'col passion-split-col passion-split-col--text'

            const mediaCol = doc.createElement('div')
            mediaCol.className = 'col passion-split-col passion-split-col--media'

            textCol.appendChild(textBlock)
            mediaCol.appendChild(mediaBlock)
            splitRow.append(textCol, mediaCol)

            anchorRow.insertAdjacentElement('beforebegin', splitRow)

            Array.from(new Set([anchorRow, ...extraRows]))
              .filter(Boolean)
              .forEach((row) => {
                if (row !== splitRow) row.remove()
              })

            return splitRow
          }

          const removeFollowingSiblings = (node) => {
            if (!node) return
            let cursor = node.nextElementSibling
            while (cursor) {
              const nextCursor = cursor.nextElementSibling
              cursor.remove()
              cursor = nextCursor
            }
          }

          const removeNodeAndFollowingSiblings = (node) => {
            if (!node) return
            removeFollowingSiblings(node)
            node.remove()
          }

          const decorativeStripImages = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).filter((img) => {
            const ref = getImageRef(img)
            return ref.includes('frame%2b1.jpg') || ref.includes('frame+1.jpg')
          })
          decorativeStripImages.forEach((img) => {
            img.closest('.sqs-block')?.remove()
          })

          const sectionLabelRewrites = [
            { key: 'problem', matcher: /^the problem\b/, label: 'The problem' },
            { key: 'inspiration', matcher: /^inspiration\b/, label: 'Inspiration' },
            { key: 'solution', matcher: /^solution\b/, label: 'Solution' },
            { key: 'process', matcher: /^process\b/, label: 'Process' },
            { key: 'research', matcher: /^research\b/, label: 'Research' },
            { key: 'literature', matcher: /^literature\b/, label: 'Literature' },
            { key: 'interview', matcher: /^interview\b/, label: 'Interview' },
            { key: 'consulting', matcher: /^consulting\b/, label: 'Consulting' },
            { key: 'ideation-synthesis', matcher: /^ideation\s*&\s*synth/i, label: 'Ideation and synthesis' },
            { key: 'ideation', matcher: /^ideation\b/, label: 'Ideation' },
            { key: 'persona', matcher: /^persona\b/, label: 'Persona' },
            { key: 'user-journey', matcher: /^user journey\b/, label: 'User journey' },
            { key: 'design', matcher: /^design\b/, label: 'Design' },
            { key: 'experience', matcher: /^experience\b/, label: 'Experience' },
            { key: 'takeaways', matcher: /^takeaways\b/, label: 'Takeaways' },
          ]
          const hiddenSectionLabels = new Set([
            'problem',
            'inspiration',
            'solution',
            'research',
            'literature',
            'interview',
            'consulting',
            'ideation',
            'persona',
            'user-journey',
            'design',
            'experience',
            'takeaways',
          ])

          mainContent.querySelectorAll('h2, h3, p').forEach((node) => {
            const rawText = (node.textContent || '').replace(/\s+/g, ' ').trim()
            if (!rawText) return
            const normalized = normalizePassionText(rawText)
            const matched = sectionLabelRewrites.find((rule) => rule.matcher.test(normalized))
            if (!matched) return

            if (hiddenSectionLabels.has(matched.key)) {
              node.remove()
              return
            }

            node.textContent = matched.label
            node.classList.add('passion-section-label', `passion-section-label--${matched.key}`)
            node.style.removeProperty('text-align')
          })

          const ideationSynthesisLabel = mainContent.querySelector('.passion-section-label--ideation-synthesis')
          if (ideationSynthesisLabel) {
            const ideationSynthesisBlock = ideationSynthesisLabel.closest('.sqs-block')
            const ideationSynthesisSupportingLine = ideationSynthesisBlock
              ? Array.from(ideationSynthesisBlock.querySelectorAll('h2, h3, p')).find((node) => {
                  if (node === ideationSynthesisLabel) return false
                  const normalized = normalizePassionText(node.textContent || '')
                  return (
                    normalized.startsWith('diverging to address possibilities') ||
                    normalized.startsWith('divergent to address possibilities')
                  )
                })
              : null

            ideationSynthesisLabel.textContent = 'Ideation and synthesis: divergent to address possibilities'
            if (ideationSynthesisSupportingLine) ideationSynthesisSupportingLine.remove()
          }

          const passionMainTitle = Array.from(mainContent.querySelectorAll('h1')).find((node) =>
            normalizePassionText(node.textContent || '').startsWith('pass')
          )
          if (passionMainTitle) {
            passionMainTitle.classList.add('passion-main-title')
          }

          const introParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            normalizePassionText(node.textContent || '').startsWith('our team participated')
          )
          if (introParagraph) {
            introParagraph.classList.add('passion-intro-copy', 'passion-full-width-copy')
            introParagraph.innerHTML = introParagraph.innerHTML.replace(/_{6,}/g, '<br><br>')
          }

          const teamMetaParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) =>
            normalizePassionText(node.textContent || '').startsWith('team member')
          )
          if (teamMetaParagraph) {
            teamMetaParagraph.classList.add('passion-team-meta')
          }

          mainContent.querySelectorAll('p, li, blockquote').forEach((node) => {
            node.classList.add('passion-full-width-copy')
          })

          const researchConsultingParagraph = Array.from(mainContent.querySelectorAll('p')).find((node) => {
            const normalized = normalizePassionText(node.textContent || '')
            return (
              normalized.startsWith('on the mid-presentations with the professional group') ||
              normalized.startsWith('on the mid-presentation with the professional group')
            )
          })
          if (researchConsultingParagraph) {
            researchConsultingParagraph.remove()
          }

          mainContent.querySelectorAll('.sqs-row').forEach((row) => {
            const hasMedia = !!row.querySelector('.sqs-block-image, .sqs-video-wrapper, iframe, video')
            const hasText = !!row.querySelector('h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote')
            if (!hasText || hasMedia) return
            flattenTextRow(row)
          })

          const processHeading = Array.from(mainContent.querySelectorAll('h2, h3, p')).find((node) =>
            normalizePassionText(node.textContent || '').startsWith('process')
          )
          if (processHeading) {
            processHeading.classList.add('passion-process-heading')
            processHeading.closest('.sqs-row')?.classList.add('passion-process-heading-row')
          }

          const processImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('frame+1.png')
          )
          if (processImage) {
            processImage.closest('.sqs-block-image')?.classList.add('passion-process-media', 'passion-no-card-media')
          }

          const researchDiagram = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('dt-3-design_thinking+1.png')
          )
          if (researchDiagram) {
            researchDiagram.closest('.sqs-block-image')?.classList.add('passion-research-diagram', 'passion-no-card-media')
          }

          const researchHeading = findHeadingByPrefixes(['understanding barriers to make adopable and applicable insights'])
          if (researchHeading && researchDiagram) {
            const researchSplitRow = createSplitRow({
              rowClass: 'passion-split-row--research',
              textBlock: researchHeading.closest('.sqs-block'),
              mediaBlock: researchDiagram.closest('.sqs-block-image'),
              anchorRow: researchHeading.closest('.sqs-row'),
              extraRows: [researchDiagram.closest('.sqs-row')],
            })
            if (researchSplitRow) {
              researchSplitRow.classList.add('passion-section-gap-row', 'passion-tight-heading-body')
              researchSplitRow.style.setProperty('display', 'flex', 'important')
              researchSplitRow.style.setProperty('flex-wrap', 'nowrap', 'important')
              researchSplitRow.style.setProperty('align-items', 'flex-start', 'important')
              researchSplitRow.style.setProperty('gap', 'clamp(14px, 1.7vw, 24px)', 'important')

              const researchTextCol = researchSplitRow.querySelector('.passion-split-col--text')
              const researchMediaCol = researchSplitRow.querySelector('.passion-split-col--media')

              if (researchTextCol) {
                researchTextCol.style.setProperty('flex', '0 0 70%', 'important')
                researchTextCol.style.setProperty('max-width', '70%', 'important')
              }
              if (researchMediaCol) {
                researchMediaCol.style.setProperty('flex', '0 0 30%', 'important')
                researchMediaCol.style.setProperty('max-width', '30%', 'important')
              }
            }
          }

          const interviewGif = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('ezgif-3-c3978e5cad31.gif')
          )
          if (interviewGif) {
            interviewGif.closest('.sqs-block-image')?.classList.add('passion-interview-gif-media')
          }

          const interviewHeading = findHeadingByPrefixes([
            'lack of physical exercises and inter-generational bonding further trigger unhealthy lifestyle',
            'lack of physical exercises and inter-generational bonding',
            'lack of physical exercise and intergenerational bonding',
          ])
          const interviewRow =
            interviewHeading?.closest('.sqs-row') ||
            findRowByKeywords(['lack of physical exercises and inter-generational bonding'])
          if (interviewRow) {
            interviewRow.classList.add(
              'passion-interview-row',
              'passion-section-gap-row',
              'passion-tight-heading-body',
              'passion-interview-row--spaced'
            )
          }

          const ideationConvergeImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('dt-2-converge_diverge+1.png')
          )
          if (ideationConvergeImage) {
            ideationConvergeImage.closest('.sqs-block-image')?.classList.add('passion-ideation-diagram', 'passion-no-card-media')
          }

          if (ideationSynthesisLabel && ideationConvergeImage) {
            const ideationSplitRow = createSplitRow({
              rowClass: 'passion-split-row--ideation',
              textBlock: ideationSynthesisLabel.closest('.sqs-block'),
              mediaBlock: ideationConvergeImage.closest('.sqs-block-image'),
              anchorRow: ideationSynthesisLabel.closest('.sqs-row'),
              extraRows: [ideationConvergeImage.closest('.sqs-row')],
            })
            if (ideationSplitRow) {
              ideationSplitRow.classList.add('passion-section-gap-row', 'passion-tight-heading-body')
              ideationSplitRow.style.setProperty('display', 'flex', 'important')
              ideationSplitRow.style.setProperty('flex-wrap', 'nowrap', 'important')
              ideationSplitRow.style.setProperty('align-items', 'flex-start', 'important')
              ideationSplitRow.style.setProperty('gap', 'clamp(14px, 1.7vw, 24px)', 'important')

              const ideationTextCol = ideationSplitRow.querySelector('.passion-split-col--text')
              const ideationMediaCol = ideationSplitRow.querySelector('.passion-split-col--media')

              if (ideationTextCol) {
                ideationTextCol.style.setProperty('flex', '0 0 70%', 'important')
                ideationTextCol.style.setProperty('max-width', '70%', 'important')
              }
              if (ideationMediaCol) {
                ideationMediaCol.style.setProperty('flex', '0 0 30%', 'important')
                ideationMediaCol.style.setProperty('max-width', '30%', 'important')
              }
            }
          }

          const brainstormImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('brainstorm.jpg')
          )
          if (brainstormImage) {
            brainstormImage
              .closest('.sqs-block-image')
              ?.classList.add('passion-ideation-diagram', 'passion-no-card-media', 'passion-brainstorm-media')
          }

          const brainstormHeading = findHeadingByPrefixes([
            'brainstorm and affinity daigram to sort out our initial ideas',
            'brainstorm and affinity diagram to sort out our initial ideas',
          ])
          if (brainstormHeading) {
            brainstormHeading.closest('.sqs-row')?.classList.add('passion-brainstorm-row-spaced')
          }

          const personaIllustration = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('seniro_people.jpg')
          )
          if (personaIllustration) {
            personaIllustration.closest('.sqs-block')?.remove()
          }

          const personaMainImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('persona-zetes-chang.jpg')
          )
          if (personaMainImage) {
            const personaLightboxButton = personaMainImage.closest('button.sqs-block-image-button')
            const personaImageWrapper = personaLightboxButton?.querySelector('.image-block-wrapper')
            if (personaLightboxButton) {
              if (personaImageWrapper) {
                personaLightboxButton.replaceWith(personaImageWrapper)
              } else {
                personaLightboxButton.replaceWith(personaMainImage)
              }
            }

            personaMainImage
              .closest('.sqs-block-image')
              ?.querySelectorAll('.v6-visually-hidden')
              .forEach((node) => node.remove())

            personaMainImage.closest('.sqs-block-image')?.classList.add('passion-persona-main-media', 'passion-no-card-media')
          }

          const personaHeading = findHeadingByPrefixes(['our primary stakeholders are seniors live in isolation'])
          if (personaHeading) {
            personaHeading.closest('.sqs-row')?.classList.add('passion-section-gap-row', 'passion-tight-heading-body')
          }

          const userJourneyTitle = findHeadingByPrefixes(['from indoors to grocery stores and outdoors'])

          const happyJourneyImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('happy+bunch+user+interface.png')
          )
          if (happyJourneyImage) {
            happyJourneyImage.closest('.sqs-block')?.remove()
          }

          const styleboardImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('asset%25252b1%252525402x.jpg')
          )
          if (styleboardImage) {
            styleboardImage.closest('.sqs-block-image')?.classList.add('passion-styleboard-media', 'passion-no-card-media')
          }

          if (userJourneyTitle && styleboardImage) {
            const styleboardBlock = styleboardImage.closest('.sqs-block-image')
            const userJourneySplitRow = createSplitRow({
              rowClass: 'passion-split-row--user-journey',
              textBlock: userJourneyTitle.closest('.sqs-block'),
              mediaBlock: styleboardBlock,
              anchorRow: userJourneyTitle.closest('.sqs-row'),
              extraRows: [styleboardBlock?.closest('.sqs-row')],
            })
            if (userJourneySplitRow) {
              userJourneySplitRow.classList.add('passion-section-gap-row', 'passion-tight-heading-body')
            }
            styleboardBlock?.classList.add('passion-user-journey-storyboard-media')
          }

          const designFrameImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('layer+1.jpg')
          )
          const designFrameBlock = designFrameImage?.closest('.sqs-block-image') || null
          if (designFrameImage) {
            const designFrameCutoutAsset = '/site-pages/pass-i-on/images/layer-1-cutout.png'
            designFrameImage.setAttribute('src', designFrameCutoutAsset)
            designFrameImage.setAttribute('data-image', designFrameCutoutAsset)
            designFrameImage.setAttribute('data-src', designFrameCutoutAsset)
            designFrameImage.setAttribute('data-original', designFrameCutoutAsset)
            designFrameImage.setAttribute('sizes', '100vw')
            designFrameImage.removeAttribute('srcset')
            designFrameBlock?.classList.add('passion-design-frame-media', 'passion-no-card-media')
          }

          const designHeading = findHeadingByPrefixes(['frame user journey with task anatomy'])
          if (designHeading) {
            designHeading.closest('.sqs-row')?.classList.add('passion-section-gap-row', 'passion-tight-heading-body')
          }
          if (designHeading && designFrameBlock) {
            const designHeadingBlock = designHeading.closest('.sqs-block')
            const designHeadingRow = designHeading.closest('.sqs-row')
            const originalDesignFrameRow = designFrameBlock.closest('.sqs-row')
            const designReferenceParagraph = designHeadingBlock
              ? Array.from(designHeadingBlock.querySelectorAll('p')).find((node) =>
                  normalizePassionText(node.textContent || '').startsWith(
                    'we started user research from literature reviews focusing on the cause of dementia'
                  )
                )
              : null

            if (designReferenceParagraph) {
              designReferenceParagraph.insertAdjacentElement('afterend', designFrameBlock)
            } else if (designHeadingBlock) {
              designHeadingBlock.insertAdjacentElement('afterend', designFrameBlock)
            }

            if (
              originalDesignFrameRow &&
              originalDesignFrameRow !== designHeadingRow &&
              !originalDesignFrameRow.querySelector(
                '.sqs-block-image, .sqs-video-wrapper, iframe, video, h1, h2, h3, h4, h5, h6, p, ul, ol, blockquote'
              )
            ) {
              originalDesignFrameRow.remove()
            }
          }

          const decorativeTakeawayImage = Array.from(mainContent.querySelectorAll('.sqs-block-image img')).find((img) =>
            getImageRef(img).includes('humaaans+space.png')
          )
          if (decorativeTakeawayImage) {
            decorativeTakeawayImage.closest('.sqs-block')?.remove()
          }

          const problemRow = findRowByKeywords(['how might we motivate and engage seniors with healthy lifestyle'])
          const inspirationHeading = findHeadingByPrefixes([
            'engaged with bi-directional trasure hunt games as proactive motivation',
          ])
          const solutionHeading = findHeadingByPrefixes([
            'cultivate healthy lifestyle through completion of meaningful tasks',
          ])
          let inspirationRow = inspirationHeading?.closest('.sqs-row') || null
          let solutionRow = solutionHeading?.closest('.sqs-row') || null
          const literatureRow = findRowByKeywords([
            'atherogenic diet and sedentary lifestyle are two contributing factors for dementia',
          ])

          if (inspirationRow) {
            inspirationRow.remove()
            inspirationRow = null
          }
          if (solutionRow) {
            solutionRow.remove()
            solutionRow = null
          }

          ;[problemRow, inspirationRow, solutionRow, literatureRow].forEach((row) => {
            if (row) flattenTextRow(row)
          })
          ;[problemRow, inspirationRow, solutionRow].forEach((row) => {
            if (row) row.classList.add('passion-overview-row', 'passion-tight-heading-body')
          })
          ;[inspirationRow, solutionRow].forEach((row) => {
            if (row) row.classList.add('passion-overview-row--spaced')
          })
          if (literatureRow) {
            literatureRow.classList.add('passion-tight-heading-body', 'passion-section-gap-row', 'passion-literature-row-spaced')
          }

          const consultingHeading = Array.from(mainContent.querySelectorAll('h2, h3, p')).find((node) =>
            normalizePassionText(node.textContent || '').startsWith('how might this solution also benefit')
          )
          if (consultingHeading) {
            consultingHeading
              .closest('.sqs-row')
              ?.classList.add('passion-consulting-row', 'passion-section-gap-row', 'passion-tight-heading-body')
          }

          const consultingGallery = mainContent.querySelector('.sqs-block-gallery')
          if (consultingGallery && !mainContent.querySelector('.passion-consulting-carousel')) {
            const urls = Array.from(consultingGallery.querySelectorAll('img'))
              .map((img) => img.getAttribute('data-image') || img.getAttribute('data-src') || img.getAttribute('src'))
              .filter(Boolean)
              .map((url) => rewriteAssetUrl(url))

            const uniqueUrls = Array.from(new Set(urls))
            if (uniqueUrls.length) {
              const itemsHtml = [...uniqueUrls, ...uniqueUrls]
                .map(
                  (url, index) =>
                    '<figure class="passion-consulting-item"><img src="' +
                    url +
                    '" alt="Consulting workshop ' +
                    ((index % uniqueUrls.length) + 1) +
                    '" loading="lazy" decoding="async" /></figure>'
                )
                .join('')

              consultingGallery.classList.add('passion-consulting-gallery')
              consultingGallery.innerHTML =
                '<div class="passion-consulting-carousel" role="region" aria-label="Consulting image carousel"><div class="passion-consulting-track">' +
                itemsHtml +
                '</div></div>'
            }
          }

          const taskHeadings = Array.from(mainContent.querySelectorAll('h2')).filter((heading) => {
            const text = normalizePassionText(heading.textContent || '')
            return text.startsWith('select task') || text.startsWith('set task') || text.startsWith('accomplish task')
          })

          const taskBlocks = taskHeadings.reduce((acc, heading) => {
            const headingText = normalizePassionText(heading.textContent || '')
            const key = headingText.startsWith('select task')
              ? 'select task'
              : headingText.startsWith('set task')
                ? 'set task'
                : 'accomplish task'

            heading.textContent =
              key === 'select task' ? 'Select task' : key === 'set task' ? 'Set task' : 'Accomplish task'
            heading.style.removeProperty('text-align')

            const row = heading.closest('.sqs-row')
            const textBlock = heading.closest('.sqs-block')
            const imageBlock = row
              ? Array.from(row.querySelectorAll('.sqs-block-image')).find((block) => block.querySelector('img'))
              : null
            if (textBlock && imageBlock && row) {
              acc[key] = { row, textBlock, imageBlock }
            }
            return acc
          }, {})

          const taskOrder = ['select task', 'set task', 'accomplish task']
          const hasAllTaskBlocks = taskOrder.every((key) => !!taskBlocks[key])
          if (hasAllTaskBlocks && !mainContent.querySelector('.passion-task-cards-row')) {
            const sourceRows = Array.from(new Set(taskOrder.map((key) => taskBlocks[key].row))).filter(Boolean)
            const anchorRow = sourceRows[0]

            if (anchorRow) {
              const rebuiltRow = doc.createElement('div')
              rebuiltRow.className = 'row sqs-row passion-task-cards-row'

              taskOrder.forEach((key) => {
                const item = taskBlocks[key]

                const col = doc.createElement('div')
                col.className = 'col sqs-col-3 span-3 passion-task-col'

                const card = doc.createElement('div')
                card.className = 'passion-task-card'

                item.imageBlock.classList.add('passion-task-media')
                item.textBlock.classList.add('passion-task-copy')
                item.textBlock.querySelectorAll('p').forEach((paragraph) => paragraph.classList.add('passion-task-copy-paragraph'))

                card.appendChild(item.imageBlock)
                card.appendChild(item.textBlock)
                col.appendChild(card)
                rebuiltRow.appendChild(col)
              })

              anchorRow.insertAdjacentElement('beforebegin', rebuiltRow)
              sourceRows.forEach((row) => row.remove())
            }
          }

          const videoPrototypeHeading = findHeadingByPrefixes(['video prototype in real scenarios'])
          if (videoPrototypeHeading) {
            videoPrototypeHeading
              .closest('.sqs-row')
              ?.classList.add('passion-section-gap-row', 'passion-tight-heading-body', 'passion-video-heading-row')
          }

          const videoRow = Array.from(mainContent.querySelectorAll('.sqs-row')).find((row) => row.querySelector('.sqs-video-wrapper'))
          if (videoRow) {
            videoRow.classList.add('passion-video-row')
            videoRow.querySelectorAll('.embed-block-wrapper').forEach((wrapper) => {
              wrapper.style.removeProperty('padding-bottom')
            })
            removeFollowingSiblings(videoRow)
          }

          const techFeasibleHeading = findHeadingByPrefixes([
            'why this apporach is technologically feasible',
            'why this approach is technologically feasible',
          ])
          if (techFeasibleHeading) {
            removeNodeAndFollowingSiblings(techFeasibleHeading.closest('.sqs-row') || techFeasibleHeading.closest('.sqs-block'))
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

        if (slug === 'bmw') {
          mainContent.querySelectorAll('.bmw-industry-icon img, .bmw-game-icon img').forEach((img) => {
            img.setAttribute('loading', 'eager')
            img.setAttribute('fetchpriority', 'high')
          })
        }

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

            const normalizedAnchorText = (node.textContent || '')
              .replace(/\s+/g, ' ')
              .trim()
              .toLowerCase()
            if (normalizedAnchorText === 'charting 3.0') {
              node.textContent = 'Charting'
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
    isGovtBondPage && 'is-govt-bond-page',
    isSiriPage && 'is-siri-page',
    isWordsPage && 'is-words-page',
    isFadedPage && 'is-faded-page',
    isBmwPage && 'is-bmw-page',
    isUsageMetricsPage && 'is-usage-metrics-page',
    isEmotechPage && 'is-emotech-page',
    isSiemensPage && 'is-siemens-page',
    isInterringPage && 'is-interring-page',
    isTapsonicPage && 'is-tapsonic-page',
    isPassionPage && 'is-passion-page',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section className={legacyContentClassName} aria-label="Project content">
      {html ? <div ref={contentRef} dangerouslySetInnerHTML={{ __html: html }} /> : null}
    </section>
  )
}
