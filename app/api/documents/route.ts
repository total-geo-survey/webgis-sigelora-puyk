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
    const baseUrl = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(/\/$/, "");

    // Pemetaan nama folder R2 ke kategori katalog
    const folderCategories: Record<string, string> = {
      "Buku Profil Kesehatan Kota Yogyakarta": "Kesehatan",
      "Kesehatan": "Kesehatan",
      "Transportasi": "Transportasi",
      "Lingkungan": "Lingkungan",
      "Peta dan Data Spasial": "Peta & Data Spasial",
      "Statistik dan Kependudukan": "Statistik & Kependudukan",
      "Dokumen Perencanaan dan Referensi":
        "Dokumen Perencanaan & Referensi",
    };

    // Mengambil seluruh objek, termasuk jika jumlahnya lebih dari 1.000
    let objects: {
      Key?: string;
      Size?: number;
      LastModified?: Date;
    }[] = [];

    let continuationToken: string | undefined;

    do {
      const listed = await client.send(
        new ListObjectsV2Command({
          Bucket: r2Bucket,
          Prefix: PREFIX,
          ContinuationToken: continuationToken,
        })
      );

      objects = objects.concat(listed.Contents ?? []);
      continuationToken = listed.NextContinuationToken;
    } while (continuationToken);

    const documents = await Promise.all(
      objects
        .filter(
          (obj) =>
            obj.Key &&
            !obj.Key.endsWith("/") &&
            !obj.Key.includes("/_metadata/")
        )
        .map(async (obj) => {
          const key = obj.Key!;

          try {
            const head = await client.send(
              new HeadObjectCommand({
                Bucket: r2Bucket,
                Key: key,
              })
            );

            const meta = head.Metadata ?? {};
            const filename = key.split("/").pop() ?? key;
            const folder = key.split("/")[1] ?? "";

            const ext = filename.split(".").pop()?.toUpperCase() ?? "PDF";

            // Tahun otomatis dibaca dari nama file
            const yearMatch = filename.match(/\b(20\d{2})\b/);

            const year =
              Number(meta.year) ||
              (yearMatch ? Number(yearMatch[1]) : 0) ||
              new Date(obj.LastModified ?? Date.now()).getFullYear();

            // Kategori dibaca dari metadata atau nama folder
            const category =
              (meta.category
                ? decodeURIComponent(meta.category)
                : folderCategories[folder]) ||
              "Dokumen Perencanaan & Referensi";

            // Judul dokumen
            const title = meta.title
              ? decodeURIComponent(meta.title)
              : filename.replace(/\.[^.]+$/, "").replace(/[_-]/g, " ");

            // URL publik file melalui Cloudflare Worker
            const url = baseUrl
              ? `${baseUrl}/${key
                  .split("/")
                  .map(encodeURIComponent)
                  .join("/")}`
              : null;

            return {
              id: key,
              title,
              category,
              year,
              format: ext,
              description: meta.description
                ? decodeURIComponent(meta.description)
                : `Dokumen ${category} Kota Yogyakarta tahun ${year}.`,
              size: obj.Size ?? 0,
              lastModified: obj.LastModified?.toISOString() ?? null,
              url,
            };
          } catch (error) {
            console.error("Gagal membaca metadata:", key, error);
            return null;
          }
        })
    );

    return NextResponse.json({
      success: true,
      documents: documents.filter(Boolean),
    });
  } catch (error) {
    console.error("R2 documents list error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal membaca daftar dokumen dari R2.",
      },
      { status: 500 }
    );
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
