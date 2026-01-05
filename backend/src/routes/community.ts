import { Hono } from 'hono'
import { db } from '../firebase.js'
import { authMiddleware } from '../middleware.js'
import type { DecodedIdToken } from 'firebase-admin/auth'

type Variables = {
  user: DecodedIdToken
}

const communityRouter = new Hono<{ Variables: Variables }>()

communityRouter.get('/posts', async (c) => {
  try {
    const snapshot = await db.collection('community_posts')
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get()

    const posts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return c.json(posts)
  } catch (error) {
    return c.json({ error: 'Failed to fetch posts' }, 500)
  }
})

communityRouter.post('/posts', authMiddleware, async (c) => {
  const user = c.get('user')
  const { content, title, tags } = await c.req.json()

  if (!content || !title) {
    return c.json({ error: 'Title and content are required' }, 400)
  }

  try {
    const newPost = {
      title,
      content,
      tags: tags || [],
      authorId: user.uid,
      authorName: user.name || 'Anonymous',
      authorPhoto: user.picture || '',
      timestamp: new Date().toISOString(),
      likes: 0,
      comments: 0
    }

    const docRef = await db.collection('community_posts').add(newPost)
    return c.json({ message: 'Post created', id: docRef.id }, 201)
  } catch (error) {
    return c.json({ error: 'Failed to create post' }, 500)
  }
})

export default communityRouter
