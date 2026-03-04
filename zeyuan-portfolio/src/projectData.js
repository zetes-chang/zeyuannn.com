export const legacyProjectSlugs = [
  'about',
  'archived-experiment',
  'archived-hci',
  'archived-product-design',
  'asthma',
  'bmw',
  'charting-3',
  'emotutor',
  'faded',
  'firefly-1',
  'freshness-tag',
  'govt-bond',
  'hedging-asset-loan-origination',
  'home',
  'microgame',
  'pass-i-on',
  'reverse',
  'siemens',
  'siri',
  'tapsonics',
  'usage-metrics',
  'ux-consulting',
  'words-matters',
]

export const legacyProjectPaths = new Set(legacyProjectSlugs.map((slug) => `/${slug}`))

export const localProjectPaths = new Set(['/', ...legacyProjectPaths])
