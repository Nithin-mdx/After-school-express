// npm run export saves each collection as a json file
try { process.loadEnvFile() } catch {}
const fs = require('fs')
const path = require('path')
const { MongoClient, BSON: { EJSON } } = require('mongodb')

;(async () => {
  const client = await MongoClient.connect(process.env.MONGODB_URI)
  const db = client.db(process.env.DB_NAME || 'afterschool')
  const dir = path.join(__dirname, '..', 'mongodb-exports')
  fs.mkdirSync(dir, { recursive: true })
  // loop through each collection and write it to a file
  for (const { name } of await db.listCollections().toArray()) {
    const docs = await db.collection(name).find().toArray()
    fs.writeFileSync(path.join(dir, `${name}.json`), EJSON.stringify(docs, null, 2))
    console.log(`Exported ${docs.length} docs from ${name}`)
  }
  await client.close()
})().catch(err => { console.error(err); process.exit(1) })
