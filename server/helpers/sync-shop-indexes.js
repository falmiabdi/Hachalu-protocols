/**
 * syncShopIndexes
 *
 * Previously this fixed legacy MongoDB indexes. With Prisma, indexes are
 * managed declaratively in schema.prisma and applied via `prisma migrate`.
 * This file is kept as a no-op stub so existing callers don't break.
 */
async function syncShopIndexes() {
  console.log("[syncShopIndexes] Indexes are managed by Prisma migrations — no action needed.");
}

module.exports = { syncShopIndexes };
