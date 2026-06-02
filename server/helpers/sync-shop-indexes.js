const Shop = require("../models/Shop");

/**
 * Fixes legacy MongoDB shops collection that used unique index on `owner`
 * while the app now uses `sellerId`. Without this, new shops fail with
 * E11000 duplicate key on { owner: null }.
 */
async function syncShopIndexes() {
  const collection = Shop.collection;

  const shopsMissingOwner = await Shop.find({
    sellerId: { $ne: null },
    $or: [{ owner: { $exists: false } }, { owner: null }],
  }).select("_id sellerId");

  for (const shop of shopsMissingOwner) {
    await collection.updateOne({ _id: shop._id }, { $set: { owner: shop.sellerId } });
  }

  const shopsMissingSellerId = await Shop.find({
    owner: { $ne: null },
    $or: [{ sellerId: { $exists: false } }, { sellerId: null }],
  }).select("_id owner");

  for (const shop of shopsMissingSellerId) {
    await collection.updateOne({ _id: shop._id }, { $set: { sellerId: shop.owner } });
  }

  const indexes = await collection.indexes();
  const legacyOwnerIndex = indexes.find(
    (idx) => idx.key && idx.key.owner === 1 && idx.unique
  );

  if (legacyOwnerIndex) {
    await collection.dropIndex(legacyOwnerIndex.name);
    console.log(`[syncShopIndexes] Dropped legacy unique index: ${legacyOwnerIndex.name}`);
  }

  await Shop.syncIndexes();
  console.log("[syncShopIndexes] Shop indexes synced (sellerId unique)");
}

module.exports = { syncShopIndexes };
