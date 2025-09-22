import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore"; // <-- Add this import
import { readFileSync } from "fs";
import { resolve } from "path";

const serviceAccountPath = resolve("service-key.json");
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf8"));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

const db = getFirestore(); // <-- Change this line

export { db };