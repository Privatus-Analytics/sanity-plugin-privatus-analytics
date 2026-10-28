import {defineConfig} from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'happy-dom',
    environmentOptions: {happyDOM: {settings: {disableIframePageLoading: true}}},
    globals: true,
    include: ['test/**/*.test.{ts,tsx}'],
  },
})
