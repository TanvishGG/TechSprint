import { Hono } from 'hono'

const weatherRouter = new Hono()
const API_KEY = process.env.OPENWEATHER_API_KEY
const BASE_URL = 'https://api.openweathermap.org/data/2.5'

async function fetchWeather(endpoint: string, params: URLSearchParams) {
  params.append('appid', API_KEY || '')
  params.append('units', 'metric')

  const response = await fetch(`${BASE_URL}${endpoint}?${params.toString()}`)

  if (!response.ok) {
    const error = await response.json() as any
    throw new Error(error.message || 'Weather API failed')
  }

  return response.json()
}

weatherRouter.get('/', async (c) => {
  const { lat, long } = c.req.query()

  console.debug('Weather request params:', { lat, long })
  console.debug('OpenWeather API Key present:', !!API_KEY)

  if (!lat || !long) {
    return c.json({ error: 'Latitude and Longitude are required' }, 400)
  }

  if (!API_KEY) {
    return c.json({ error: 'Server configuration error: Missing Weather API Key' }, 500)
  }

  try {
    const params = new URLSearchParams({ lat, lon: long })

    const [current, forecast] = await Promise.all([
      fetchWeather('/weather', params),
      fetchWeather('/forecast', params)
    ])

    return c.json({
      current,
      forecast
    })
  } catch (error: any) {
    console.error('Error fetching weather:', error)
    return c.json({ error: error.message || 'Failed to fetch weather data' }, 500)
  }
})

weatherRouter.get('/current', async (c) => {
  const { lat, long } = c.req.query()
  if (!lat || !long) return c.json({ error: 'Latitude and Longitude are required' }, 400)

  try {
    const data = await fetchWeather('/weather', new URLSearchParams({ lat, lon: long }))
    return c.json(data)
  } catch (error: any) {
    return c.json({ error: error.message }, 500)
  }
})

weatherRouter.get('/forecast', async (c) => {
  const { lat, long } = c.req.query()
  if (!lat || !long) return c.json({ error: 'Latitude and Longitude are required' }, 400)

  try {
    const data = await fetchWeather('/forecast', new URLSearchParams({ lat, lon: long }))
    return c.json(data)
  } catch (error: any) {
    return c.json({ error: error.message }, 500)
  }
})

weatherRouter.get('/history', async (c) => {
  const { lat, long, dt } = c.req.query()
  if (!lat || !long || !dt) {
    return c.json({ error: 'Latitude, Longitude, and Date (dt - unix timestamp) are required' }, 400)
  }

  try {



    const params = new URLSearchParams({ lat, lon: long, dt })



    const data = await fetchWeather('/onecall/timemachine', params)
    return c.json(data)
  } catch (error: any) {
    console.error('Error fetching history:', error)
    return c.json({
      error: error.message,
      hint: 'History API access may be restricted on your plan.'
    }, 500)
  }
})

export default weatherRouter
