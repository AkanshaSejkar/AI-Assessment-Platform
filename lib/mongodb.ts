// MongoDB connection with global caching to prevent exhausting Atlas connections
// during Next.js hot-reload in development (without caching, each file save creates
// a new Mongoose connection and quickly hits the free-tier 100-connection limit)

import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI!; // must be set in .env.local

// Extend the Node.js global type to hold our cached connection
const globalWithMongoose = global as typeof globalThis & {
  mongoose: {
    conn: typeof mongoose | null; // the resolved connection
    promise: Promise<typeof mongoose> | null; // in-flight connection promise
  };
};

// Initialise the cache slot once if it doesn't exist yet
if (!globalWithMongoose.mongoose) {
  globalWithMongoose.mongoose = { conn: null, promise: null };
}

// Returns a connected Mongoose instance, reusing an existing connection if available
export async function connectDB() {
  // Return cached connection immediately if one exists
  if (globalWithMongoose.mongoose.conn) {
    return globalWithMongoose.mongoose.conn;
  }

  // Start a new connection only if one isn't already in flight
  if (!globalWithMongoose.mongoose.promise) {
    globalWithMongoose.mongoose.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false, // fail fast if disconnected rather than buffering
    });
  }

  // Wait for the connection and cache it
  globalWithMongoose.mongoose.conn = await globalWithMongoose.mongoose.promise;
  return globalWithMongoose.mongoose.conn;
}
