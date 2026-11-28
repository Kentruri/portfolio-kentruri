export type Cert = {
  id: string
  name: string
  code: string
  issuer: string
  issued: string
  validUntil?: string
  badge?: string
  verify?: string
}

export const CERTS: Cert[] = [
  {
    id: 'dva',
    name: 'AWS Certified Developer Associate',
    code: 'DVA-C02',
    issuer: 'Amazon Web Services',
    issued: '2026',
    validUntil: '2029',
    badge: '/img/badges/badge-dva.webp',
    verify: 'https://www.credly.com/badges/89d19043-99ea-4cf2-a171-fa975651d094',
  },
  {
    id: 'aif',
    name: 'AWS Certified AI Practitioner',
    code: 'AIF-C01',
    issuer: 'Amazon Web Services',
    issued: '2026',
    validUntil: '2029',
    badge: '/img/badges/badge-aif.webp',
    verify: 'https://www.credly.com/badges/a7769c5f-3c8f-4ef2-b68c-5884136a21c3',
  },
  {
    id: 'az900',
    name: 'Microsoft Certified: Azure Fundamentals',
    code: 'AZ-900',
    issuer: 'Microsoft',
    issued: '2022',
    badge: '/img/badges/badge-az900.webp',
    verify: 'https://www.credly.com/badges/4e061d5f-52c4-4c10-9a50-c88e0eb0b64d',
  },
  {
    id: 'sfpc',
    name: 'Scrum Foundation Professional Certificate',
    code: 'SFPC',
    issuer: 'CertiProf',
    issued: '2020',
    badge: '/img/badges/badge-sfpc.webp',
    verify: 'https://www.credly.com/badges/eb8e2ad1-b76b-4920-840b-df8b525c2fa6',
  },
]

// Certifications Kevin is studying for. Not earned yet: they render as a dashed sketch,
// with no badge, no verify link and no validity, so nobody can mistake them for earned ones.
export type Goal = { id: string; name: string; code: string; expected: string }

export const GOALS: Goal[] = [
  { id: 'sap', name: 'AWS Certified Solutions Architect Professional', code: 'SAP-C02', expected: '2027' },
]

// The diploma has no public link; it renders as a hand written plate.
export const DIPLOMA = { issuer: 'Universidad del Valle' }

export const COURSES = [
  {
    name: 'Claude Code in Action',
    issuer: 'Claude Academy',
    year: '2026',
    url: 'https://academy.claude.com/badges/b97a40f4-e026-48e1-af9c-dd7f49fb57cb',
  },
  {
    name: 'Builders Guide to the AI SDK',
    issuer: 'Vercel Academy',
    year: '',
    url: 'https://vercel.com/academy/ai-sdk/certificate/ByMLq7qIpUyfBdoSAEVmdmYo',
  },
]
