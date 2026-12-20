import { createClient } from '@libsql/client';
import dotenv from 'dotenv';

// Local scripts load .env manually; on Vercel the variables are already set
// and dotenv is a harmless no-op.
dotenv.config();

let client = null;

export function getTursoClient() {
  if (client) return client;

  // Only server-side (non VITE_) variables are accepted. VITE_ variables are
  // inlined into the browser bundle by Vite, so they must never hold secrets.
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    return null;
  }

  client = createClient({
    url,
    authToken: authToken || undefined,
  });

  return client;
}
