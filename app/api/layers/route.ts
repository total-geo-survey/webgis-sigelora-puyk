import { NextRequest, NextResponse } from "next/server";
import { ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, r2Bucket } from "../../lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPLOAD_PREFIX = "gis/uploads/";
const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB, safe under Vercel Function body limit

type UploadedLayer = {
  id: string;
  label: string;
  objectKey: string;
  format: "geojson";
  lastModified: string | null;
  size: number;
};

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "layer";
}

export async function GET() {
  try {
    const client = getR2Client();
    const layers: UploadedLayer[] = [];
    let continuationToken: string | undefined;

    do {
      const result = await client.send(
        new ListObjectsV2Command({
          Bucket: r2Bucket,
          Prefix: UPLOAD_PREFIX,
          ContinuationToken: continuationToken,
        })
      );

      for (const object of result.Contents ?? []) {
        const objectKey = object.Key;
        if (!objectKey || objectKey.endsWith("/")) continue;

        const filename = objectKey.split("/").pop() ?? objectKey;
        if (!/\.geojson$/i.test(filename)) continue;

        const label = filename.replace(/\.geojson$/i, "");
        layers.push({
          id: `upload_${slugify(label)}`,
          label,
          objectKey,
          format: "geojson",
          lastModified: object.LastModified?.toISOString() ?? null,
          size: object.Size ?? 0,
        });
      }

      continuationToken = result.IsTruncated
        ? result.NextContinuationToken
        : undefined;
    } while (continuationToken);

    layers.sort((a, b) => a.label.localeCompare(b.label, "id"));
    return NextResponse.json(
      { success: true, total: layers.length, layers },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Gagal membaca daftar GeoJSON R2:", error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Gagal membaca data dari Cloudflare R2.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const uploadPassword = process.env.R2_UPLOAD_PASSWORD;
    if (!uploadPassword) {
      return NextResponse.json(
        { success: false, message: "R2_UPLOAD_PASSWORD belum diatur di environment variables." },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const submittedPassword = String(formData.get("password") ?? "");
    if (submittedPassword !== uploadPassword) {
      return NextResponse.json(
        { success: false, message: "Kode akses upload salah." },
        { status: 401 }
      );
    }
    const file = formData.get("file");
    const requestedName = String(formData.get("name") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, message: "Pilih file GeoJSON terlebih dahulu." }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ success: false, message: "File yang dipilih kosong." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, message: "Ukuran file maksimal 4 MB pada metode upload ini." }, { status: 413 });
    }

    const originalName = requestedName || file.name.replace(/\.(geojson|json)$/i, "");
    const safeName = originalName
      .normalize("NFKC")
      .replace(/[\\/\:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 100);

    if (!safeName) {
      return NextResponse.json({ success: false, message: "Nama layer tidak valid." }, { status: 400 });
    }

    if (!/\.(geojson|json)$/i.test(file.name)) {
      return NextResponse.json({ success: false, message: "Format file harus .geojson atau .json." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return NextResponse.json({ success: false, message: "Isi file bukan JSON yang valid." }, { status: 400 });
    }

    const geojson = parsed as { type?: unknown; features?: unknown };
    if (geojson?.type !== "FeatureCollection" || !Array.isArray(geojson.features)) {
      return NextResponse.json(
        { success: false, message: "GeoJSON harus berupa FeatureCollection dengan array features." },
        { status: 400 }
      );
    }

    const normalizedName = safeName.replace(/\.(geojson|json)$/i, "");
    const objectKey = `${UPLOAD_PREFIX}${normalizedName}.geojson`;
    const client = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: r2Bucket,
        Key: objectKey,
        Body: bytes,
        ContentType: "application/geo+json; charset=utf-8",
      })
    );

    return NextResponse.json({
      success: true,
      message: "GeoJSON berhasil diunggah ke Cloudflare R2.",
      layer: {
        id: `upload_${slugify(normalizedName)}`,
        label: normalizedName,
        objectKey,
        format: "geojson",
      },
    });
  } catch (error) {
    console.error("Gagal mengunggah GeoJSON ke R2:", error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Upload ke Cloudflare R2 gagal.",
      },
      { status: 500 }
    );
  }
}
