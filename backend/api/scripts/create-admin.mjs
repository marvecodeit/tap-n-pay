import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

const databaseUrl = process.env.DATABASE_URL;
const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;

if (!databaseUrl || !email || !password || password.length < 12) {
  throw new Error(
    'Set DATABASE_URL, ADMIN_BOOTSTRAP_EMAIL, and ADMIN_BOOTSTRAP_PASSWORD (at least 12 characters).',
  );
}

const sql = neon(databaseUrl);
const existing = await sql`SELECT id FROM admin WHERE email = ${email} LIMIT 1`;
if (existing.length > 0) {
  throw new Error(`An admin account already exists for ${email}.`);
}

const passwordHash = await bcrypt.hash(password, 12);
await sql`INSERT INTO admin (email, password_hash) VALUES (${email}, ${passwordHash})`;
process.stdout.write(`Created admin account for ${email}.\n`);
