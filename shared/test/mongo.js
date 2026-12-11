import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

// A throwaway in-memory MongoDB for tests. Real mongod, real Mongoose behaviour, no Atlas account needed.
export async function startMongo() {
  const server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
  return {
    // Empty every collection but keep indexes (unique/compound indexes stay enforced).
    async reset() {
      const collections = await mongoose.connection.db.collections();
      await Promise.all(collections.map((c) => c.deleteMany({})));
    },
    async stop() {
      await mongoose.disconnect();
      await server.stop();
    },
  };
}
