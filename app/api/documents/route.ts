
import { NextRequest, NextResponse } from "next/server";
import {
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getR2Client, r2Bucket } from "../../lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "dokumen/";
const MAX_FILE_SIZE = 4 * 1024 * 1024;

const ALLOWED = new Set([
  "pdf",
  "xlsx",
  "xls",
  "docx",
  "doc",
  "csv",
]);

// Khusus kategori dokumen.
// Peta & Data Spasial tidak dimasukkan di sini karena
// kategorinya akan mengambil data GeoJSON dari sumber terpisah.
const DOCUMENT_CATEGORIES = [
  "Kesehatan",
  "Transportasi",
  "Lingkungan",
  "Statistik & Kependudukan",
  "Dokumen Perencanaan & Referensi",
] as const;

const DEFAULT_CATEGORY = "Dokumen Perencanaan & Referensi";

const slug = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "dokumen";

const safeDecode = (value?: string) => {
  if (!value) return "";

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

// ==========================================
// DETEKSI KATEGORI OTOMATIS
// ==========================================

function detectCategory(key: string): string {
  const text = key
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]+/g, " ");

  // 1. Kesehatan
  if (
    /kesehatan|puskesmas|rumah sakit|profil kesehatan|posyandu|sanitasi kesehatan/.test(
      text
    )
  ) {
    return "Kesehatan";
  }

  // 2. Transportasi
  if (
    /kecelakaan|lalu lintas|lalulintas|transportasi|angkutan|volume lalu lintas|traffic/.test(
      text
    )
  ) {
    return "Transportasi";
  }

  // 3. Lingkungan
  if (
    /slhd|lingkungan|kualitas air|kualitas udara|udara ambien|air limbah|pencemaran|emisi|limbah/.test(
      text
    )
  ) {
    return "Lingkungan";
  }

  // 4. Statistik dan Kependudukan
  if (
    /kependudukan|kota yogyakarta dalam angka|dalam angka|statistik|jumlah penduduk|demografi|sensus/.test(
      text
    )
  ) {
    return "Statistik & Kependudukan";
  }

  // 5. Dokumen yang tidak terdeteksi
  // otomatis masuk kategori referensi.
  // Tidak ada deteksi Peta & Data Spasial di API ini.
  return DEFAULT_CATEGORY;
}

// ==========================================
// DETEKSI TAHUN
// ==========================================

function getYear(
  key: string,
  metadataYear?: string,
  lastModified?: Date
): number {
  const metadataValue = Number(metadataYear);

  if (metadataValue >= 1900 && metadataValue <= 2100) {
    return metadataValue;
  }

  const yearMatch = key.match(/\b(20\d{2})\b/);

  if (yearMatch) {
    return Number(yearMatch[1]);
  }

  return new Date(lastModified ?? Date.now()).getFullYear();
}

// ==========================================
// URL PUBLIK CLOUDFLARE WORKER
// ==========================================

function getPublicUrl(key: string): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(
    /\/$/,
    ""
  );

  if (!baseUrl) return null;

  return `${baseUrl}/${key
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

// ==========================================
// GET: MEMBACA DOKUMEN DARI R2
// ==========================================

export async function GET() {
  try {
    const client = getR2Client();

    let objects: {
      Key?: string;
      Size?: number;
      LastModified?: Date;
    }[] = [];

    let continuationToken: string | undefined;

    // Mengambil seluruh file dengan pagination.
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

    // Hanya mengambil dokumen yang formatnya didukung.
    const validObjects = objects.filter((obj) => {
      if (!obj.Key || obj.Key.endsWith("/")) return false;
      if (obj.Key.includes("/_metadata/")) return false;

      const filename = obj.Key.split("/").pop() ?? "";
      const ext = filename.split(".").pop()?.toLowerCase() ?? "";

      return ALLOWED.has(ext);
    });

    const documents = await Promise.all(
      validObjects.map(async (obj) => {
        const key = obj.Key!;

        try {
          const head = await client.send(
            new HeadObjectCommand({
              Bucket: r2Bucket,
              Key: key,
            })
          );

          const metadata = head.Metadata ?? {};
          const filename = key.split("/").pop() ?? key;
          const ext = filename.split(".").pop()?.toUpperCase() ?? "PDF";

          // Judul dokumen
          const title =
            safeDecode(metadata.title) ||
            filename
              .replace(/\.[^.]+$/, "")
              .replace(/[_-]/g, " ");

          // Kategori metadata hanya diterima jika termasuk
          // kategori dokumen yang diizinkan.
          const metadataCategory = safeDecode(metadata.category);

          const category = DOCUMENT_CATEGORIES.includes(
            metadataCategory as (typeof DOCUMENT_CATEGORIES)[number]
          )
            ? metadataCategory
            : detectCategory(key);

          // Tahun otomatis dari metadata, nama file, atau tanggal upload.
          const year = getYear(
            key,
            metadata.year,
            obj.LastModified
          );

          const description =
            safeDecode(metadata.description) ||
            `Dokumen ${category} Kota Yogyakarta tahun ${year}.`;

          return {
            id: key,
            title,
            category,
            year,
            format: ext,
            description,
            size: obj.Size ?? 0,
            lastModified: obj.LastModified?.toISOString() ?? null,
            url: getPublicUrl(key),
          };
        } catch (error) {
          console.error("Gagal membaca metadata:", key, error);
          return null;
        }
      })
    );

    const result = documents
      .filter((item) => item !== null)
      .sort((a, b) => {
        if (!a || !b) return 0;
        return b.year - a.year || a.title.localeCompare(b.title);
      });

    return NextResponse.json(
      {
        success: true,
        total: result.length,
        documents: result,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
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

// ==========================================
// POST: UPLOAD DOKUMEN KE R2
// ==========================================

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();

    const file = form.get("file");
    const title = String(form.get("title") ?? "").trim();
    const category = String(form.get("category") ?? "").trim();
    const year = String(form.get("year") ?? "").trim();
    const description = String(
      form.get("description") ?? ""
    ).trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "Pilih file dokumen terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

    if (!ALLOWED.has(ext)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Format yang didukung: PDF, XLSX, XLS, DOCX, DOC, dan CSV.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "Ukuran file maksimal 4 MB untuk metode upload ini.",
        },
        { status: 413 }
      );
    }

    if (
      !title ||
      !DOCUMENT_CATEGORIES.includes(
        category as (typeof DOCUMENT_CATEGORIES)[number]
      ) ||
      !/^\d{4}$/.test(year)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Nama, kategori dokumen, dan tahun wajib diisi dengan benar.",
        },
        { status: 400 }
      );
    }

    const safeName = `${slug(title)}.${ext}`;

    const key = `${PREFIX}${slug(category)}/${year}/${Date.now()}-${safeName}`;

    const bytes = Buffer.from(await file.arrayBuffer());

    await getR2Client().send(
      new PutObjectCommand({
        Bucket: r2Bucket,
        Key: key,
        Body: bytes,
        ContentLength: bytes.length,
        ContentType: file.type || "application/octet-stream",
        Metadata: {
          title: encodeURIComponent(title),
          category: encodeURIComponent(category),
          year,
          description: encodeURIComponent(
            description || `Dokumen ${category} Kota Yogyakarta tahun ${year}.`
          ),
        },
      })
    );

    return NextResponse.json({
      success: true,
      message: "Dokumen berhasil diunggah.",
      key,
    });
  } catch (error) {
    console.error("R2 document upload error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Upload gagal. Periksa kredensial dan izin R2, lalu cek Vercel Logs.",
      },
      { status: 500 }
    );
  }
}
