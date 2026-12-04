import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const BUCKET = process.env.R2_BUCKET || "techsprint";
const ACCESS_KEY = process.env.R2_ACCESS_KEY_ID!;
const SECRET_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const PUBLIC_URL = process.env.R2_PUBLIC_URL!;
const HOST = `${ACCOUNT_ID}.r2.cloudflarestorage.com`;

const hmac = (k: crypto.BinaryLike, d: string) =>
  crypto.createHmac("sha256", k).update(d).digest();
const sha256 = (d: crypto.BinaryLike) =>
  crypto.createHash("sha256").update(d).digest("hex");

function signR2Request(
  method: string,
  canonicalUri: string,
  canonicalQuery: string,
  payloadHash: string
) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const canonicalHeaders = `host:${HOST}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = `${method}\n${canonicalUri}\n${canonicalQuery}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${sha256(canonicalRequest)}`;
  const signingKey = hmac(
    hmac(hmac(hmac(`AWS4${SECRET_KEY}`, dateStamp), "auto"), "s3"),
    "aws4_request"
  );
  const signature = crypto
    .createHmac("sha256", signingKey)
    .update(stringToSign)
    .digest("hex");

  return {
    amzDate,
    authorization: `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const key = formData.get("key") as string | null;

    if (!file || !key) {
      return NextResponse.json({ error: "Missing file or key" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const payloadHash = sha256(buffer);
    const canonicalUri = `/${BUCKET}/${key}`;
    const { amzDate, authorization } = signR2Request("PUT", canonicalUri, "", payloadHash);

    const res = await fetch(`https://${HOST}${canonicalUri}`, {
      method: "PUT",
      headers: {
        Host: HOST,
        "x-amz-date": amzDate,
        "x-amz-content-sha256": payloadHash,
        Authorization: authorization,
        "Content-Type": file.type || "application/octet-stream",
      },
      body: buffer,
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `R2 upload failed: ${res.status}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: `${PUBLIC_URL}/${key}` });
  } catch (error) {
    console.error("R2 POST error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
