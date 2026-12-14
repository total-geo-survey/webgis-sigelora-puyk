
import { NextResponse } from "next/server";
import {
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";

import { getR2Client, r2Bucket } from "@/app/lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const client = getR2Client();

    const result = await client.send(
      new ListObjectsV2Command({
        Bucket: r2Bucket,
        Prefix: "gis/uploads/",
      })
    );

    const layers = (result.Contents ?? [])
      .filter((object) => {
        const key = object.Key?.toLowerCase() ?? "";
        return key.endsWith(".geojson") || key.endsWith(".json");
      })
      .filter((object) => object.Key && !object.Key.endsWith("/"))
      .map((object) => {
        const objectKey = object.Key!;
        const filename = objectKey.split("/").pop() ?? objectKey;

        const label = filename.replace(/\.(geojson|json)$/i, "");

        const id = objectKey
          .replace(/^gis\/uploads\//, "")
          .replace(/\.(geojson|json)$/i, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "");

        return {
          id: `upload_${id}`,
          label,
          objectKey,
          format: "geojson" as const,
          lastModified: object.LastModified?.toISOString() ?? null,
          size: object.Size ?? 0,
        };
      });

    return NextResponse.json(
      {
        success: true,
        total: layers.length,
        layers,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Gagal membaca daftar GeoJSON R2:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membaca data R2",
      },
      { status: 500 }
    );
  }
}
