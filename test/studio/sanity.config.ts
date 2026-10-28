import {dashboardTool} from '@sanity/dashboard'
import {defineConfig} from 'sanity'
import {privatusAnalytics, privatusWidget} from 'sanity-plugin-privatus-analytics'

const shareUrl = 'https://privatusanalytics.com/share/test-token'

export default defineConfig({
  name: 'default',
  title: 'Privatus test studio',
  projectId: 'abc12345',
  dataset: 'production',
  plugins: [
    dashboardTool({widgets: [privatusWidget({shareUrl, period: '30d'})]}),
    privatusAnalytics({shareUrl}),
  ],
  schema: {types: []},
})
