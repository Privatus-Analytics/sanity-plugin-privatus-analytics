import {Card, Text} from '@sanity/ui'
import {createElement, type ComponentType} from 'react'
import {definePlugin} from 'sanity'

import {parseShareUrl, PrivatusError} from './api'
import {StatsCard} from './StatsCard'

export {formatChange, formatNumber, loadStats, normalizePeriod, parseShareUrl, PERIODS, PrivatusError} from './api'
export type {Metrics, PageRow, Period, ShareLink, Stats} from './api'
export {StatsCard} from './StatsCard'

/** A chart icon, so the plugin needs no icon package. */
export function PrivatusIcon() {
  return (
    <svg width="1em" height="1em" viewBox="0 0 25 25" fill="none" aria-hidden="true">
      <path d="M6 18.5v-5M12.5 18.5v-12M19 18.5v-8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export interface PrivatusToolOptions {
  /** A public or embed share link from Privatus Analytics (Site settings, Sharing). */
  shareUrl: string
  /** The name in the Studio's top menu. Defaults to "Analytics". */
  title?: string
  /** The tool's address in the Studio. Defaults to "analytics". */
  name?: string
}

function ToolError({message}: {message: string}) {
  return (
    <Card tone="critical" padding={4} margin={4} radius={2} role="alert">
      <Text size={1}>{message}</Text>
    </Card>
  )
}

function makeTool(shareUrl: string, title: string): ComponentType {
  return function PrivatusAnalyticsTool() {
    let embedUrl = ''
    try {
      embedUrl = parseShareUrl(shareUrl).embedUrl
    } catch (err) {
      return <ToolError message={err instanceof PrivatusError ? err.message : 'The shareUrl option is not valid.'} />
    }
    return (
      <iframe
        title={title}
        src={embedUrl}
        style={{border: 0, width: '100%', height: '100%', minHeight: '70vh', display: 'block'}}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    )
  }
}

/**
 * Adds an Analytics tool to the Studio's top menu with your full Privatus
 * Analytics dashboard, from a share link.
 */
export const privatusAnalytics = definePlugin<PrivatusToolOptions>((options) => {
  const title = options?.title || 'Analytics'
  return {
    name: 'sanity-plugin-privatus-analytics',
    tools: [
      {
        name: options?.name || 'analytics',
        title,
        icon: PrivatusIcon,
        component: makeTool(options?.shareUrl ?? '', title),
      },
    ],
  }
})

export interface PrivatusWidgetOptions {
  /** A public or embed share link from Privatus Analytics (Site settings, Sharing). */
  shareUrl: string
  /** today, yesterday, 24h, 7d (the default), 30d, 90d, mtd, last_month, ytd or 12mo. */
  period?: string
  /** How many top pages to list, 0 to 10. Defaults to 5. */
  topPages?: number
  /** The widget heading. Defaults to "Privatus Analytics". */
  title?: string
  layout?: {width?: 'auto' | 'small' | 'medium' | 'large' | 'full'; height?: 'auto' | 'small' | 'medium' | 'large' | 'full'}
}

/**
 * A widget for @sanity/dashboard with visitors, pageviews and top pages.
 */
export function privatusWidget(options: PrivatusWidgetOptions) {
  const {layout, ...props} = options
  return {
    name: 'privatus-analytics-widget',
    component: function PrivatusAnalyticsWidget() {
      return createElement(StatsCard, props)
    },
    layout: layout ?? {width: 'medium'},
  }
}
