#!/usr/bin/env node
/**
 * Upload a local image/file to Cloudflare R2.
 * Usage: node scripts/upload-to-r2.mjs <local-file-path> [r2-key]
 * Example: node scripts/upload-to-r2.mjs ./photo.jpg gallery/photo.jpg
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// Load .env if present
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const BUCKET = process.env.R2_BUCKET || "techsprint";
const ACCESS_KEY = process.env.R2_ACCESS_KEY_ID;
const SECRET_KEY = process.env.R2_SECRET_ACCESS_KEY;
const PUBLIC_URL = process.env.R2_PUBLIC_URL;

if (!ACCOUNT_ID || !ACCESS_KEY || !SECRET_KEY) {
  console.error("Missing R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY in .env");
  process.exit(1);
}

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: node scripts/upload-to-r2.mjs <local-file-path> [r2-key]");
  process.exit(1);
}

const key = process.argv[3] || `gallery/${path.basename(filePath)}`;
const ext = path.extname(filePath).toLowerCase();
const mimeTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};
const contentType = mimeTypes[ext] || "application/octet-stream";

const HOST = `${ACCOUNT_ID}.r2.cloudflarestorage.com`;
const hmac = (k, d) => crypto.createHmac("sha256", k).update(d).digest();
const sha256 = (d) => crypto.createHash("sha256").update(d).digest("hex");

const buffer = fs.readFileSync(filePath);
const now = new Date();
const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
const dateStamp = amzDate.slice(0, 8);
const payloadHash = sha256(buffer);
const canonicalUri = `/${BUCKET}/${key}`;
const canonicalHeaders = `host:${HOST}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
const canonicalRequest = `PUT\n${canonicalUri}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${sha256(canonicalRequest)}`;
const signingKey = hmac(hmac(hmac(hmac(`AWS4${SECRET_KEY}`, dateStamp), "auto"), "s3"), "aws4_request");
const signature = crypto.createHmac("sha256", signingKey).update(stringToSign).digest("hex");

const res = await fetch(`https://${HOST}${canonicalUri}`, {
  method: "PUT",
  headers: {
    Host: HOST,
    "x-amz-date": amzDate,
    "x-amz-content-sha256": payloadHash,
    Authorization: `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    "Content-Type": contentType,
  },
  body: buffer,
});

if (!res.ok) {
  console.error(`Upload failed (${res.status}):`, await res.text());
  process.exit(1);
}

console.log(`Uploaded to: ${PUBLIC_URL ? `${PUBLIC_URL}/${key}` : key}`);
