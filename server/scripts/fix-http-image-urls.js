/*
 * One-time migration: rewrite all http://res.cloudinary.com URLs to https://
 * Run once: `node scripts/fix-http-image-urls.js` from the server/ directory.
 */
const dotenv = require("dotenv");
const path = require("path");
dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const mongoose = require("mongoose");

const HTTP = "http://res.cloudinary.com";
const HTTPS = "https://res.cloudinary.com";

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Connected → ${mongoose.connection.name}`);

  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();

  let totalDocs = 0;
  let totalCollections = 0;

  for (const { name } of collections) {
    const coll = db.collection(name);
    const cursor = coll.find({});
    let updatedInColl = 0;

    while (await cursor.hasNext()) {
      const doc = await cursor.next();
      const json = JSON.stringify(doc);
      if (!json.includes(HTTP)) continue;

      const fixed = JSON.parse(json.split(HTTP).join(HTTPS));
      await coll.replaceOne({ _id: doc._id }, fixed);
      updatedInColl++;
    }

    if (updatedInColl > 0) {
      console.log(`  ${name}: ${updatedInColl} docs updated`);
      totalDocs += updatedInColl;
      totalCollections++;
    }
  }

  console.log(`\nDone. Updated ${totalDocs} docs across ${totalCollections} collections.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
