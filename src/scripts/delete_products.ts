import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function run() {
  if (!process.env.MONGODB_URI) {
    console.error('No MONGODB_URI');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) {
    console.error('No db');
    process.exit(1);
  }

  const result = await db.collection('products').deleteMany({
    $or: [
      { sku: { $in: ['PF-OW-006', 'PF-LK-005'] } },
      { slug: { $in: ['wise-golden-pyrite-owl-wisdom-frame', 'lakshmi-kuber-wealth-preserver-pyrite-frame'] } },
      { name: { $regex: /owl|lakshmi kuber/i } }
    ]
  });

  console.log(`Successfully deleted ${result.deletedCount} products (Owl & Lakshmi Kuber).`);
  await mongoose.disconnect();
}

run();
