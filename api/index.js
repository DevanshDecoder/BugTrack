import connectDB from '../server/src/config/db.js';
import app from '../server/src/app.js';

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (error) {
    return res.status(503).json({
      success: false,
      message:
        'Database connection unavailable. Please verify MONGODB_URI is set in Vercel Environment Variables and MongoDB Atlas Network Access allows 0.0.0.0/0.',
    });
  }

  return app(req, res);
}
