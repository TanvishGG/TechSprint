import { Hono } from 'hono'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { GoogleGenAI, Type } from '@google/genai'
import { db } from '../firebase.js'
import { authMiddleware } from '../middleware.js'
import type { DecodedIdToken } from 'firebase-admin/auth'

type Variables = {
  user: DecodedIdToken
}

const schemesRouter = new Hono<{ Variables: Variables }>()
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
const model = 'gemini-flash-latest'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const schemesPath = join(dirname(dirname(dirname(__dirname))), 'data', 'schemes.json')

let schemesData: any[] = []

try {
  const data = readFileSync(schemesPath, 'utf-8')
  schemesData = JSON.parse(data)
} catch (error) {
  console.error('Error loading schemes data:', error)
}

schemesRouter.post('/suggest', authMiddleware, async (c) => {
  const user = c.get('user')

  try {
    const userDoc = await db.collection('users').doc(user.uid).get()
    const userProfile = userDoc.exists ? userDoc.data() : {}

    const schemesSummary = schemesData.map(s => ({
      name: s.name,
      eligibility: s.eligibility,
      objectives: s.objectives
    }))

    const prompt = `
      Act as a government scheme advisor for farmers.

      Farmer Profile:
      - Crops: ${userProfile?.crops ? userProfile.crops.join(', ') : 'Unknown'}
      - Farm Size: ${userProfile?.farmSize || 'Unknown'}
      - Location: ${userProfile?.location || 'Unknown'}
      - Category: ${userProfile?.category || 'Unknown'} (e.g., SC/ST/General)
      - Gender: ${userProfile?.gender || 'Unknown'}

      Here is a list of available government schemes:
      ${JSON.stringify(schemesSummary)}

      Based on the farmer's profile and the eligibility criteria, recommend the top 3-5 most relevant schemes.
      Return ONLY a JSON array of strings, where each string is the exact "name" of a recommended scheme.
    `

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    })

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "[]"
    const recommendedNames = JSON.parse(text)


    const recommendations = schemesData.filter(scheme => recommendedNames.includes(scheme.name))

    return c.json(recommendations)
  } catch (error) {
    console.error('Error suggesting schemes:', error)
    return c.json({ error: 'Failed to suggest schemes' }, 500)
  }
})

schemesRouter.get('/', (c) => {
  const { query } = c.req.query()

  if (!query) {
    return c.json(schemesData)
  }

  const lowerQuery = query.toLowerCase()
  const filtered = schemesData.filter(scheme =>
    scheme.name.toLowerCase().includes(lowerQuery) ||
    scheme.objectives.some((obj: string) => obj.toLowerCase().includes(lowerQuery)) ||
    scheme.eligibility.some((elig: string) => elig.toLowerCase().includes(lowerQuery))
  )

  return c.json(filtered)
})

schemesRouter.get('/:index', (c) => {
  const index = Number(c.req.param('index'))
  if (isNaN(index) || index < 0 || index >= schemesData.length) {
    return c.json({ error: 'Scheme not found' }, 404)
  }
  return c.json(schemesData[index])
})

export default schemesRouter
