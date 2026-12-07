/**
 * seed-admin.ts
 * Creates an admin user in the MongoDB database.
 * Run with: npx ts-node -r tsconfig-paths/register src/scripts/seed-admin.ts
 *
 * Or with tsx (already in devDeps): npx tsx src/scripts/seed-admin.ts
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const MONGODB_URI = process.env['MONGODB_URI'];
if (!MONGODB_URI) {
  console.error('❌  MONGODB_URI not set in .env');
  process.exit(1);
}

// The URI in .env has a trailing "/c4u" after the DB name which creates an
// invalid namespace. Strip everything after the last "/" in the path so the
// DB name is just "crystalsforyou".
const fixedUri = MONGODB_URI.replace(/\/([^/]+)\/[^/]+$/, '/$1');

// ── Admin credentials — change before running if you want custom values ──────
const ADMIN_NAME     = 'Moksh Desai';
const ADMIN_EMAIL    = 'admin@crystalsforyou.in';
const ADMIN_PASSWORD = 'Admin@123456';
const ADMIN_ROLE     = 'admin'; // 'admin' | 'staff'
// ─────────────────────────────────────────────────────────────────────────────

async function seed() {
  await mongoose.connect(fixedUri);
  console.log(`✅  Connected to MongoDB (DB: ${mongoose.connection.name})`);

  const db = mongoose.connection.db;
  if (!db) throw new Error('No DB connection');

  const usersCol = db.collection('users');

  // Check if already exists
  const existing = await usersCol.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    console.log(`ℹ️   User "${ADMIN_EMAIL}" already exists with role: ${existing['role']}`);
    console.log('    If you need to change the role, update it manually or delete the user first.');
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

  await usersCol.insertOne({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    passwordHash,
    role: ADMIN_ROLE,
    phone: '',
    addresses: [],
    failedLoginAttempts: 0,
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  console.log('');
  console.log('🎉  Admin user created successfully!');
  console.log('────────────────────────────────────');
  console.log(`    Email   : ${ADMIN_EMAIL}`);
  console.log(`    Password: ${ADMIN_PASSWORD}`);
  console.log(`    Role    : ${ADMIN_ROLE}`);
  console.log('────────────────────────────────────');
  console.log('    Now login at: http://localhost:5174');
  console.log('');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌  Seed failed:', err);
  process.exit(1);
});
