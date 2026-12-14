import mongoose from 'mongoose';

export async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri || uri.includes('<username>') || uri.includes('<password>')) {
    throw new Error(
      'MONGODB_URI is missing or still uses placeholder values. Set a valid MongoDB Atlas connection string in backend/.env.'
    );
  }

  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri);
  return connection;
}
