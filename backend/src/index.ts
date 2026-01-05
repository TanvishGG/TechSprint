import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { authRouter } from './routes/auth.js'
import predictionsRouter from './routes/predictions.js'
import historyRouter from './routes/history.js'
import schemesRouter from './routes/schemes.js'
import advisorRouter from './routes/advisor.js'
import communityRouter from './routes/community.js'
import weatherRouter from './routes/weather.js'
import marketplaceRouter from './routes/marketplace.js'
import chatRouter from './routes/chat.js'

type Variables = {
  user: DecodedIdToken
}

const app = new Hono<{ Variables: Variables }>()

app.use('*', async (c, next) => {
  const startTime = Date.now()
  const method = c.req.method
  const path = c.req.path
  const query = c.req.query()


  console.log('\n' + '='.repeat(60))
  console.log(`📥 [${new Date().toISOString()}] ${method} ${path}`)

  if (Object.keys(query).length > 0) {
    console.log('📋 Query:', JSON.stringify(query, null, 2))
  }


  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    try {
      const contentType = c.req.header('content-type') || ''
      if (contentType.includes('application/json')) {
        const body = await c.req.json()
        console.log('📦 Body:', JSON.stringify(body, null, 2))
      } else if (contentType.includes('multipart/form-data')) {
        console.log('📦 Body: [multipart/form-data - file upload]')
      }
    } catch (e) {

    }
  }


  const authHeader = c.req.header('authorization')
  if (authHeader) {
    console.log('🔐 Auth: Bearer ***' + authHeader.slice(-10))
  }

  await next()


  const duration = Date.now() - startTime
  const status = c.res.status
  const statusEmoji = status >= 200 && status < 300 ? '✅' : status >= 400 ? '❌' : '⚠️'

  console.log(`📤 Response: ${statusEmoji} ${status} (${duration}ms)`)
  console.log('='.repeat(60))
})

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

app.route('/auth', authRouter);
app.route('/predictions', predictionsRouter);
app.route('/history', historyRouter);
app.route('/schemes', schemesRouter);
app.route('/advisor', advisorRouter);
app.route('/community', communityRouter);
app.route('/weather', weatherRouter);
app.route('/marketplace', marketplaceRouter);
app.route('/chat', chatRouter);

serve({
  fetch: app.fetch,
  port: Number(process.env.PORT) || 8080
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})
