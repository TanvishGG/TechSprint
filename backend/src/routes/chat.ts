import { Hono } from 'hono'
import { GoogleGenAI } from '@google/genai'
import { db } from '../firebase.js'
import { optionalAuthMiddleware } from '../middleware.js'
import type { DecodedIdToken } from 'firebase-admin/auth'

type Variables = {
  user: DecodedIdToken | undefined
}

const chatRouter = new Hono<{ Variables: Variables }>()
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
const model = 'gemini-1.5-flash'

chatRouter.post('/converse', optionalAuthMiddleware, async (c) => {
  try {
    const { session_id, farmer_text, lang, crop, disease_name, disease_confidence, history } = await c.req.json()


    const user = c.get('user')
    if (user) {
      await db.collection('users').doc(user.uid).collection('chat_history').add({
        session_id,
        role: 'user',
        text: farmer_text,
        timestamp: new Date().toISOString()
      })
    }

    const systemPrompt = `
      You are Krishi Sakhi, an expert agricultural assistant for Indian farmers.
      Language: ${lang || 'en'}

      Context:
      ${crop ? `Crop: ${crop}` : ''}
      ${disease_name ? `Disease Detected: ${disease_name} (Confidence: ${disease_confidence})` : ''}

      Refuse to answer non-agricultural questions politely.
      Keep answers concise and practical.
    `

    const chatHistory = history?.map((msg: any) => ({
      role: msg.role === 'farmer' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    })) || []


    chatHistory.push({
      role: 'user',
      parts: [{ text: farmer_text }]
    })

    const response = await ai.models.generateContent({
      model,
      contents: [
        { role: 'user', parts: [{ text: systemPrompt }] },
        ...chatHistory
      ]
    })

    const responseText = response.candidates?.[0]?.content?.parts?.[0]?.text || "I apologize, I could not generate a response."


    if (user) {
      await db.collection('users').doc(user.uid).collection('chat_history').add({
        session_id,
        role: 'assistant',
        text: responseText,
        timestamp: new Date().toISOString()
      })
    }

    return c.json({
      response: responseText
    })

  } catch (error) {
    console.error('Chat error:', error)
    return c.json({ error: 'Failed to process chat request' }, 500)
  }
})

export default chatRouter
