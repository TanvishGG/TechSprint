import type { Context, Next } from 'hono'
import { auth } from './firebase.js'

export const authMiddleware = async (c: Context, next: Next) => {
  const authHeader = c.req.header('Authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized', message: 'Missing or invalid Authorization header' }, 401)
  }

  const idToken = authHeader.split('Bearer ')[1]

  try {
    const decodedToken = await auth.verifyIdToken(idToken)
    c.set('user', decodedToken)
    await next()
  } catch (error) {
    console.error('Error verifying auth token:', error)
    return c.json({ error: 'Unauthorized', message: 'Invalid or expired token' }, 401)
  }
}

export const optionalAuthMiddleware = async (c: Context, next: Next) => {
  const authHeader = c.req.header('Authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    await next()
    return
  }

  const idToken = authHeader.split('Bearer ')[1]

  try {
    const decodedToken = await auth.verifyIdToken(idToken)
    c.set('user', decodedToken)
  } catch (error) {

    console.log('Optional auth failed:', error)
  }

  await next()
}
