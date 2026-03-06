export const site = {
  name: 'Designing AI-forward, human-centered experiences',
  role: 'Product Designer',
  tagline: 'Product Designer · UX · Product Strategy',
  bio: 'Hey, I’m Zeyuan — a UX designer with 8 years of experience building product-first experiences. I previously led design at Citi, creating tools for Wall Street traders. Now I partner with startups to ship clear, high-impact products from 0→1 and beyond.',
  location: 'Shanghai · Global',
  email: 'hello@zeyuannn.com',
  links: {
    about: 'https://www.zeyuannn.com/about',
    writing: 'https://medium.com/@zdwghyzzy',
    github: 'https://github.com/zeteschang',
    linkedin: 'https://www.linkedin.com/in/zeyuan-zhang-607261151/',
  },
}

export const featured = [
  {
    title: 'Mist',
    href:
      'https://www.figma.com/file/W231ixWeRYyd4E5TUIqFNi/Product-(Copy)?type=design&node-id=18710%3A66653&mode=design&t=dzSrU1sCbYv3ZMdO-1',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/e3c63cd6-a0c7-4461-99f3-9c0261260b8d/Mist.png',
    meta: 'AI-first consumer product concept for calm, minimal rituals.',
  },
  {
    title: 'Siri',
    href: '/siri',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/1620546357198-EBLL6793JH9LCN0ZWK5O/siri_og.png',
    meta: 'Voice interface refresh focused on trust and daily use.',
  },
  {
    title: 'Emotech',
    href: '/emotech',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/1597154629847-F0XIHK7CL0DDCEV6Y1J4/ezgif.com-resize.gif',
    meta: 'Emotion-aware tutoring experience for learning support.',
  },
  {
    title: 'Passion',
    href: '/passion',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/1614670640519-HZEOP33KLRDRB10907XW/Sample+1.jpg',
    meta: 'Behavior-change experience designed to sustain motivation.',
  },
  {
    title: 'Usage Metrics',
    href: '/usage-metrics',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/f91284db-149e-4138-b4c2-1b5a3cea0e3a/Govt+Bond+Banner+%281%29.jpg',
    meta: 'Enterprise analytics dashboard for usage and performance.',
  },
  {
    title: 'Govt Bond',
    href: '/govt-bond',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/b496fbc6-fe12-4eb4-96a5-2505236d004a/Govt+Bond+Window+Light+%281%29.png',
    meta: 'Fixed-income workflow for bond discovery and execution.',
  },
  {
    title: 'Hedging Asset Loan Origination',
    href: '/hedging-asset-loan-origination',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/42cc39ef-1c88-487a-8cce-ffaf78dd0c3e/HALO.png',
    meta: 'Hedging and asset loan origination platform redesign.',
  },
  {
    title: 'Charting',
    href: '/charting',
    image:
      '/sqsp-assets/images.squarespace-cdn.com/content/v1/5b6165357c93275cc7c0781c/5b113e6c-7923-43c6-b9f6-0cbb659fdbd8/Charting+3.0+Dark+Window+%281%29.png',
    meta: 'Next-gen charting system for complex financial data.',
  },
]

const sortByTitle = (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })

export const sections = [
  {
    title: 'UX: design',
    items: [
      {
        title: 'Hedging asset loan origination',
        href: '/hedging-asset-loan-origination',
      },
      { title: 'Govt bond', href: '/govt-bond' },
      { title: 'Charting', href: '/charting' },
      { title: 'Usage metrics', href: '/usage-metrics' },
      { title: 'Siri', href: '/siri' },
      { title: 'Passion', href: '/passion' },
    ],
  },
  {
    title: 'UX: consulting',
    items: [
      { title: 'BMW', href: '/bmw' },
      { title: 'Siemens', href: '/siemens' },
    ],
  },
  {
    title: 'Archived: HCI',
    items: [
      { title: 'Emotech', href: '/emotech' },
      { title: 'Interring', href: '/interring' },
      { title: 'Tapsonic', href: '/tapsonic' },
    ],
  },
  {
    title: 'Archived: experiment',
    items: [
      { title: 'Faded', href: '/faded' },
      { title: 'Words matter', href: '/words-matters' },
    ],
  },
].map((section) => ({
  ...section,
  items: [...section.items].sort(sortByTitle),
}))
