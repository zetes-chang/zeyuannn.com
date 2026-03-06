import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import ProgressiveImage from './components/ProgressiveImage'
import { featured, sections, site } from './data'
import { legacyProjectPaths, localProjectPaths } from './projectData'

const LegacyProjectContent = lazy(() => import('./components/LegacyProjectContent.jsx'))

const normalizePath = (pathname) => pathname.replace(/\/+$/, '') || '/'
const remapLegacyPath = (pathname) => {
  const normalized = normalizePath(pathname)
  if (normalized === '/charting-3') return '/charting'
  if (normalized === '/microgame') return '/interring'
  if (normalized === '/tapsonics') return '/tapsonic'
  if (normalized === '/emotutor' || normalized === '/emotep') return '/emotech'
  if (normalized === '/pass-i-on') return '/passion'
  return normalized
}

const normalizeHref = (href) => {
  try {
    const url = new URL(href, window.location.origin)
    const path = remapLegacyPath(url.pathname)
    const isSourceDomain =
      url.hostname.includes('zeyuannn.com') || url.hostname === window.location.hostname

    if (isSourceDomain && localProjectPaths.has(path)) return path
    return href
  } catch {
    return href
  }
}

const isInternalPath = (href) => href.startsWith('/')

const shuffleItems = (items) => {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

function LandingContent({ trackRef, featuredItems }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1 className="hero-title">{site.name}</h1>
          <p className="hero-sub">{site.bio}</p>
        </div>
      </section>

      <section id="projects" className="section">
        <div className="card-track" role="list" ref={trackRef}>
          {featuredItems.map((item, index) => {
            const href = normalizeHref(item.href)
            const internal = isInternalPath(href)
            return (
              <a
                className="card wide"
                href={href}
                key={item.title}
                target={internal ? undefined : '_blank'}
                rel={internal ? undefined : 'noreferrer'}
                style={{ animationDelay: `${index * 80}ms` }}
                role="listitem"
              >
                <div className="card-image">
                  <ProgressiveImage
                    src={item.image}
                    alt={item.title}
                    sizes="(max-width: 700px) 91vw, (max-width: 1200px) 64vw, 44vw"
                    loading="lazy"
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                  />
                </div>
                <div className="card-body">
                  <h3>{item.title}</h3>
                  <p>{item.meta}</p>
                </div>
              </a>
            )
          })}
        </div>
      </section>
    </>
  )
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, setTheme] = useState(() => {
    try {
      const stored = window.localStorage.getItem('zeyuan-theme')
      return stored === 'light' || stored === 'dark' ? stored : 'dark'
    } catch {
      return 'dark'
    }
  })
  const pageRef = useRef(null)
  const trackRef = useRef(null)

  const currentPathRaw = useMemo(() => normalizePath(window.location.pathname), [])
  const currentPath = useMemo(() => remapLegacyPath(currentPathRaw), [currentPathRaw])
  const showLegacyProjectPage = legacyProjectPaths.has(currentPath)
  const shuffledFeatured = useMemo(() => shuffleItems(featured), [])

  useEffect(() => {
    let next = null
    if (currentPathRaw === '/charting-3') {
      next = `/charting${window.location.search}${window.location.hash}`
    } else if (currentPathRaw === '/microgame') {
      next = `/interring${window.location.search}${window.location.hash}`
    } else if (currentPathRaw === '/tapsonics') {
      next = `/tapsonic${window.location.search}${window.location.hash}`
    } else if (currentPathRaw === '/pass-i-on') {
      next = `/passion${window.location.search}${window.location.hash}`
    }
    if (!next) return
    window.history.replaceState(null, '', next)
  }, [currentPathRaw])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const setActiveCard = () => {
      const cards = Array.from(track.querySelectorAll('.card'))
      const center = track.scrollLeft + track.clientWidth / 2
      let closest = null
      let minDist = Infinity

      cards.forEach((card) => {
        const cardCenter = card.offsetLeft + card.clientWidth / 2
        const dist = Math.abs(cardCenter - center)
        if (dist < minDist) {
          minDist = dist
          closest = card
        }
      })

      cards.forEach((card) => card.classList.remove('is-active'))
      if (closest) closest.classList.add('is-active')
    }

    const onScroll = () => setActiveCard()
    track.addEventListener('scroll', onScroll, { passive: true })
    setActiveCard()

    return () => {
      track.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    const page = pageRef.current
    if (!page) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches
    if (prefersReducedMotion || isCoarsePointer) return

    const state = {
      currentX: 50,
      currentY: 38,
      targetX: 50,
      targetY: 38,
      rafId: null,
    }

    const tick = () => {
      state.currentX += (state.targetX - state.currentX) * 0.06
      state.currentY += (state.targetY - state.currentY) * 0.06

      page.style.setProperty('--mx', `${state.currentX}%`)
      page.style.setProperty('--my', `${state.currentY}%`)

      const dx = Math.abs(state.targetX - state.currentX)
      const dy = Math.abs(state.targetY - state.currentY)
      if (dx > 0.03 || dy > 0.03) {
        state.rafId = requestAnimationFrame(tick)
      } else {
        state.rafId = null
      }
    }

    const schedule = () => {
      if (!state.rafId) state.rafId = requestAnimationFrame(tick)
    }

    const onMove = (event) => {
      const rect = page.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / rect.width) * 100
      const y = ((event.clientY - rect.top) / rect.height) * 100
      state.targetX = Math.max(0, Math.min(100, x))
      state.targetY = Math.max(0, Math.min(100, y))
      schedule()
    }

    const onLeave = () => {
      state.targetX = 50
      state.targetY = 38
      schedule()
    }

    page.addEventListener('mousemove', onMove)
    page.addEventListener('mouseleave', onLeave)
    return () => {
      page.removeEventListener('mousemove', onMove)
      page.removeEventListener('mouseleave', onLeave)
      if (state.rafId) cancelAnimationFrame(state.rafId)
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem('zeyuan-theme', theme)
    } catch {
      // Ignore storage errors in restricted contexts.
    }

    const themeClass = theme === 'dark' ? 'theme-dark' : 'theme-light'

    document.documentElement.classList.remove('theme-dark', 'theme-light', 'is-project-page')
    document.documentElement.classList.add(themeClass)
    if (showLegacyProjectPage) document.documentElement.classList.add('is-project-page')

    document.body.classList.remove('theme-dark', 'theme-light', 'is-project-page')
    document.body.classList.add(themeClass)
    if (showLegacyProjectPage) document.body.classList.add('is-project-page')
  }, [theme, showLegacyProjectPage])

  return (
    <div
      ref={pageRef}
      className={`page ${theme === 'dark' ? 'theme-dark' : 'theme-light'}${
        sidebarOpen ? '' : ' sidebar-collapsed'
      }${showLegacyProjectPage ? ' is-project-page' : ''}${currentPath === '/passion' ? ' is-passion-route' : ''}`}
    >
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-glow" aria-hidden="true" />
      <div className="bg-bottom" aria-hidden="true" />
      <div className="bg-shimmer" aria-hidden="true" />
      <div className="bg-mosaic" aria-hidden="true" />
      <div className="bg-hover-wash" aria-hidden="true" />
      <div className="sunbeams" aria-hidden="true" />
      <button
        className="theme-toggle page-theme-toggle"
        type="button"
        onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        aria-label="Toggle theme"
      >
        <span className="theme-emoji" aria-hidden="true">
          {theme === 'dark' ? '🌙' : '☀️'}
        </span>
      </button>

      <main>
        <section className="layout">
          <aside className="index-panel">
            <button
              className="sidebar-toggle"
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Collapse project index' : 'Expand project index'}
            >
              <span className="toggle-icon">≡</span>
              <span className="toggle-label">Index</span>
            </button>
            <a className="index-home-link" href="/">
              <span>Home</span>
              <svg className="index-home-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3.5 10.5 12 3.5l8.5 7" />
                <path d="M6 9.5V20.5h12V9.5" />
                <path d="M10 20.5V14h4v6.5" />
              </svg>
            </a>
            <div className="index-accordion">
              {sections.map((section) => (
                <details className="index-item" key={section.title}>
                  <summary>{section.title}</summary>
                  <div className="index-links">
                    {section.items.map((item) => {
                      const href = normalizeHref(item.href)
                      const internal = isInternalPath(href)
                      return (
                        <a
                          href={href}
                          key={item.title}
                          target={internal ? undefined : '_blank'}
                          rel={internal ? undefined : 'noreferrer'}
                        >
                          {item.title}
                        </a>
                      )
                    })}
                  </div>
                </details>
              ))}
            </div>
          </aside>

          <div className={`content-panel${showLegacyProjectPage ? ' project-mode' : ''}`}>
            {showLegacyProjectPage ? (
              <Suspense
                fallback={
                  <section className="legacy-project-content" aria-label="Project content">
                    <div className="legacy-loading">Loading project content...</div>
                  </section>
                }
              >
                <LegacyProjectContent path={currentPath} />
              </Suspense>
            ) : (
              <LandingContent trackRef={trackRef} featuredItems={shuffledFeatured} />
            )}
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-links">
          <a
            className="icon-link"
            href={site.links.github}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.2c-5.4 0-9.8 4.4-9.8 9.8 0 4.3 2.8 7.9 6.6 9.2.5.1.7-.2.7-.5v-1.8c-2.7.6-3.3-1.2-3.3-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.5 1.1 3.1.8.1-.7.4-1.1.7-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.2-.4-1.2.1-2.5 0 0 .8-.3 2.7 1 .8-.2 1.7-.3 2.5-.3.8 0 1.7.1 2.5.3 1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.8 1 .8 2v2.9c0 .3.2.6.7.5 3.8-1.3 6.6-4.9 6.6-9.2 0-5.4-4.4-9.8-9.8-9.8z" />
            </svg>
          </a>
          <a
            className="icon-link"
            href={site.links.linkedin}
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6.9 8.8H3.3V20h3.6V8.8zm-1.8-5C4 3.8 3.2 4.6 3.2 5.7s.8 1.9 1.9 1.9 1.9-.8 1.9-1.9S6.1 3.8 5.1 3.8zM20.8 13.1c0-3.4-1.8-4.9-4.2-4.9-1.9 0-2.8 1-3.3 1.7V8.8h-3.6c.1.8 0 11.2 0 11.2h3.6v-6.3c0-.3 0-.7.1-1 .3-.7 1-1.4 2.2-1.4 1.6 0 2.2 1.2 2.2 3v5.7h3.6v-6.9z" />
            </svg>
          </a>
        </div>
        <p className="muted">© 2026 Zeyuan. All rights reserved.</p>
      </footer>
    </div>
  )
}
