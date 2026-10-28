import {studioTheme, ThemeProvider} from '@sanity/ui'
import {render, screen} from '@testing-library/react'
import {createElement} from 'react'
import {describe, expect, it, vi} from 'vitest'

import {privatusAnalytics, privatusWidget, StatsCard} from '../src/index'

const share = 'https://privatusanalytics.com/share/tok123'

function themed(node: React.ReactNode) {
  return render(<ThemeProvider theme={studioTheme}>{node}</ThemeProvider>)
}

describe('StatsCard', () => {
  it('shows visitors, pageviews and top pages', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            data: {
              site: {name: 'Docs site', domain: 'docs.example.com'},
              metrics: {visitors: 4321, pageviews: 9876},
              change: {visitors: 10, pageviews: -2.5},
              panels: {page: [{value: '/pricing', pageviews: 512}]},
            },
          }),
          {status: 200},
        ),
    )
    themed(<StatsCard shareUrl={share} period="30d" fetchImpl={fetchImpl} />)
    expect(await screen.findByText(/4,321/)).toBeTruthy()
    expect(screen.getByText(/9,876/)).toBeTruthy()
    expect(screen.getByText('+10%')).toBeTruthy()
    expect(screen.getByText('/pricing')).toBeTruthy()
    expect(screen.getByText('Docs site · Last 30 days')).toBeTruthy()
    expect(screen.getByText('Open the full dashboard').getAttribute('href')).toBe(share)
  })

  it('shows a clear error for a bad link', async () => {
    themed(<StatsCard shareUrl="https://example.com/nope" />)
    expect((await screen.findByRole('alert')).textContent).toContain('share link')
  })
})

describe('privatusWidget', () => {
  it('returns a dashboard widget', () => {
    const widget = privatusWidget({shareUrl: share, layout: {width: 'large'}})
    expect(widget.name).toBe('privatus-analytics-widget')
    expect(widget.layout).toEqual({width: 'large'})
    expect(typeof widget.component).toBe('function')
  })
})

describe('privatusAnalytics', () => {
  it('adds an Analytics tool that frames the embed link', () => {
    const plugin = privatusAnalytics({shareUrl: `${share}/embed`}) as any
    const tool = plugin.tools[0]
    expect(tool.title).toBe('Analytics')
    expect(tool.name).toBe('analytics')
    const {container} = themed(createElement(tool.component))
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe(`${share}/embed`)
  })

  it('shows an error instead of a frame for a bad link', () => {
    const plugin = privatusAnalytics({shareUrl: 'http://privatusanalytics.com/share/x', title: 'Stats'}) as any
    const {container} = themed(createElement(plugin.tools[0].component))
    expect(container.querySelector('iframe')).toBeNull()
    expect(container.textContent).toContain('https://')
  })
})
