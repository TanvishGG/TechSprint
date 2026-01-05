import { Hono } from 'hono'
import { db } from '../firebase.js'
import { authMiddleware } from '../middleware.js'
import type { DecodedIdToken } from 'firebase-admin/auth'

type Variables = {
  user: DecodedIdToken
}

const historyRouter = new Hono<{ Variables: Variables }>()

historyRouter.use('*', authMiddleware)

historyRouter.post('/log', async (c) => {
  const user = c.get('user')
  const { type, data, notes } = await c.req.json()

  if (!type || !data) {
    return c.json({ error: 'Type and data are required' }, 400)
  }

  try {
    const logEntry = {
      type,
      data,
      notes: notes || '',
      timestamp: new Date().toISOString(),
      source: 'manual'
    }

    await db.collection('users').doc(user.uid).collection('history').add(logEntry)

    return c.json({ message: 'Log entry added successfully' }, 201)
  } catch (error) {
    console.error('Error adding history log:', error)
    return c.json({ error: 'Failed to add log entry' }, 500)
  }
})

historyRouter.get('/', async (c) => {
  const user = c.get('user')
  const { limit = '20', type } = c.req.query()

  try {
    let query = db.collection('users').doc(user.uid).collection('history')
      .orderBy('timestamp', 'desc')
      .limit(Number(limit))

    if (type) {
      query = query.where('type', '==', type)
    }

    const snapshot = await query.get()
    const history = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return c.json({
      uid: user.uid,
      history
    })
  } catch (error) {
    console.error('Error fetching history:', error)
    return c.json({ error: 'Failed to fetch history' }, 500)
  }
})

export default historyRouter
