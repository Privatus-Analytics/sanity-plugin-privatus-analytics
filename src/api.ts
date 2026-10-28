// Reads a Privatus Analytics share link from Sanity Studio in the browser.
//
// A share link (Site settings, Sharing in Privatus Analytics) is a read-only
// view of one site. Public and embed links return JSON at `<link>.json` to
// any website, so the Studio needs no secret API token. Nothing secret ends
// up in the Studio bundle.
// Docs: https://privatusanalytics.com/docs

const TOKEN = /^[A-Za-z0-9_-]+$/

export const PERIODS = [
  {title: 'Today', value: 'today'},
  {title: 'Yesterday', value: 'yesterday'},
  {title: 'Last 24 hours', value: '24h'},
  {title: 'Last 7 days', value: '7d'},
  {title: 'Last 30 days', value: '30d'},
  {title: 'Last 90 days', value: '90d'},
  {title: 'Month to date', value: 'mtd'},
  {title: 'Last month', value: 'last_month'},
  {title: 'Year to date', value: 'ytd'},
  {title: 'Last 12 months', value: '12mo'},
] as const

export type Period = (typeof PERIODS)[number]['value']

export interface ShareLink {
  /** The share page, for "open the full dashboard" links. */
  pageUrl: string
  /** The page made for iframes. */
  embedUrl: string
  /** The JSON version of the share page. */
  jsonUrl: string
}

export class PrivatusError extends Error {
  status: number
  constructor(message: string, status = 0) {
    super(message)
    this.name = 'PrivatusError'
    this.status = status
  }
}

/**
 * Checks a share link and works out its page, embed and JSON addresses.
 * Accepts the page link (https://.../share/TOKEN) or the embed link
 * (https://.../share/TOKEN/embed). Only https links with a share path pass.
 */
export function parseShareUrl(input: unknown): ShareLink {
  const raw = String(input ?? '').trim()
  if (!raw) throw new PrivatusError('Add the shareUrl option: a share link from Privatus Analytics.')
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new PrivatusError('The shareUrl option is not a valid link.')
  }
  if (url.protocol !== 'https:') throw new PrivatusError('The shareUrl option must start with https://')
  const match = url.pathname.match(/^\/share\/([^/]+)(?:\/embed)?\/?$/)
  const token = match?.[1] ?? ''
  if (!TOKEN.test(token)) {
    throw new PrivatusError('The shareUrl option must be a Privatus Analytics share link, like https://privatusanalytics.com/share/abc123')
  }
  const base = `${url.origin}/share/${token}`
  return {pageUrl: base, embedUrl: `${base}/embed`, jsonUrl: `${base}.json`}
}

export function normalizePeriod(value: unknown): Period {
  return (PERIODS.find((p) => p.value === value)?.value ?? '7d') as Period
}

export function periodTitle(value: unknown): string {
  return PERIODS.find((p) => p.value === value)?.title ?? String(value ?? '')
}

export interface Metrics {
  visitors: number
  visits: number
  pageviews: number
  views_per_visit: number
  bounce_rate: number
  visit_duration: number
}

export interface PageRow {
  value: string
  pageviews: number
  share?: number
}

export interface Stats {
  siteName: string
  domain: string
  period: string
  lockedPeriod: string | null
  metrics: Metrics
  change: Partial<Record<keyof Metrics, number | null>> | null
  pages: PageRow[]
}

type Fetch = (input: string, init?: RequestInit) => Promise<Response>

const EMPTY: Metrics = {visitors: 0, visits: 0, pageviews: 0, views_per_visit: 0, bounce_rate: 0, visit_duration: 0}

export async function loadStats(
  options: {shareUrl: unknown; period?: unknown; topPages?: unknown},
  fetchImpl: Fetch = (input, init) => fetch(input, init),
): Promise<Stats> {
  const link = parseShareUrl(options.shareUrl)
  const period = normalizePeriod(options.period)
  const limit = Math.min(Math.max(Math.round(Number(options.topPages ?? 5)) || 0, 0), 10)

  let response: Response
  try {
    response = await fetchImpl(`${link.jsonUrl}?period=${period}&compare=previous_period`, {
      headers: {Accept: 'application/json'},
    })
  } catch {
    throw new PrivatusError(
      'Could not reach Privatus Analytics. Check your connection. Password and team-only share links cannot be read from Sanity, use a public or embed link.',
    )
  }
  let body: any = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    if (response.status === 404) {
      throw new PrivatusError('This share link was not found. It may have been revoked. Create a new one in Privatus Analytics.', 404)
    }
    const message = body?.error?.message || `Privatus Analytics responded with status ${response.status}.`
    throw new PrivatusError(message, response.status)
  }
  const data = body?.data ?? body ?? {}
  const pageRows: unknown = data?.panels?.page
  const pages = Array.isArray(pageRows)
    ? pageRows
        .filter((row: any) => row && typeof row.value === 'string')
        .slice(0, limit)
        .map((row: any) => ({value: row.value, pageviews: Number(row.pageviews) || 0, share: row.share}))
    : []
  return {
    siteName: String(data?.site?.name ?? ''),
    domain: String(data?.site?.domain ?? ''),
    period: data?.locked_period || period,
    lockedPeriod: data?.locked_period || null,
    metrics: {...EMPTY, ...(data?.metrics ?? {})},
    change: data?.change ?? null,
    pages,
  }
}

export function formatNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat().format(Number(value || 0))
}

export function formatChange(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return ''
  const rounded = Math.round(value * 10) / 10
  return `${rounded > 0 ? '+' : ''}${rounded}%`
}

