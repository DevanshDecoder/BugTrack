import mongoose from 'mongoose';

// Setup connection lifecycle event listeners
mongoose.connection.on('connected', () => {
  console.log(`[BugTracker DB] Successfully connected to database: '${mongoose.connection.name}' on ${mongoose.connection.host}`);
});

mongoose.connection.on('error', (err) => {
  console.error(`[BugTracker DB Connection Error]: ${err.message}`);
});

mongoose.connection.on('disconnected', () => {
  console.warn('[BugTracker DB] MongoDB connection lost. Re-establishing connection...');
});

const connectDB = async (retryCount = 0) => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (globalThis.__bugtrackerDbPromise) {
    return globalThis.__bugtrackerDbPromise;
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bugtrack';
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

  const connectPromise = (async () => {
    try {
      const conn = await mongoose.connect(uri, {
        dbName: 'bugtrack', // Guarantees all data always lands in 'bugtrack' DB
        serverSelectionTimeoutMS: 10000,
      });
      return conn;
    } catch (error) {
      globalThis.__bugtrackerDbPromise = null;
      console.error(`[BugTracker DB Error] Connection attempt failed: ${error.message}`);

      // In serverless mode, let the caller handle retries/HTTP 503 instead of sleeping/exiting
      if (isServerless) {
        throw error;
      }

      // Auto-retry up to 3 times on traditional Node server boot
      if (retryCount < 3) {
        console.log(`[BugTracker DB] Retrying connection (${retryCount + 1}/3) in 3 seconds...`);
        await new Promise((resolve) => setTimeout(resolve, 3000));
        return connectDB(retryCount + 1);
      }

      if (process.env.NODE_ENV === 'production') {
        console.error('[BugTracker DB Fatal] Could not connect to MongoDB Atlas in production. Exiting.');
        process.exit(1);
      }
      throw error;
    }
  })();

  globalThis.__bugtrackerDbPromise = connectPromise;
  return connectPromise;
};

export default connectDB;
