// npm run seed clears the db and adds the lessons
try { process.loadEnvFile() } catch {}
const { MongoClient } = require('mongodb')

// subject location price icon and image with 5 spaces each
const lessons = [
  ['Maths', 'Hendon', 100, 'fa-calculator', 'maths.jpg'],
  ['English', 'Colindale', 90, 'fa-book', 'english.jpg'],
  ['Science', 'Brent Cross', 110, 'fa-flask', 'science.jpg'],
  ['Art', 'Golders Green', 80, 'fa-palette', 'art.jpg'],
  ['Music', 'Hendon', 95, 'fa-music', 'music.jpg'],
  ['Coding', 'Mill Hill', 120, 'fa-laptop-code', 'coding.jpg'],
  ['Chess', 'Colindale', 70, 'fa-chess', 'chess.jpg'],
  ['Drama', 'Brent Cross', 85, 'fa-masks-theater', 'drama.jpg'],
  ['Football', 'Mill Hill', 60, 'fa-futbol', 'football.jpg'],
  ['Swimming', 'Golders Green', 75, 'fa-person-swimming', 'swimming.jpg'],
  ['French', 'Hendon', 90, 'fa-language', 'french.jpg'],
  ['Robotics', 'Colindale', 130, 'fa-robot', 'robotics.jpg'],
].map(([topic, location, price, icon, image]) => ({ topic, location, price, space: 5, icon, image }))

;(async () => {
  const client = await MongoClient.connect(process.env.MONGODB_URI)
  const db = client.db(process.env.DB_NAME || 'afterschool')
  // wipe the old data first
  await db.collection('lesson').deleteMany({})
  await db.collection('lesson').insertMany(lessons)
  console.log(`Seeded ${lessons.length} lessons`)
  await client.close()
})().catch(err => { console.error(err); process.exit(1) })
