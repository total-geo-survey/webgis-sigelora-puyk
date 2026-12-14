import { NextRequest, NextResponse } from "next/server";
import { HeadObjectCommand, ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, r2Bucket } from "../../lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PREFIX = "dokumen/";
const MAX_FILE_SIZE = 4 * 1024 * 1024; // Batas request body Vercel pada integrasi ini
const ALLOWED = new Set(["pdf", "xlsx", "xls", "docx", "doc", "csv"]);
const CATEGORIES = new Set([
  "Kesehatan", "Transportasi", "Lingkungan", "Peta & Data Spasial",
  "Statistik & Kependudukan", "Dokumen Perencanaan & Referensi",
]);
const slug = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "dokumen";

export async function GET() {
  try {
    const client = getR2Client();
    const listed = await client.send(new ListObjectsV2Command({ Bucket: r2Bucket, Prefix: PREFIX }));
    const objects = (listed.Contents ?? []).filter((o) => o.Key && !o.Key.endsWith("/") && !o.Key.includes("/_metadata/"));
    const documents = await Promise.all(objects.map(async (obj) => {
      const key = obj.Key!;
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket: r2Bucket, Key: key }));
        const meta = head.Metadata ?? {};
        const filename = key.split("/").pop() ?? key;
        const ext = filename.split(".").pop()?.toUpperCase() ?? "FILE";
        const baseUrl = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(/\/$/, "");
        return {
          id: key,
          title: meta.title ? decodeURIComponent(meta.title) : filename.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
          category: meta.category ? decodeURIComponent(meta.category) : "Dokumen Perencanaan & Referensi",
          year: Number(meta.year) || new Date(obj.LastModified ?? Date.now()).getFullYear(),
          format: ext === "XLS" ? "XLSX" : ext,
          description: meta.description ? decodeURIComponent(meta.description) : "Dokumen pendukung DELH.",
          size: obj.Size ?? 0,
          lastModified: obj.LastModified?.toISOString() ?? null,
          url: baseUrl ? `${baseUrl}/${key.split("/").map(encodeURIComponent).join("/")}` : null,
        };
      } catch {
        return null;
      }
    }));
    return NextResponse.json({ success: true, documents: documents.filter(Boolean) });
  } catch (error) {
    console.error("R2 documents list error:", error);
    return NextResponse.json({ success: false, message: "Gagal membaca daftar dokumen dari R2." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const title = String(form.get("title") ?? "").trim();
    const category = String(form.get("category") ?? "").trim();
    const year = String(form.get("year") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    if (!(file instanceof File)) return NextResponse.json({ success: false, message: "Pilih file dokumen terlebih dahulu." }, { status: 400 });
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED.has(ext)) return NextResponse.json({ success: false, message: "Format yang didukung: PDF, XLSX, XLS, DOCX, DOC, dan CSV." }, { status: 400 });
    if (file.size > MAX_FILE_SIZE) return NextResponse.json({ success: false, message: "Ukuran file maksimal 4 MB untuk metode upload ini." }, { status: 413 });
    if (!title || !CATEGORIES.has(category) || !/^\d{4}$/.test(year)) return NextResponse.json({ success: false, message: "Nama, kategori, dan tahun dokumen wajib diisi dengan benar." }, { status: 400 });
    const safeName = `${slug(title)}.${ext}`;
    const key = `${PREFIX}${slug(category)}/${year}/${Date.now()}-${safeName}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    await getR2Client().send(new PutObjectCommand({
      Bucket: r2Bucket, Key: key, Body: bytes, ContentLength: bytes.length,
      ContentType: file.type || "application/octet-stream",
      Metadata: { title: encodeURIComponent(title), category: encodeURIComponent(category), year, description: encodeURIComponent(description || "Dokumen pendukung DELH.") },
    }));
    return NextResponse.json({ success: true, message: "Dokumen berhasil diunggah.", key });
  } catch (error) {
    console.error("R2 document upload error:", error);
    return NextResponse.json({ success: false, message: "Upload gagal. Periksa kredensial dan izin R2, lalu cek Vercel Logs." }, { status: 500 });
  }
}
