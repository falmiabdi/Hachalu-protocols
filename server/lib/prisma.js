const { PrismaClient } = require("@prisma/client");

// Singleton Prisma client — import this everywhere instead of creating new instances.
// In dev, avoid creating multiple clients (hot-reload can leak connections).
const globalForPrisma = globalThis;
const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

module.exports = prisma;
