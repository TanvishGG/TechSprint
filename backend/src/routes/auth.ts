import { Hono } from 'hono'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { db, auth } from '../firebase.js'
import { authMiddleware } from '../middleware.js'

type Variables = {
  user: DecodedIdToken
}

export const authRouter = new Hono<{ Variables: Variables }>()

authRouter.post('/sync', authMiddleware, async (c) => {
  const user = c.get('user')
  const { name, bio, role, crops, farmSize, waterSource, location } = await c.req.json()

  try {
    const userRef = db.collection('users').doc(user.uid)
    const doc = await userRef.get()

    if (!doc.exists) {
      await userRef.set({
        name: name || user.name || '',
        bio: bio || '',
        role: role || 'user',
        crops: crops || [],
        farmSize: farmSize || '',
        waterSource: waterSource || '',
        location: location || '',
        email: user.email,
        photoURL: user.picture || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
      return c.json({ message: 'User profile created successfully', uid: user.uid }, 201)
    }

    return c.json({ message: 'User profile already exists', uid: user.uid }, 200)
  } catch (error) {
    console.error('Error syncing user:', error)
    return c.json({
      error: 'Failed to sync user',
      details: error instanceof Error ? error.message : String(error)
    }, 500)
  }
})

authRouter.post('/profile', authMiddleware, async (c) => {
  const user = c.get('user')
  const { name, bio, role, crops, farmSize, waterSource, location } = await c.req.json()

  try {
    await db.collection('users').doc(user.uid).set({
      name,
      bio,
      role,
      crops,
      farmSize,
      waterSource,
      location,
      email: user.email,
      updatedAt: new Date().toISOString()
    }, { merge: true })

    if (name) {
      await auth.updateUser(user.uid, {
        displayName: name
      })
    }

    return c.json({ message: 'Profile updated successfully' })
  } catch (error) {
    console.error('Error updating profile:', error)
    return c.json({ error: 'Failed to update profile' }, 500)
  }
})

authRouter.get('/profile', authMiddleware, async (c) => {
  const user = c.get('user')

  try {
    const doc = await db.collection('users').doc(user.uid).get()

    if (!doc.exists) {

      return c.json({
        uid: user.uid,
        email: user.email,
        name: user.name || '',
        photoURL: user.picture || '',
        role: 'user',
        bio: ''
      })
    }

    return c.json(doc.data())
  } catch (error) {
    console.error('Error fetching profile:', error)
    return c.json({ error: 'Failed to fetch profile' }, 500)
  }
})
