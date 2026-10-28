import {Box, Card, Flex, Spinner, Text} from '@sanity/ui'
import {useEffect, useState} from 'react'

import {formatChange, formatNumber, loadStats, parseShareUrl, periodTitle, PrivatusError, type Stats} from './api'

export interface StatsCardProps {
  shareUrl: string
  period?: string
  topPages?: number
  title?: string
  /** Swapped in by tests. */
  fetchImpl?: (input: string, init?: RequestInit) => Promise<Response>
}

function Change({value}: {value: number | null | undefined}) {
  const text = formatChange(value)
  if (!text) return null
  const tone = (value ?? 0) > 0 ? 'positive' : (value ?? 0) < 0 ? 'critical' : 'default'
  return (
    <Card tone={tone} radius={2} paddingX={1} paddingY={1} style={{display: 'inline-block'}}>
      <Text size={1}>{text}</Text>
    </Card>
  )
}

function Metric({label, value, change}: {label: string; value: number; change?: number | null}) {
  return (
    <Card padding={3} radius={2} border>
      <Flex direction="column" gap={3}>
        <Text size={1} muted>
          {label}
        </Text>
        <Flex align="center" gap={2} wrap="wrap">
          <Text size={4} weight="semibold">
            {formatNumber(value)}
          </Text>
          <Change value={change} />
        </Flex>
      </Flex>
    </Card>
  )
}

export function StatsCard({shareUrl, period, topPages = 5, title, fetchImpl}: StatsCardProps) {
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    setStats(null)
    setError(null)
    loadStats({shareUrl, period, topPages}, fetchImpl)
      .then((result) => live && setStats(result))
      .catch((err) => live && setError(err instanceof PrivatusError ? err.message : 'Something went wrong loading your stats.'))
    return () => {
      live = false
    }
  }, [shareUrl, period, topPages, fetchImpl])

  let pageUrl = ''
  try {
    pageUrl = parseShareUrl(shareUrl).pageUrl
  } catch {
    pageUrl = ''
  }

  return (
    <Card padding={4} radius={2} shadow={1} data-testid="privatus-stats">
      <Flex direction="column" gap={4}>
        <Flex align="center" justify="space-between" gap={2} wrap="wrap">
          <Text size={2} weight="semibold">
            {title || 'Privatus Analytics'}
          </Text>
          {stats && (
            <Text size={1} muted>
              {[stats.siteName || stats.domain, periodTitle(stats.period)].filter(Boolean).join(' · ')}
            </Text>
          )}
        </Flex>

        {!stats && !error && (
          <Flex justify="center" padding={4}>
            <Spinner muted />
          </Flex>
        )}

        {error && (
          <Card tone="critical" padding={3} radius={2} role="alert">
            <Text size={1}>{error}</Text>
          </Card>
        )}

        {stats && (
          <>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12}}>
              <Metric label="Visitors" value={stats.metrics.visitors} change={stats.change?.visitors} />
              <Metric label="Pageviews" value={stats.metrics.pageviews} change={stats.change?.pageviews} />
            </div>

            {stats.pages.length > 0 && (
              <Flex direction="column" gap={3}>
                <Text size={1} weight="semibold">
                  Top pages
                </Text>
                {stats.pages.map((page) => (
                  <Flex key={page.value} justify="space-between" gap={3}>
                    <Box flex={1} style={{minWidth: 0}}>
                      <Text size={1} textOverflow="ellipsis">
                        {page.value}
                      </Text>
                    </Box>
                    <Text size={1} muted>
                      {formatNumber(page.pageviews)}
                    </Text>
                  </Flex>
                ))}
              </Flex>
            )}
          </>
        )}

        {pageUrl && (
          <Text size={1}>
            <a href={pageUrl} target="_blank" rel="noopener noreferrer">
              Open the full dashboard
            </a>
          </Text>
        )}
      </Flex>
    </Card>
  )
}
