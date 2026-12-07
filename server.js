// loads env file locally on render its set in the dashboard
try { process.loadEnvFile() } catch {}
const path = require('path')
const express = require('express')
const { MongoClient, ObjectId } = require('mongodb')

// connect to atlas with the native driver no mongoose
const client = new MongoClient(process.env.MONGODB_URI)
const db = client.db(process.env.DB_NAME || 'afterschool')
const lessons = db.collection('lesson')
const orders = db.collection('order')
const teachers = db.collection('teacher')

const app = express()

// turns id string into ObjectId or null if its invalid
const toId = s => (typeof s === 'string' && ObjectId.isValid(s) ? new ObjectId(s) : null)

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
app.get('/', (req, res) => res.json({ routes: ['GET /lessons', 'GET /search?q=&teacher=', 'GET /teachers', 'POST /orders', 'PUT /lessons/:id', 'GET /enrolment/:lessonid', 'GET /images/:file'] }))

// GET /lessons returns all lessons
app.get('/lessons', async (req, res) => res.json(await lessons.find().toArray()))

// GET /search searches topic location price and space
// price and space get turned into text so they can be searched
// can also filter by teacher
app.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const filter = {}
  if (q) {
    // escape special characters so the search doesnt break
    const re = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const numberContains = field => ({ $expr: { $regexMatch: { input: { $toString: field }, regex: re, options: 'i' } } })
    filter.$or = [
      { topic: { $regex: re, $options: 'i' } },
      { location: { $regex: re, $options: 'i' } },
      numberContains('$price'),
      numberContains('$space'),
    ]
  }
  // find the teacher then only show their lessons
  if (req.query.teacher) {
    const tchr = await teachers.findOne({ _id: toId(req.query.teacher) })
    if (!tchr) return res.status(404).json({ error: 'Teacher not found' })
    filter._id = { $in: tchr.lessonIds }
  }
  res.json(await lessons.find(filter).toArray())
})

// GET /teachers returns all teachers
app.get('/teachers', async (req, res) => res.json(await teachers.find().toArray()))

// POST /orders saves a new order
// one lesson id per space bought
// checks name phone and ids first
app.post('/orders', async (req, res) => {
  const { name, phone, lessonIDs } = req.body || {}
  const ids = Array.isArray(lessonIDs) ? lessonIDs.map(toId) : []
  if (typeof name !== 'string' || !/^[A-Za-z ]+$/.test(name.trim()) ||
      typeof phone !== 'string' || !/^\d+$/.test(phone) ||
      !ids.length || ids.includes(null)) {
    return res.status(400).json({ error: 'Invalid order: name must be letters, phone must be digits, lessonIDs must be lesson ids' })
  }
  const order = { name: name.trim(), phone, lessonIDs: ids, spaces: ids.length, createdAt: new Date() }
  const { insertedId } = await orders.insertOne(order)
  res.status(201).json({ _id: insertedId, ...order })
})

// PUT /lessons/:id updates any field of a lesson
// sets the exact value not just plus or minus one
// space must be a whole number
app.put('/lessons/:id', async (req, res) => {
  const _id = toId(req.params.id)
  if (!_id) return res.status(400).json({ error: 'Invalid lesson id' })
  const { _id: ignored, ...fields } = req.body || {}
  if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to update' })
  if ('space' in fields && !(Number.isInteger(fields.space) && fields.space >= 0)) {
    return res.status(400).json({ error: 'space must be a whole number >= 0' })
  }
  const updated = await lessons.findOneAndUpdate({ _id }, { $set: fields }, { returnDocument: 'after' })
  if (!updated) return res.status(404).json({ error: 'Lesson not found' })
  res.json(updated)
})

// GET /enrolment/:lessonid counts spaces bought for a lesson
// finds orders with the lesson splits the ids and counts them
app.get('/enrolment/:lessonid', async (req, res) => {
  const lessonId = toId(req.params.lessonid)
  if (!lessonId) return res.status(400).json({ error: 'Invalid lesson id' })
  const [result] = await orders.aggregate([
    { $match: { lessonIDs: lessonId } },
    { $unwind: '$lessonIDs' },
    { $match: { lessonIDs: lessonId } },
    { $count: 'enrolment' },
  ]).toArray()
  res.json({ lessonId, enrolment: result ? result.enrolment : 0 })
})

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
