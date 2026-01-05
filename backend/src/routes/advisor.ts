import { Hono } from 'hono'
import { GoogleGenAI, Type } from '@google/genai'
import { db } from '../firebase.js'
import { authMiddleware, optionalAuthMiddleware } from '../middleware.js'
import type { DecodedIdToken } from 'firebase-admin/auth'

type Variables = {
  user: DecodedIdToken | undefined
}

const advisorRouter = new Hono<{ Variables: Variables }>()
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
const model = 'gemini-flash-latest'

advisorRouter.post('/new-tech', optionalAuthMiddleware, async (c) => {
  const { crop, location, farmSize } = await c.req.json()
  const user = c.get('user')

  let userProfile: any = {}
  if (user) {
    const doc = await db.collection('users').doc(user.uid).get()
    if (doc.exists) {
      userProfile = doc.data()
    }
  }


  const finalCrop = crop || (userProfile.crops && userProfile.crops.length > 0 ? userProfile.crops.join(', ') : '')
  const finalLocation = location || userProfile.location || ''
  const finalFarmSize = farmSize || userProfile.farmSize || ''

  const prompt = `
    Act as an agricultural technology expert.
    Suggest 3-5 new or available technologies (including DIY options) for a farmer with the following profile:
    - Crop: ${finalCrop}
    - Location: ${finalLocation}
    - Farm Size: ${finalFarmSize}
    - Water Source: ${userProfile.waterSource || 'Unknown'}

    For each technology, provide:
    1. Name
    2. Description (how it works)
    3. Benefits (why use it)
    4. Estimated Cost (Low/Medium/High)
    5. DIY Feasibility (Yes/No - if Yes, briefly explain how)

    Format the response as JSON.
  `

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              benefits: { type: Type.STRING },
              cost: { type: Type.STRING },
              diy_feasibility: { type: Type.STRING }
            },
            required: ["name", "description", "benefits", "cost", "diy_feasibility"]
          }
        }
      }
    })

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "[]"
    return c.json(JSON.parse(text))
  } catch (error) {
    console.error('Error generating tech advice:', error)
    return c.json({ error: 'Failed to generate advice' }, 500)
  }
})

advisorRouter.post('/farm-care', authMiddleware, async (c) => {
  const user = c.get('user')

  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401)
  }

  try {
    let body: any = {}
    try {
      body = await c.req.json()
    } catch (e) {

    }
    const { action, type, details } = body

    const userDoc = await db.collection('users').doc(user.uid).get()
    const userProfile = userDoc.exists ? userDoc.data() : {}


    const historySnapshot = await db.collection('users').doc(user.uid).collection('history')
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get()

    let history = historySnapshot.docs.map(doc => doc.data())

    if (action) {
      const newLog = {
        type: type || 'activity',
        action: action,
        data: details || {},
        timestamp: new Date().toISOString(),
        source: 'advisor'
      }
      await db.collection('users').doc(user.uid).collection('history').add(newLog)
      history.unshift(newLog)
    }

    const prompt = `
      Act as a farm care consultant.

      Farmer Profile:
      - Crops: ${userProfile?.crops ? userProfile.crops.join(', ') : 'Unknown'}
      - Farm Size: ${userProfile?.farmSize || 'Unknown'}
      - Location: ${userProfile?.location || 'Unknown'}
      - Water Source: ${userProfile?.waterSource || 'Unknown'}

      Analyze the following recent activities/logs of a farmer:
      ${JSON.stringify(history)}

      ${action ? `The farmer just reported: "${action}". Focus on this.` : ''}

      Based on this history, the farmer's profile, and general best practices, provide:
      1. Analysis of their current routine${action ? ' and the recent action' : ''}.
      2. Suggested next steps for the coming week.
      3. Recommended actions to improve yield or prevent issues.

      Format the response as JSON with keys: "analysis", "next_steps", "recommendations".
    `

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            next_steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["analysis", "next_steps", "recommendations"]
        }
      }
    })

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
    return c.json(JSON.parse(text))
  } catch (error) {
    console.error('Error analyzing farm care:', error)
    return c.json({ error: 'Failed to analyze farm care' }, 500)
  }
})

advisorRouter.post('/crop-justification', optionalAuthMiddleware, async (c) => {
  const { recommendedCrop, n, p, k, temperature, humidity, ph, rainfall } = await c.req.json()

  const prompt = `
    You are an agricultural expert providing focused justification for crop recommendations.
    Parameters: N=${n} mg/kg, P=${p} mg/kg, K=${k} mg/kg, pH=${ph}, Temp=${temperature}°C, Humidity=${humidity}%, Rainfall=${rainfall}mm
    Why is "${recommendedCrop}" the best choice?
    Return ONLY a JSON object: {"nutrient_match": "...", "climate_suitability": "...", "benefits": "...", "risks": "...", "tips": "..."}
  `

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { responseMimeType: 'application/json' }
    })
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
    return c.json(JSON.parse(text))
  } catch (error) {
    return c.json({ error: 'Failed to generate justification' }, 500)
  }
})

advisorRouter.post('/market-analysis', optionalAuthMiddleware, async (c) => {
  const { crop, state, district, predictedYield, area, season, year } = await c.req.json()

  const prompt = `
    Market analysis for ${crop} in ${district}, ${state}.
    Yield: ${predictedYield}, Area: ${area}, Season: ${season}, Year: ${year}.
    Provide realistic Indian market prices/profits.
    Return JSON: {
      "current_market_price": (number),
      "price_range": {"min": (number), "max": (number)},
      "profit_analysis": {"total_revenue": (number), "estimated_costs": (number), "net_profit": (number), "profit_per_hectare": (number)},
      "market_trends": (string),
      "selling_strategies": (string),
      "risk_factors": (string),
      "government_support": (string)
    }
  `
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { responseMimeType: 'application/json' }
    })
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
    return c.json(JSON.parse(text))
  } catch (error) {
    return c.json({ error: 'Failed to generate market analysis' }, 500)
  }
})

advisorRouter.post('/pest-info', optionalAuthMiddleware, async (c) => {
  const { pestName, userContext } = await c.req.json()

  const prompt = `
    Provide detailed info about pest: "${pestName}". ${userContext || ''}
    Return JSON: {
      "pest_name": "${pestName}",
      "scientific_name": "...",
      "description": "...",
      "affected_crops": ["..."],
      "damage_symptoms": "...",
      "lifecycle": "...",
      "prevention_methods": ["..."],
      "organic_treatments": ["..."],
      "chemical_treatments": ["..."],
      "integrated_management": "...",
      "timing": "...",
      "precautions": "...",
      "economic_importance": "...",
      "monitoring_tips": "...",
      "local_recommendations": "..."
    }
  `
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { responseMimeType: 'application/json' }
    })
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
    return c.json(JSON.parse(text))
  } catch (error) {
    return c.json({ error: 'Failed to generate pest info' }, 500)
  }
})

export default advisorRouter;

