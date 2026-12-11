export type R2LayerAsset = {
  id: string;
  label: string;
  objectKey: string;
  format: "geojson" | "image" | "3d";
};

// Sesuaikan objectKey dengan nama file yang benar-benar diunggah ke bucket R2.
export const r2LayerAssets: R2LayerAsset[] = [
  { id: "ruas-jalan-evaluasi", label: "Ruas Jalan Evaluasi", objectKey: "layers/ruas-jalan-evaluasi.geojson", format: "geojson" },
  { id: "batas-kecamatan", label: "Batas Kecamatan", objectKey: "layers/batas-kecamatan.geojson", format: "geojson" },
  { id: "batas-kelurahan", label: "Batas Kelurahan", objectKey: "layers/batas-kelurahan.geojson", format: "geojson" },
  { id: "titik-survei", label: "Titik Survei", objectKey: "layers/titik-survei.geojson", format: "geojson" },
  { id: "penggunaan-lahan", label: "Penggunaan Lahan", objectKey: "layers/penggunaan-lahan.geojson", format: "geojson" }
];

export function getPublicR2ObjectUrl(objectKey: string) {
  const base = process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/${objectKey.split("/").map(encodeURIComponent).join("/")}`;
}
