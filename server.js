// loads env file locally on render its set in the dashboard
try { process.loadEnvFile() } catch {}
const path = require('path')
const express = require('express')
const { MongoClient } = require('mongodb')

// connect to atlas with the native driver no mongoose
const client = new MongoClient(process.env.MONGODB_URI)
const db = client.db(process.env.DB_NAME || 'afterschool')
const lessons = db.collection('lesson')

const app = express()

// logger middleware prints every request
// time method url status time taken and body
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => {
    const body = req.body && Object.keys(req.body).length ? JSON.stringify(req.body) : ''
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms) ${body}`)
  })
  next()
})

// cors so github pages can call this server
app.use((req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  // browser checks with OPTIONS before post and put
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

// reads json body into req.body
app.use(express.json())

// static middleware for lesson images
// if the image isnt found it sends a 404 error
app.use('/images', express.static(path.join(__dirname, 'images')))
app.use('/images', (req, res) => res.status(404).json({ error: `Image not found: ${req.path}` }))

// home page lists all routes
app.get('/', (req, res) => res.json({ routes: ['GET /lessons', 'GET /images/:file'] }))

// GET /lessons returns all lessons
app.get('/lessons', async (req, res) => res.json(await lessons.find().toArray()))

// any other route gives 404
app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}` }))

// sends 500 if a route crashes
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Server error' })
})

// connect to db then start the server
const PORT = process.env.PORT || 3000
client.connect()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1) })
