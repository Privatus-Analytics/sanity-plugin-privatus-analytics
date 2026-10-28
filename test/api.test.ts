import {describe, expect, it, vi} from 'vitest'

import {formatChange, loadStats, normalizePeriod, parseShareUrl, PrivatusError} from '../src/api'

const share = 'https://privatusanalytics.com/share/abc_123-XY'

function respond(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}}))
}

describe('parseShareUrl', () => {
  it('works out the page, embed and JSON links', () => {
    expect(parseShareUrl(share)).toEqual({
      pageUrl: share,
      embedUrl: `${share}/embed`,
      jsonUrl: `${share}.json`,
    })
  })

  it('accepts an embed link and drops query strings', () => {
    expect(parseShareUrl('https://privatus.page/share/tok/embed?theme=dark').pageUrl).toBe('https://privatus.page/share/tok')
  })

  it.each([
    ['', 'Add the shareUrl'],
    ['not a url', 'not a valid link'],
    ['http://privatusanalytics.com/share/abc', 'https://'],
    ['https://privatusanalytics.com/sites/pa_ABC', 'share link'],
    ['https://privatusanalytics.com/share/a%22b', 'share link'],
    ['javascript:alert(1)', 'https://'],
  ])('rejects %j', (input, message) => {
    expect(() => parseShareUrl(input)).toThrow(message)
  })
})

describe('normalizePeriod', () => {
  it('falls back to the last 7 days', () => {
    expect(normalizePeriod('30d')).toBe('30d')
    expect(normalizePeriod('forever')).toBe('7d')
    expect(normalizePeriod(undefined)).toBe('7d')
  })
})

describe('loadStats', () => {
  it('reads metrics, change and top pages from the share JSON', async () => {
    const fetchImpl = respond(200, {
      data: {
        site: {id: 'pa_X', name: 'Blog', domain: 'blog.example.com'},
        metrics: {visitors: 1200, pageviews: 3400},
        change: {visitors: 12.34, pageviews: -5},
        locked_period: null,
        panels: {page: [{value: '/', pageviews: 900, share: 30}, {value: '/post', pageviews: 300}, {bad: true}]},
      },
    })
    const stats = await loadStats({shareUrl: share, period: '30d', topPages: 1}, fetchImpl)
    expect(fetchImpl).toHaveBeenCalledWith(`${share}.json?period=30d&compare=previous_period`, expect.anything())
    expect(stats.siteName).toBe('Blog')
    expect(stats.metrics.visitors).toBe(1200)
    expect(stats.metrics.visits).toBe(0)
    expect(stats.change?.visitors).toBe(12.34)
    expect(stats.pages).toEqual([{value: '/', pageviews: 900, share: 30}])
    expect(stats.period).toBe('30d')
  })

  it('shows the period the share link locks', async () => {
    const stats = await loadStats({shareUrl: share, period: '7d'}, respond(200, {data: {locked_period: '12mo', metrics: {}}}))
    expect(stats.period).toBe('12mo')
    expect(stats.pages).toEqual([])
  })

  it('explains a revoked link', async () => {
    await expect(loadStats({shareUrl: share}, respond(404, {error: {message: 'Not found'}}))).rejects.toThrow('revoked')
  })

  it('passes on the API error message', async () => {
    await expect(loadStats({shareUrl: share}, respond(429, {error: {message: 'Slow down'}}))).rejects.toThrow('Slow down')
  })

  it('explains a network or CORS failure', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(loadStats({shareUrl: share}, fetchImpl)).rejects.toBeInstanceOf(PrivatusError)
    await expect(loadStats({shareUrl: share}, fetchImpl)).rejects.toThrow('public or embed link')
  })

  it('never calls out for a bad link', async () => {
    const fetchImpl = respond(200, {})
    await expect(loadStats({shareUrl: 'https://evil.example/x'}, fetchImpl)).rejects.toThrow()
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})

describe('formatChange', () => {
  it('rounds and signs', () => {
    expect(formatChange(12.34)).toBe('+12.3%')
    expect(formatChange(-5)).toBe('-5%')
    expect(formatChange(null)).toBe('')
  })
})
