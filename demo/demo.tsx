import {Card, Flex, studioTheme, Text, ThemeProvider} from '@sanity/ui'
import {createRoot} from 'react-dom/client'

import {StatsCard} from '../src/StatsCard'

const demo = {
  data: {
    site: {name: 'Acme Blog', domain: 'blog.example.com'},
    metrics: {visitors: 18432, pageviews: 51207},
    change: {visitors: 14.2, pageviews: 9.8},
    panels: {
      page: [
        {value: '/blog/headless-cms-guide', pageviews: 8120},
        {value: '/', pageviews: 6044},
        {value: '/pricing', pageviews: 3311},
        {value: '/blog/structured-content', pageviews: 2987},
        {value: '/docs/getting-started', pageviews: 2410},
      ],
    },
  },
}
const fetchImpl = async () => new Response(JSON.stringify(demo), {status: 200})

createRoot(document.getElementById('root')!).render(
  <ThemeProvider theme={studioTheme} scheme="light">
    <Card tone="transparent" padding={4}>
      <Flex direction="column" gap={4} style={{maxWidth: 560, margin: '0 auto'}}>
        <Text size={1} muted>Sanity Studio · Dashboard</Text>
        <StatsCard shareUrl="https://privatusanalytics.com/share/demo" period="30d" fetchImpl={fetchImpl} />
      </Flex>
    </Card>
  </ThemeProvider>,
)
