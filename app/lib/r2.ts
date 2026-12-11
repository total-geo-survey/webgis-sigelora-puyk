import "server-only";
import { S3Client } from "@aws-sdk/client-s3";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const r2Bucket = process.env.R2_BUCKET_NAME ?? "sigelora-data";

export function getR2Client() {
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Konfigurasi Cloudflare R2 belum lengkap. Periksa environment variables.");
  }

  return new S3Client({
    region: "auto",
    endpoint: process.env.R2_ENDPOINT || `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey }
  });
}
