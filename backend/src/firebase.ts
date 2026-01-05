import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Path to service account file
const serviceAccountPath = join(dirname(dirname(__dirname)), "src", 'krishi-sakhi-ec514-firebase-adminsdk-fbsvc-5c8f2a12e2.json');
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));

let app;

if (getApps().length === 0) {
  app = initializeApp({
    credential: cert(serviceAccount),
    databaseURL: process.env.FIREBASE_DATABASE_URL || 'https://krishi-sakhi-ec514-default-rtdb.firebaseio.com'
  });
} else {
  app = getApps()[0];
}

export const rdb = getDatabase(app);
export const db = getFirestore(app);
export const auth = getAuth(app);
