"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  X,
  Crosshair,
  Maximize,
  Layers,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Plus,
  Minus,
  LocateFixed,
  RefreshCw,
} from "lucide-react";
import type * as Leaflet from "leaflet";
import type { Feature, FeatureCollection, Position } from "geojson";
import { r2LayerAssets, getPublicR2ObjectUrl } from "../app/lib/data";

import styles from "./MapClient.module.css";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
type LayerItem = {
  id: string;
  label: string;
  color?: string;
  format?: string;
};

type LayerGroup = {
  title: string;
  items: LayerItem[];
};

type UploadedLayer = {
  id: string;
  label: string;
  objectKey: string;
  format: "geojson";
  lastModified: string | null;
  size: number;
};

type BasemapType = "osm" | "ortho" | "satellite";

type LocalSearchResult = {
  layerId: string;
  layerLabel: string;
  section: "Batas Administrasi" | "Jaringan Jalan";
  title: string;
  subtitle: string;
  feature: Feature;
  score: number;
};

// Pencarian tetap dibatasi pada empat layer yang dipilih.
// Batas administrasi ditampilkan lebih dahulu, lalu ruas jalan dalam wilayah yang dicari.
const SEARCH_LAYER_CONFIG = [
  { id: "batas_administrasi_kemantren", fields: ["nama", "kecamatan", "kemantren"], nameField: "nama", regionFields: ["kecamatan", "kemantren"], section: "Batas Administrasi" as const },
  { id: "batas_administrasi_kelurahan", fields: ["nama", "kelurahan", "kecamatan", "kemantren"], nameField: "nama", regionFields: ["kelurahan", "kecamatan", "kemantren"], section: "Batas Administrasi" as const },
  { id: "jalan_lingkungan", fields: ["nama_jalan", "kemantren", "kelurahan"], nameField: "nama_jalan", regionFields: ["kelurahan", "kemantren"], section: "Jaringan Jalan" as const },
  { id: "jalan_kota_garis", fields: [], nameField: "", regionFields: [], section: "Jaringan Jalan" as const },
];

const layerGroups: { title: string; ids: string[] }[] = [
  {
    title: "Batas Administrasi",
    ids: [
      "batas_administrasi_kampung",
      "batas_administrasi_kelurahan",
      "batas_administrasi_kemantren",
      "batas_administrasi_kota",
      "batas_administrasi_rw",
    ],
  },
  {
    title: "Atribut Jalan",
    ids: [
      "cermin_jalan", "high_mes_tower",
      "kamera_pengawas", "lampu_jalan",
      "lampu_lalu_lintas", "rambu_lalu_lintas",
    ],
  },
  {
    title: "Jaringan Jalan",
    ids: ["jalan_kampung", "jalan_kota_poligon", "jalan_lingkungan", "jalan_inspeksi", "jalur_pemandu", "jembatan", "rumija", "trotoar"],
  },
  {
    title: "Bangunan",
    ids: ["kawasan_kumuh", "pembangunan_gedung"],
  },
  {
    title: "Data Kecelakaan",
    ids: [
      "laka_2023",
      "laka_2024",
      "laka_2025",
    ],
  },
  {
    title: "Halte",
    ids: ["titik_halte", "jalur_halte_trans"],
  },
  {
    title: "Infrastruktur Pendukung",
    ids: ["hidran", "papan_tanah_negara", "rantai_pasok", 
          "reklame", "titik_bench_mark"],
  },
  {
    title: "Jaringan Drainase",
    ids: ["inlet", "manhole_drainase", "saluran_air_hujan", "sumur_resapan", "zona_drainase"],
  },
  {
    title: "Jaringan Fiber Optik",
    ids: [
      "kabel_fiber_optik",
      "manhole_fiber_optik",
      "tiang_fiber_optik",
    ],
  },
  {
    title: "Jaringan IPAL",
    ids: [
      "manhole_saluran_air_limbah", "pipa_glontor",
      "pipa_induk", "pipa_lateral",
    ],
  },
  {
    title: "Jaringan Listrik",
    ids: [
      "jaringan_kabel_listrik_tegangan_menengah",
      "jaringan_kabel_listrik_tegangan_rendah",
      "rumah_kabel",
      "trafo_listrik",
      "tiang_listrik",
    ],
  },
  {
    title: "Jaringan PDAM",
    ids: ["jaringan_pdam"],
  },
  {
    title: "Lingkungan",
    ids: [
      "udara_2019",
      "udara_2020",
      "udara_2021",
      "udara_2022",
      "udara_2023",
      "udara_2024",
      "so2",
      "no2",
      "geologi",
      "das",
      "jaringan_persampahan",
      "bank_sampah",
      "mataair",
      "sungai_embung",
    ],
  },
  {
    title: "Sungai",
    ids: ["titik_talud_sungai", "talud_code"],
  },
  {
    title: "RDTR",
    ids: [
      "rdtr_badan_air",
      "rdtr_badan_jalan",
      "rdtr_cagar_budaya",
      "rdtr_campuran_intensitas_menengah_sedang",
      "rdtr_campuran_intensitas_tinggi",
      "rdtr_jalur_hijau",
      "rdtr_pemakaman",
      "rdtr_perdagangan_jasa_skala_kota",
      "rdtr_perdagangan_jasa_skala_wp",
      "rdtr_perkantoran",
      "rdtr_perlindungan_setempat",
      "rdtr_pertahanan_keamanan",
      "rdtr_perumahan_kepadatan_sedang",
      "rdtr_perumahan_kepadatan_tinggi",
      "rdtr_ruang_terbuka_non_hijau",
      "rdtr_spu_skala_kecamatan",
      "rdtr_spu_skala_kelurahan",
      "rdtr_spu_skala_kota",
      "rdtr_taman_kecamatan",
      "rdtr_taman_kelurahan",
      "rdtr_taman_kota",
      "rdtr_taman_rw",
      "rdtr_transportasi",
    ],
  },

];


const initialEnabled: Record<string, boolean> = {};

const basemapOptions: { id: BasemapType; label: string }[] = [
  { id: "osm", label: "OSM" },
  { id: "ortho", label: "Ortophoto" },
  { id: "satellite", label: "Satelit" },
];

const ORTHO_MIN_ZOOM = 18;

const layerColors: Record<string, string> = {
  // BANGUNAN
  kawasan_kumuh: "#FF4D6D",
  pembangunan_gedung: "#A855F7",

  // ATRIBUT JALAN
  cermin_jalan: "#F97316",
  high_mes_tower: "#E879F9",
  kamera_pengawas: "#94A3B8",
  lampu_jalan: "#FACC15",
  lampu_lalu_lintas: "#EF4444",
  rambu_lalu_lintas: "#22C55E",

  // KECELAKAAN
  laka_2023: "#FF9E9E",
  laka_2024: "#F05A5A",
  laka_2025: "#B71C1C",
  
  // HALTE
  titik_halte: "#06B6D4",
  jalur_halte_trans: "#D946EF",

  // lingkungan
  geologi: "#00C2A8",
  das: "#38BDF8",
  jaringan_persampahan: "#1E293B",
  bank_sampah: "#FCBA03",
  mataair: "#00C2FF",
  sungai_embung: "#005F73",
  
  // INFRASTRUKTUR PENDUKUNG
  hidran: "#DC2626",
  papan_tanah_negara: "#84CC16",
  rantai_pasok: "#FB923C",
  reklame: "#C084FC",
  titik_bench_mark: "#64748B",

  // JARINGAN DRAINASE
  inlet: "#00E5FF",
  manhole_drainase: "#FF8C42",
  saluran_air_hujan: "#168BFF",
  sumur_resapan: "#2DD4BF",
  zona_drainase: "#6366F1",

  // JARINGAN FIBER OPTIK
  kabel_fiber_optik: "#FF00A8",
  manhole_fiber_optik: "#A3E635",
  tiang_fiber_optik: "#F472B6",

  // JARINGAN IPAL
  manhole_saluran_air_limbah: "#8B5CF6",
  pipa_glontor: "#14B8A6",
  pipa_induk: "#F59E0B",
  pipa_lateral: "#EC4899",

  // JARINGAN JALAN
  jalan_kampung: "#B45309",
  jalan_kota: "#FF8A00",
  jalan_kota_poligon: "#FF8A00",
  jalan_lingkungan: "#D4D4D8",
  jalan_inspeksi: "#FFD43B",
  jalur_pemandu: "#BEF264",
  jembatan: "#E11D48",
  rumija: "#A78BFA",
  trotoar: "#FCA5A5",

  // JARINGAN LISTRIK
  jaringan_kabel_listrik_tegangan_menengah: "#FDE047",
  jaringan_kabel_listrik_tegangan_rendah: "#FB7185",
  rumah_kabel: "#7C3AED",
  trafo_listrik: "#65A30D",
  tiang_listrik: "#0EA5E9",

  // JARINGAN PDAM
  jaringan_pdam: "#2563EB",

  // KUALITAS UDARA
  udara_2019: "#B2F7EF",
  udara_2020: "#80E8DC",
  udara_2021: "#4DD9CC",
  udara_2022: "#26C6B8",
  udara_2023: "#00AFA0",
  udara_2024: "#008F83",

  
  
  // SUNGAI
  titik_talud_sungai: "#00C2A8",
  talud_code: "#38BDF8",

  // RDTR - warna mengikuti RGB pada tabel simbolisasi RDTR KPN
  rdtr_badan_air: "#97DBF2",
  rdtr_badan_jalan: "#EB1E1E",
  rdtr_cagar_budaya: "#FF37CD",
  rdtr_campuran_intensitas_menengah_sedang: "#F0731E",
  rdtr_campuran_intensitas_tinggi: "#F05500",
  rdtr_jalur_hijau: "#0FF500",
  rdtr_pemakaman: "#5AFF00",
  rdtr_perdagangan_jasa_skala_kota: "#FF6464",
  rdtr_perdagangan_jasa_skala_wp: "#FF8282",
  rdtr_perkantoran: "#9B9B9B",
  rdtr_perlindungan_setempat: "#00FFD7",
  rdtr_pertahanan_keamanan: "#9B00FF",
  rdtr_perumahan_kepadatan_sedang: "#FFF005",
  rdtr_perumahan_kepadatan_tinggi: "#FFDC00",
  rdtr_ruang_terbuka_non_hijau: "#005F5F",
  rdtr_spu_skala_kecamatan: "#9B329B",
  rdtr_spu_skala_kelurahan: "#B94BB9",
  rdtr_spu_skala_kota: "#7D197D",
  rdtr_taman_kecamatan: "#468700",
  rdtr_taman_kelurahan: "#4BA500",
  rdtr_taman_kota: "#416900",
  rdtr_taman_rw: "#50C300",
  rdtr_transportasi: "#D73700",

  // BATAS ADMINISTRASI
  batas_administrasi_kampung: "#FF65C3",
  batas_administrasi_kelurahan: "#FFB000",
  batas_administrasi_kemantren: "#00D4FF",
  batas_administrasi_kota: "#E6FF00",
  batas_administrasi_rw: "#B6FF00",
};

// Warna fallback konsisten untuk layer tambahan yang belum terdaftar di atas.
// Warna dibuat dari ID layer agar tidak semuanya memakai satu warna default.
const getLayerColor = (id: string) => {
  const predefinedColor = layerColors[id];
  if (predefinedColor) return predefinedColor;

  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }

  const hue = hash % 360;
  const saturation = 0.82;
  const lightness = 0.58;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const section = hue / 60;
  const secondary = chroma * (1 - Math.abs((section % 2) - 1));
  let red = 0;
  let green = 0;
  let blue = 0;

  if (section < 1) [red, green, blue] = [chroma, secondary, 0];
  else if (section < 2) [red, green, blue] = [secondary, chroma, 0];
  else if (section < 3) [red, green, blue] = [0, chroma, secondary];
  else if (section < 4) [red, green, blue] = [0, secondary, chroma];
  else if (section < 5) [red, green, blue] = [secondary, 0, chroma];
  else [red, green, blue] = [chroma, 0, secondary];

  const offset = lightness - chroma / 2;
  const toHex = (value: number) =>
    Math.round((value + offset) * 255).toString(16).padStart(2, "0");

  return `#${toHex(red)}${toHex(green)}${toHex(blue)}`;
};

const groups: LayerGroup[] = layerGroups.map((group) => ({
  title: group.title,
  items: group.ids.flatMap((id): LayerItem[] => {
    const asset = r2LayerAssets.find((item) => item.id === id);

    if (!asset) return [];

    return [
      {
        id: asset.id,
        label: asset.label,
        format: asset.format,
        // Semua titik layer di sidebar menggunakan satu warna hijau.
        color: "#4F9D69",
      },
    ];
  }),
}));

type LegendGeometry = "point" | "line" | "polygon";

// Satu sumber pengaturan simbol untuk tampilan peta dan legenda.
// Ubah nilai di sini jika ingin mengganti warna, ukuran, atau ketebalan simbol.
const getLayerSymbolStyle = (id: string, geometry: LegendGeometry) => {
  const color = getLayerColor(id);
  return {
    color,
    pointRadius: 6,
    pointWeight: 2,
    pointFillOpacity: 0.22,
    lineWeight: 2,
    polygonWeight: 2,
    polygonFillOpacity: 0.18,
    geometry,
  };
};

const hexToRgba = (hex: string, opacity: number) => {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3
    ? normalized.split("").map((char) => char + char).join("")
    : normalized;
  const value = Number.parseInt(full, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
};

const getGeometryType = (geojson: FeatureCollection): LegendGeometry => {
  const geometry = geojson.features.find(
    (feature) => feature.geometry !== null
  )?.geometry?.type;

  if (geometry === "Point" || geometry === "MultiPoint") return "point";
  if (geometry === "LineString" || geometry === "MultiLineString") return "line";

  return "polygon";
};

// Mengambil koordinat garis untuk pencocokan spasial dengan poligon.
const getLineCoordinates = (feature: Feature): [number, number][] => {
  const coordinates = feature.geometry && "coordinates" in feature.geometry
    ? feature.geometry.coordinates
    : undefined;
  const output: [number, number][] = [];
  const walk = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    if (
      value.length >= 2 &&
      typeof value[0] === "number" &&
      typeof value[1] === "number"
    ) {
      output.push([value[0], value[1]]);
      return;
    }
    value.forEach((item: unknown) => walk(item));
  };
  walk(coordinates);
  return output;
};

const pointInRing = (point: [number, number], ring: Position[]): boolean => {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const crosses = (yi > y) !== (yj > y) &&
      x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
};

const polygonContainsPoint = (polygon: Feature, point: [number, number]): boolean => {
  const geometry = polygon.geometry;
  if (!geometry) return false;
  const polygons: Position[][][] = geometry.type === "Polygon"
    ? [geometry.coordinates]
    : geometry.type === "MultiPolygon"
      ? geometry.coordinates
      : [];
  return polygons.some((rings) =>
    Array.isArray(rings?.[0]) && pointInRing(point, rings[0]) &&
    !rings.slice(1).some((hole) => pointInRing(point, hole))
  );
};

// Cari pasangan garis-poligon berdasarkan posisi, bukan kesamaan nama kolom.
const findPolygonForLine = (
  lineFeature: Feature,
  polygons: FeatureCollection
): Feature | null => {
  const coordinates = getLineCoordinates(lineFeature);
  if (!coordinates.length) return null;
  const sampleCount = Math.min(25, coordinates.length);
  const samples = Array.from({ length: sampleCount }, (_, index) => {
    const coordinateIndex = sampleCount === 1
      ? 0
      : Math.round((index * (coordinates.length - 1)) / (sampleCount - 1));
    return coordinates[coordinateIndex];
  });

  let best: Feature | null = null;
  let bestScore = 0;
  for (const polygon of polygons.features) {
    if (!polygon.geometry || !["Polygon", "MultiPolygon"].includes(polygon.geometry.type)) continue;
    const score = samples.filter((point) => polygonContainsPoint(polygon, point)).length / samples.length;
    if (score > bestScore) {
      best = polygon;
      bestScore = score;
    }
  }
  return bestScore >= 0.2 ? best : null;
};

const findLineForPolygon = (
  polygon: Feature,
  lines: FeatureCollection
): Feature | null => {
  let best: Feature | null = null;
  let bestScore = 0;
  for (const line of lines.features) {
    if (!line.geometry || !["LineString", "MultiLineString"].includes(line.geometry.type)) continue;
    const coordinates = getLineCoordinates(line);
    if (!coordinates.length) continue;
    const sampleCount = Math.min(25, coordinates.length);
    const samples = Array.from({ length: sampleCount }, (_, index) => {
      const coordinateIndex = sampleCount === 1
        ? 0
        : Math.round((index * (coordinates.length - 1)) / (sampleCount - 1));
      return coordinates[coordinateIndex];
    });
    const score = samples.filter((point) => polygonContainsPoint(polygon, point)).length / samples.length;
    if (score > bestScore) {
      best = line;
      bestScore = score;
    }
  }
  return bestScore >= 0.2 ? best : null;
};

const escapePopupHTML = (value: unknown) =>
  String(value ?? "-").replace(/[&<>\"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '\"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });

const formatAttributeValue = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const createPopupContent = (
  properties: Record<string, unknown> | null | undefined,
  layerLabel: string
) => {
  const entries = Object.entries(properties || {});
  const rows = entries.length
    ? entries.map(([key, value]) => `
        <div style="
          display:grid;
          grid-template-columns:minmax(105px, 0.85fr) minmax(0, 1.15fr);
          gap:12px;
          align-items:start;
          padding:10px 14px;
          border-bottom:1px solid #E8EFEA;
        ">
          <span style="
            color:#718078;
            font-size:11px;
            line-height:1.5;
            font-weight:600;
            text-transform:capitalize;
            overflow-wrap:anywhere;
          ">${escapePopupHTML(key.replace(/_/g, " "))}</span>
          <strong style="
            color:#203B2F;
            font-size:12px;
            line-height:1.55;
            font-weight:600;
            text-align:right;
            overflow-wrap:anywhere;
            word-break:break-word;
          ">${escapePopupHTML(formatAttributeValue(value))}</strong>
        </div>
      `).join("")
    : `<div style="padding:18px;color:#718078;font-size:12px;text-align:center;">
         Tidak ada atribut pada objek ini.
       </div>`;

  return `
    <div style="
      width:100%;
      min-width:230px;
      overflow:hidden;
      border-radius:12px;
      background:#FFFFFF;
      font-family:Arial,sans-serif;
      color:#203B2F;
    ">
      <div style="
        padding:15px 16px 13px;
        background:linear-gradient(135deg,#176B4D 0%,#23865F 100%);
        color:#FFFFFF;
      ">
        <div style="
          margin-bottom:6px;
          color:#D8F3E5;
          font-size:9px;
          line-height:1.3;
          font-weight:700;
          letter-spacing:1.1px;
        ">INFORMASI OBJEK</div>
        <div style="
          font-size:15px;
          line-height:1.35;
          font-weight:700;
          overflow-wrap:anywhere;
        ">${escapePopupHTML(layerLabel)}</div>
        <div style="
          margin-top:5px;
          color:#E0F3E8;
          font-size:10px;
          line-height:1.4;
        ">${entries.length} atribut</div>
      </div>
      <style>
        .sigelora-popup-scroll {
          scrollbar-width: thin;
          scrollbar-color: #AAB8AF transparent;
          overflow-x: hidden !important;
        }
        .sigelora-popup-scroll::-webkit-scrollbar {
          width: 4px;
          height: 0;
        }
        .sigelora-popup-scroll::-webkit-scrollbar-thumb {
          background: #AAB8AF;
          border-radius: 999px;
        }
        .sigelora-popup-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .sigelora-feature-popup .leaflet-popup-content {
          overflow-x: hidden !important;
          scrollbar-width: none;
        }
        .sigelora-feature-popup .leaflet-popup-content::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      </style>
      <div class="sigelora-popup-scroll" style="
        max-height:250px;
        overflow-y:auto;
        overflow-x:hidden;
        background:#FFFFFF;
      ">
        ${rows}
      </div>
      <div style="
        padding:8px 14px;
        background:#F6FAF7;
        color:#829188;
        font-size:9px;
        line-height:1.4;
        text-align:right;
      ">SIGELORA · Data Informasi Spasial</div>
    </div>
  `;
};

export default function MapClient() {
  const mapRef = useRef<Leaflet.Map | null>(null);
  const baseLayersRef = useRef<Record<string, Leaflet.Layer>>({});
  const dataLayersRef = useRef<Record<string, Leaflet.Layer>>({});
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const loadingLayersRef = useRef<Record<string, boolean>>({});
  const autoOpenedLayerRef = useRef<Record<string, boolean>>({});
  const searchDataCacheRef = useRef<Record<string, FeatureCollection>>({});
  // Cache khusus data garis Jalan Kota sebagai sumber atribut.
  const jalanKotaGarisRef = useRef<FeatureCollection | null>(null);
  const jalanKotaGarisLayerRef = useRef<Leaflet.GeoJSON | null>(null);
  const searchHighlightRef = useRef<Leaflet.Layer | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  // Semua kategori layer tertutup saat halaman peta pertama kali dibuka.
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [enabled, setEnabled] =
    useState<Record<string, boolean>>(initialEnabled);
  const [legendGeometry, setLegendGeometry] = useState<Record<string, LegendGeometry>>({});
  const [featureCounts, setFeatureCounts] = useState<Record<string, number>>({});
  const [basemap, setBasemap] = useState<BasemapType>("osm");
  const [layerSearch, setLayerSearch] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [searchResults, setSearchResults] = useState<LocalSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [loadingLayers, setLoadingLayers] = useState<Record<string, boolean>>({});
  const [basemapMessage, setBasemapMessage] = useState("");
  const [uploadedLayers, setUploadedLayers] = useState<UploadedLayer[]>([]);
  const [requestedLayerIds, setRequestedLayerIds] = useState<string[]>([]);

  // Baca pilihan layer dari URL (prioritas) atau pilihan terakhir di Katalog Data Spasial.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("layers") || params.get("layer");
    let ids = fromUrl
      ? fromUrl.split(",").map((id) => id.trim()).filter(Boolean)
      : [];

    if (ids.length === 0) {
      try {
        const saved = window.localStorage.getItem("sigelora-selected-layers");
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        if (Array.isArray(parsed)) {
          ids = parsed.filter((item): item is string => typeof item === "string");
        }
      } catch (error) {
        console.error("Gagal membaca pilihan layer dari katalog:", error);
      }
    }

    setRequestedLayerIds(Array.from(new Set(ids)));
  }, []);

  useEffect(() => {
    let alive = true;

    const loadUploadedLayers = async () => {
      try {
        const response = await fetch("/api/layers", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (alive && result.success && Array.isArray(result.layers)) {
          setUploadedLayers(result.layers as UploadedLayer[]);
        }
      } catch (error) {
        console.error("Gagal memperbarui daftar layer unggahan:", error);
      }
    };

    loadUploadedLayers();
    const interval = window.setInterval(loadUploadedLayers, 15000);

    return () => {
      alive = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    let map: Leaflet.Map | null = null;

    const initializeMap = async () => {
      try {
        const [L, maplibreAdapter, maplibre] = await Promise.all([
          import("leaflet"),
          import("@maplibre/maplibre-gl-leaflet"),
          import("maplibre-gl"),
        ]);

        if (!alive) return;

        leafletRef.current = L;

        maplibre.setWorkerUrl(
          new URL(
            "maplibre-gl/dist/maplibre-gl-worker.mjs",
            import.meta.url
          ).toString()
        );

        const el = document.getElementById("sigelora-map");
        if (!el || mapRef.current) return;

        map = L.map(el, {
          zoomControl: false,
          minZoom: 1,
          maxZoom: 22,
          maxBounds: [
            [180, -Infinity],
            [-180, Infinity],
          ],
          maxBoundsViscosity: 1,
        }).setView([-7.7972, 110.3688], 13);

        mapRef.current = map;

        const osm = maplibreAdapter.maplibreGL({
          style: "https://tiles.openfreemap.org/styles/liberty",
          maxZoom: 19,
        });

        const satellite = L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 19,
            attribution: "Tiles © Esri",
          }
        );

        const ortho = L.tileLayer(
          "https://web-pupr.s3.ap-southeast-2.amazonaws.com/ortho2/{z}/{x}/{y}.png",
          {
            minZoom: ORTHO_MIN_ZOOM,
            maxZoom: 22,
            attribution: "Ortophoto Kota Yogyakarta",
          }
        );

        baseLayersRef.current = {
          osm,
          satellite,
          ...(ortho ? { ortho } : {}),
        };

        osm.addTo(map);

        if (alive) {
          setMapReady(true);
        }
      } catch (error) {
        console.error("Gagal menginisialisasi peta:", error);
      }
    };

    initializeMap();

    return () => {
      alive = false;
      map?.remove();
      mapRef.current = null;
      baseLayersRef.current = {};
      dataLayersRef.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const baseLayers = baseLayersRef.current;

    if (!map || !mapReady) return;

    Object.values(baseLayers).forEach((layer) => {
      if (map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    });

    const selectedLayer = baseLayers[basemap];

    if (selectedLayer) {
      selectedLayer.addTo(map);

      if (basemap === "ortho") {
        map.setZoom(ORTHO_MIN_ZOOM, { animate: true });
      }
    }

    if (basemap === "ortho" && !selectedLayer) {
      setBasemapMessage(
        "Ortofoto belum disambungkan ke Cloudflare R2."
      );
    } else {
      setBasemapMessage("");
    }
  }, [basemap, mapReady]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [sidebarOpen]);

  // Memuat GeoJSON garis secara internal. Data ini tidak pernah ditambahkan ke Leaflet map.
  const loadJalanKotaGaris = async (): Promise<FeatureCollection> => {
    if (jalanKotaGarisRef.current) return jalanKotaGarisRef.current;

    const garisAsset = r2LayerAssets.find(
      (item) => item.id === "jalan_kota_garis" && item.format === "geojson"
    );
    if (!garisAsset) {
      throw new Error("Asset jalan_kota_garis tidak ditemukan di r2LayerAssets.");
    }

    // trim() menghindari spasi tidak sengaja di akhir objectKey.
    const garisUrl = getPublicR2ObjectUrl(garisAsset.objectKey.trim());
    if (!garisUrl) throw new Error("URL data Jalan Kota Garis tidak tersedia.");

    const response = await fetch(garisUrl);
    if (!response.ok) {
      throw new Error(`Gagal memuat Jalan Kota Garis: HTTP ${response.status}`);
    }

    const data = (await response.json()) as FeatureCollection;
    jalanKotaGarisRef.current = data;
    console.info(`Sumber atribut Jalan Kota Garis dimuat: ${data.features.length} fitur.`);
    return data;
  };

  // Atribut popup poligon diambil dari fitur garis yang berada di dalam poligon tersebut.
  const getJalanKotaAttributes = (
    polygonFeature: Feature
  ): Record<string, unknown> | null | undefined => {
    const garisData = jalanKotaGarisRef.current;
    if (!garisData) return polygonFeature.properties as Record<string, unknown> | null;
    const matchingLine = findLineForPolygon(polygonFeature, garisData);
    return matchingLine?.properties as Record<string, unknown> | null | undefined
      ?? polygonFeature.properties as Record<string, unknown> | null | undefined;
  };

  const toggleLayer = async (id: string) => {
    const map = mapRef.current;
    const L = leafletRef.current;

    console.log("TES TOGGLE:", id);
    console.log("TES MAP:", !!map);
    console.log("TES LEAFLET:", !!L);

    if (!map || !L) {
      console.error("Peta atau Leaflet belum siap.");
      return;
    }

    // Jalan Kota Garis hanya sumber atribut internal, bukan layer yang bisa ditampilkan.
    if (id === "jalan_kota_garis") return;

    const existingLayer = dataLayersRef.current[id];

    if (existingLayer) {
      if (map.hasLayer(existingLayer)) {
        map.removeLayer(existingLayer);
        if (id === "jalan_kota_poligon" && jalanKotaGarisLayerRef.current && map.hasLayer(jalanKotaGarisLayerRef.current)) {
          map.removeLayer(jalanKotaGarisLayerRef.current);
        }
        setEnabled((prev) => ({ ...prev, [id]: false }));
      } else {
        existingLayer.addTo(map);
        if (id === "jalan_kota_poligon" && jalanKotaGarisLayerRef.current) {
          jalanKotaGarisLayerRef.current.addTo(map);
        }
        setEnabled((prev) => ({ ...prev, [id]: true }));
      }
      return;
    }

    if (loadingLayersRef.current[id]) return;

    const asset =
    r2LayerAssets.find((item) => item.id === id) ??
    uploadedLayers.find((item) => item.id === id);

    if (!asset) {
      console.error("Asset layer tidak ditemukan untuk ID:", id);
      return;
    }

    const url = getPublicR2ObjectUrl(asset.objectKey.trim());

    if (!url) {
      console.error("NEXT_PUBLIC_R2_BASE_URL belum diatur.");
      alert("URL Cloudflare Worker belum diatur.");
      return;
    }

    loadingLayersRef.current[id] = true;
    setLoadingLayers((prev) => ({ ...prev, [id]: true }));

    try {
      console.log(`Memuat layer ${asset.format}:`, url);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${asset.objectKey}`);
      }

      // GeoTIFF dibaca sebagai raster dan ditambahkan langsung ke Leaflet.
      // Tidak menggunakan XYZ/tile server.
      if (asset.format === "tif") {
        // Import library hanya di browser, bukan saat SSR.
        const [georasterModule, geoRasterLayerModule] = await Promise.all([
          import("georaster"),
          import("georaster-layer-for-leaflet"),
        ]);
      
        const parseGeoraster = georasterModule.default;
        const GeoRasterLayer = geoRasterLayerModule.default;
      
        const arrayBuffer = await response.arrayBuffer();
        const georaster = await parseGeoraster(arrayBuffer);
      
        if (!mapRef.current || mapRef.current !== map) return;
      
        const rasterLayer = new GeoRasterLayer({
          georaster,
          opacity: 0.85,
          resolution: 256,
        });
      
        dataLayersRef.current[id] = rasterLayer;
        rasterLayer.addTo(map);
      
        setEnabled((prev) => ({ ...prev, [id]: true }));
        console.log(`Raster berhasil dimuat: ${asset.label}`);
        return;
      }

      const geojson = (await response.json()) as FeatureCollection;

      // Muat data garis sebagai sumber atribut saat layer poligon diaktifkan.
      if (id === "jalan_kota_poligon") {
        await loadJalanKotaGaris();
      }

      if (!mapRef.current || mapRef.current !== map) return;
      setFeatureCounts((prev) => ({ ...prev, [id]: geojson.features.length }));

      const geometryType = getGeometryType(geojson);
      const symbolStyle = getLayerSymbolStyle(id, geometryType);
      setLegendGeometry((prev) => ({ ...prev, [id]: geometryType }));

      const layer = L.geoJSON(geojson, {
        style: () => ({
          color: symbolStyle.color,
          weight: geometryType === "line"
            ? symbolStyle.lineWeight
            : symbolStyle.polygonWeight,
          opacity: 0.95,
          fillColor: symbolStyle.color,
          fillOpacity: symbolStyle.polygonFillOpacity,
        }),
        pointToLayer: (_feature, latlng) =>
          L.circleMarker(latlng, {
            radius: symbolStyle.pointRadius,
            color: symbolStyle.color,
            weight: symbolStyle.pointWeight,
            fillColor: symbolStyle.color,
            fillOpacity: symbolStyle.pointFillOpacity,
          }),
        onEachFeature: (feature, featureLayer) => {
          featureLayer.bindPopup(
            createPopupContent(
              id === "jalan_kota_poligon"
                ? getJalanKotaAttributes(feature as Feature)
                : feature.properties,
              asset.label
            ),
            {
              maxWidth: 360,
              minWidth: 220,
              maxHeight: 320,
              autoPan: true,
              keepInView: true,
              autoPanPadding: [20, 20],
              className: "sigelora-feature-popup",
            }
          );
        },
      });

      dataLayersRef.current[id] = layer;
      layer.addTo(map);

      // Garis Jalan Kota tetap menjadi layer Leaflet yang aktif, tetapi simbolnya transparan.
      // Karena ditambahkan setelah poligon, garis tersembunyi dapat menerima klik/popup.
      if (id === "jalan_kota_poligon") {
        const garisData = await loadJalanKotaGaris();
        const hiddenLineLayer = L.geoJSON(garisData, {
          style: () => ({
            color: "#000000",
            weight: 14,
            opacity: 0,
            fillOpacity: 0,
          }),
          interactive: true,
          onEachFeature: (lineFeature, lineLayer) => {
            lineLayer.bindPopup(
              createPopupContent(
                lineFeature.properties as Record<string, unknown> | null,
                "Jalan Kota"
              ),
              {
                maxWidth: 360,
                minWidth: 220,
                maxHeight: 320,
                autoPan: true,
                keepInView: true,
                autoPanPadding: [20, 20],
                className: "sigelora-feature-popup",
              }
            );
          },
        });
        jalanKotaGarisLayerRef.current = hiddenLineLayer;
        dataLayersRef.current["__jalan_kota_garis_hidden"] = hiddenLineLayer;
        hiddenLineLayer.addTo(map);
      }

      setEnabled((prev) => ({ ...prev, [id]: true }));
      console.log(`Layer berhasil dimuat: ${asset.label}`);
    } catch (error) {
      console.error(`Gagal memuat ${asset.label}:`, error);
      alert(
        `Data ${asset.label} gagal dimuat. Periksa nama file di R2 dan URL Worker.`
      );
    } finally {
      loadingLayersRef.current[id] = false;
      setLoadingLayers((prev) => ({ ...prev, [id]: false }));
    }
  };

  useEffect(() => {
    if (!mapReady || requestedLayerIds.length === 0 || uploadedLayers.length === 0) return;

    requestedLayerIds.forEach((id) => {
      if (autoOpenedLayerRef.current[id]) return;
      if (!uploadedLayers.some((item) => item.id === id)) return;

      autoOpenedLayerRef.current[id] = true;
      void toggleLayer(id);
    });
  }, [mapReady, requestedLayerIds, uploadedLayers]);

  const toggleGroup = (title: string) => {
    setOpenGroups((prev) =>
      prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title]
    );
  };

  // Mengeluarkan layer katalog langsung dari peta sekaligus memperbarui pilihan tersimpan.
  const removeCatalogLayer = async (id: string) => {
    if (loadingLayers[id]) return;

    if (enabled[id]) {
      await toggleLayer(id);
    }

    const nextIds = requestedLayerIds.filter((item) => item !== id);
    setRequestedLayerIds(nextIds);

    try {
      window.localStorage.setItem(
        "sigelora-selected-layers",
        JSON.stringify(nextIds)
      );

      // Sinkronkan URL agar layer yang dikeluarkan tidak aktif kembali saat halaman dimuat ulang.
      const params = new URLSearchParams(window.location.search);
      params.delete("layer");
      if (nextIds.length > 0) {
        params.set("layers", nextIds.join(","));
      } else {
        params.delete("layers");
      }
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        query ? `${window.location.pathname}?${query}` : window.location.pathname
      );
    } catch (error) {
      console.error("Gagal memperbarui pilihan layer katalog:", error);
    }
  };

  const catalogLayersOnMap = uploadedLayers.filter(
    (item) => requestedLayerIds.includes(item.id) || enabled[item.id]
  );

  // Sidebar menampilkan layer katalog aktif dan layer bawaan SIGELORA.
  const filteredGroups = useMemo(() => {
  const result = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.label.toLowerCase().includes(layerSearch.toLowerCase())
      ),
    }))
    .filter((group) => group.items.length > 0);

  console.log(
    "CEK ASSET RDTR:",
    r2LayerAssets.filter((item) => item.id.startsWith("rdtr_"))
  );

  return result;
}, [layerSearch]);

  const zoom = (delta: number) => {
    const map = mapRef.current;

    if (!map) return;

    if (delta > 0) {
      map.zoomIn();
    } else {
      map.zoomOut();
    }
  };

  const goToUserLocation = () => {
    const map = mapRef.current;
    if (!map) return;

    if (!navigator.geolocation) {
      setSearchMessage("Browser ini tidak mendukung fitur lokasi.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        map.setView([coords.latitude, coords.longitude], 17, { animate: true });
        setSearchMessage("");
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi pada browser."
            : error.code === error.POSITION_UNAVAILABLE
              ? "Lokasi pengguna tidak dapat ditemukan."
              : "Waktu pencarian lokasi habis. Coba lagi.";
        setSearchMessage(message);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  const searchLocation = async () => {
    const query = locationSearch.trim().toLocaleLowerCase("id");
    if (!query) {
      setSearchResults([]);
      setSearchMessage("");
      return;
    }

    setSearching(true);
    setSearchMessage("");

    try {
      const searchableLayers = await Promise.all(
        SEARCH_LAYER_CONFIG.map(async (config) => {
          const asset = r2LayerAssets.find(
            (item) => item.id === config.id && item.format === "geojson"
          );
          if (!asset) return { config, asset: null, data: null };

          let data = searchDataCacheRef.current[config.id];
          if (!data) {
            const url = getPublicR2ObjectUrl(asset.objectKey.trim());
            if (!url) throw new Error("URL data GeoJSON belum tersedia.");
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Gagal memuat ${asset.label}.`);
            data = (await response.json()) as FeatureCollection;
            searchDataCacheRef.current[config.id] = data;
          }
          return { config, asset, data };
        })
      );

      const results: LocalSearchResult[] = [];
      const normalize = (value: unknown) =>
        String(value ?? "").trim().toLocaleLowerCase("id");

      for (const item of searchableLayers) {
        if (!item.asset || !item.data) continue;

        // Jalan Kota dicari dari SEMUA atribut GeoJSON garis, tidak bergantung nama kolom.
        if (item.config.id === "jalan_kota_garis") {
          const polygonAsset = r2LayerAssets.find(
            (asset) => asset.id === "jalan_kota_poligon" && asset.format === "geojson"
          );
          if (!polygonAsset) throw new Error("Asset jalan_kota_poligon tidak ditemukan.");

          let polygonData = searchDataCacheRef.current["jalan_kota_poligon"];
          if (!polygonData) {
            const polygonUrl = getPublicR2ObjectUrl(polygonAsset.objectKey.trim());
            if (!polygonUrl) throw new Error("URL data Jalan Kota Poligon belum tersedia.");
            const polygonResponse = await fetch(polygonUrl);
            if (!polygonResponse.ok) throw new Error("Gagal memuat Jalan Kota Poligon.");
            polygonData = (await polygonResponse.json()) as FeatureCollection;
            searchDataCacheRef.current["jalan_kota_poligon"] = polygonData;
          }

          for (const lineFeature of item.data.features) {
            const properties = (lineFeature.properties || {}) as Record<string, unknown>;
            const entries = Object.entries(properties).filter(([, value]) => {
              const normalized = normalize(value);
              return normalized !== "" && normalized !== "-" && normalized !== "null" && normalized !== "undefined";
            });
            const matchedEntries = entries.filter(([, value]) => normalize(value).includes(query));
            if (!matchedEntries.length) continue;

            const preferredTitle = entries.find(([key]) => {
              const normalizedKey = key.toLocaleLowerCase("id").replace(/[^a-z0-9]/g, "");
              return normalizedKey.includes("nama") || normalizedKey.includes("label") || normalizedKey.includes("ruas") || normalizedKey.includes("jalan");
            });
            const titleEntry = preferredTitle || matchedEntries[0] || entries[0];
            const title = titleEntry ? String(titleEntry[1]) : "Jalan Kota";
            const subtitle = entries
              .filter(([key]) => key !== titleEntry?.[0])
              .slice(0, 3)
              .map(([key, value]) => `${key.replace(/_/g, " ")}: ${String(value)}`)
              .join(" • ");

            // Hasil search memakai atribut garis, tetapi fitur yang disorot adalah poligonnya.
            const matchingPolygon = findPolygonForLine(lineFeature as Feature, polygonData);
            if (!matchingPolygon) {
              console.warn("Poligon pasangan tidak ditemukan secara spasial untuk hasil jalan:", title);
              continue;
            }

            results.push({
              layerId: "jalan_kota_poligon",
              layerLabel: "Jalan Kota",
              section: "Jaringan Jalan",
              title,
              subtitle,
              feature: matchingPolygon,
              score: 200,
            });
          }
          continue;
        }

        // Pencarian layer lain tetap memakai konfigurasi atribut sebelumnya.
        for (const feature of item.data.features) {
          const properties = (feature.properties || {}) as Record<string, unknown>;
          const getValue = (field: string) => {
            const key = Object.keys(properties).find(
              (candidate) => candidate.toLocaleLowerCase("id") === field.toLocaleLowerCase("id")
            );
            return key ? properties[key] : undefined;
          };
          const values = item.config.fields
            .map((field: string) => ({ field, value: getValue(field) }))
            .filter(({ value }: { field: string; value: unknown }) => {
              const normalized = normalize(value);
              return normalized !== "" && normalized !== "-" && normalized.includes(query);
            });
          if (!values.length) continue;

          const nameValue = getValue(item.config.nameField);
          const title = normalize(nameValue) && normalize(nameValue) !== "-"
            ? String(nameValue).trim()
            : item.asset.label;
          const subtitle = item.config.regionFields
            .map((field: string) => getValue(field))
            .filter((value: unknown) => {
              const normalized = normalize(value);
              return normalized !== "" && normalized !== "-";
            })
            .map(String)
            .join(" • ");

          const directNameMatch = normalize(nameValue).includes(query);
          const boundaryMatch = item.config.section === "Batas Administrasi";
          const score = directNameMatch
            ? (boundaryMatch ? 300 : 200)
            : boundaryMatch ? 250 : 100;

          results.push({
            layerId: item.config.id,
            layerLabel: item.asset.label,
            section: item.config.section,
            title,
            subtitle,
            feature: feature as Feature,
            score,
          });
        }
      }

      results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "id"));
      const limitedResults = results.slice(0, 50);
      setSearchResults(limitedResults);
      setSearchMessage(
        limitedResults.length
          ? `${limitedResults.length}${results.length > 50 ? "+" : ""} hasil ditemukan`
          : "Tidak ada data yang cocok dengan pencarian."
      );
    } catch (error) {
      console.error("Pencarian data lokal gagal:", error);
      setSearchResults([]);
      setSearchMessage("Pencarian gagal. Periksa koneksi dan data GeoJSON di R2.");
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const query = locationSearch.trim();

    if (!query) {
      setSearchResults([]);
      setSearchMessage("");
      setSearching(false);
      return;
    }

    const timer = window.setTimeout(() => {
      void searchLocation();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [locationSearch]);

  const clearLocationSearch = () => {
    setLocationSearch("");
    setSearchResults([]);
    setSearchMessage("");
    if (searchHighlightRef.current && mapRef.current) {
      mapRef.current.removeLayer(searchHighlightRef.current);
      searchHighlightRef.current = null;
    }
  };

  const selectSearchResult = (result: LocalSearchResult) => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    if (searchHighlightRef.current) {
      map.removeLayer(searchHighlightRef.current);
      searchHighlightRef.current = null;
    }

    const highlight = L.geoJSON(
      { type: "FeatureCollection", features: [result.feature] } as FeatureCollection,
      {
        style: {
          color: "#FF3B30",
          weight: 5,
          opacity: 1,
          fillColor: "#FFD60A",
          fillOpacity: 0.3,
        },
        pointToLayer: (_feature, latlng) =>
          L.circleMarker(latlng, {
            radius: 10,
            color: "#FFFFFF",
            weight: 3,
            fillColor: "#FF3B30",
            fillOpacity: 1,
          }),
      }
    );

    highlight.addTo(map);
    searchHighlightRef.current = highlight;
    const bounds = highlight.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 18, animate: true });
    }

    setSearchResults([]);
    setSearchMessage(
      `${result.layerLabel}${result.subtitle ? ` • ${result.subtitle}` : ""}`
    );
  };

  const refreshMap = () => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(dataLayersRef.current).forEach((layer) => {
      if (map.hasLayer(layer)) map.removeLayer(layer);
    });
    dataLayersRef.current = {};
    jalanKotaGarisLayerRef.current = null;

    if (searchHighlightRef.current) {
      map.removeLayer(searchHighlightRef.current);
      searchHighlightRef.current = null;
    }

    Object.values(baseLayersRef.current).forEach((layer) => {
      if (map.hasLayer(layer)) map.removeLayer(layer);
    });
    baseLayersRef.current.osm?.addTo(map);

    setBasemap("osm");
    setEnabled({});
    setLegendGeometry({});
    setFeatureCounts({});
    setLocationSearch("");
    setSearchResults([]);
    setSearchMessage("");
    map.setView([-7.7972, 110.3688], 13, { animate: true });
    window.setTimeout(() => map.invalidateSize(), 150);
  };

  const toggleFullscreen = () => {
    const workspace = document.getElementById("sigelora-map")?.parentElement;

    if (!document.fullscreenElement) {
      workspace?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const activeLegendItems = [
    ...groups.flatMap((group) =>
      group.items
        .filter((item) => enabled[item.id] && item.format !== "tif")
        .map((item) => ({
          id: item.id,
          label: item.label,
          color: getLayerColor(item.id),
          geometry: legendGeometry[item.id] || "polygon" as LegendGeometry,
          count: featureCounts[item.id] ?? 0,
          symbolStyle: getLayerSymbolStyle(
            item.id,
            legendGeometry[item.id] || "polygon"
          ),
        }))
    ),
    ...uploadedLayers
      .filter((item) => enabled[item.id])
      .map((item) => ({
        id: item.id,
        label: item.label,
        color: getLayerColor(item.id),
        geometry: legendGeometry[item.id] || "polygon" as LegendGeometry,
        count: featureCounts[item.id] ?? 0,
        symbolStyle: getLayerSymbolStyle(
          item.id,
          legendGeometry[item.id] || "polygon"
        ),
      })),
  ];

  return (
    <section className={styles["map-workspace"]}>
      <div id="sigelora-map" className={styles["leaflet-map"]} />

      <div
        className={"map-search-container"}
        style={{
          position: "absolute",
          top: "max(12px, env(safe-area-inset-top))",
          left: "50%",
          right: "auto",
          transform: "translateX(-50%)",
          zIndex: 1200,
          width: "min(600px, calc(100% - 24px))",
          maxWidth: "600px",
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
          gap: 8,
          boxSizing: "border-box",
          minWidth: 0,
        }}
      >
      <form
        className={styles["map-search"]}
        onSubmit={(event) => event.preventDefault()}
        style={{
          position: "relative",
          inset: "auto",
          transform: "none",
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          margin: 0,
          boxSizing: "border-box",
        }}
      >
        <Search size={19} />

        <input
          value={locationSearch}
          onChange={(event) => setLocationSearch(event.target.value)}
          placeholder="Cari nama jalan, kelurahan, atau kemantren..."
          aria-label="Cari nama jalan, kelurahan, atau kemantren"
        />

        <button
          type="button"
          title="Hapus pencarian"
          aria-label="Hapus pencarian"
          onClick={clearLocationSearch}
          disabled={!locationSearch && !searchResults.length && !searchMessage}
        >
          <X size={18} />
        </button>

        <button
          type="button"
          title="Posisi Pengguna"
          aria-label="Posisi Pengguna"
          onClick={goToUserLocation}
        >
          <Crosshair size={19} />
        </button>
      </form>

      {(searching || searchResults.length > 0 || searchMessage) && (
        <div
          className={"map-search-results"}
          style={{
            position: "relative",
            top: "auto",
            right: "auto",
            bottom: "auto",
            left: "auto",
            transform: "none",
            zIndex: 1200,
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            maxHeight: "min(42dvh, 360px, calc(100dvh - 100px))",
            overflowY: "auto",
            overflowX: "hidden",
            overscrollBehavior: "contain",
            background: "#FFFFFF",
            border: "1px solid #DCE7DF",
            borderRadius: 12,
            boxShadow: "0 6px 20px rgba(20, 50, 35, 0.13)",
            padding: 6,
            boxSizing: "border-box",
          }}
        >
          {searching && <div className={"map-search-status"} style={{ padding: "8px 10px", color: "#64756D", fontSize: 12 }}>Mencari data GeoJSON…</div>}
          {!searching && searchMessage && (
            <div className={"map-search-status"} style={{ padding: "8px 10px", color: "#64756D", fontSize: 12 }}>{searchMessage}</div>
          )}
          {!searching && searchResults.map((result, index) => {
            const previous = searchResults[index - 1];
            const showSection = !previous || previous.section !== result.section;
            return (
              <div key={`${result.layerId}-${index}`}>
                {showSection && (
                  <div style={{
                    padding: "7px 10px 4px",
                    color: "#16815D",
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                    borderTop: index === 0 ? 0 : "1px solid #E8EFEA",
                  }}>
                    {result.section}
                  </div>
                )}
                <button
                  type="button"
                  className={"map-search-result"}
                  onClick={() => selectSearchResult(result)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    width: "100%",
                    gap: 2,
                    padding: "7px 10px",
                    border: 0,
                    borderRadius: 8,
                    background: "#FFFFFF",
                    color: "#173B2E",
                    textAlign: "left",
                    cursor: "pointer",
                    minWidth: 0,
                    overflowWrap: "anywhere",
                  }}
                >
                  <strong style={{ fontSize: 13, fontWeight: 650, lineHeight: 1.3 }}>{result.title}</strong>
                  <span style={{ color: "#718078", fontSize: 11, lineHeight: 1.35 }}>
                    {result.layerLabel}
                    {result.subtitle ? ` • ${result.subtitle}` : ""}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
      </div>

      <div className={styles["basemap-switch"]}>
        {basemapOptions.map((option) => (
          <button
            type="button"
            key={option.id}
            className={basemap === option.id ? styles.selected : ""}
            onClick={() => setBasemap(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {basemapMessage && (
        <div className={"basemap-message"}>
          {basemapMessage}
        </div>
      )}

      <div className={styles["map-controls"]}>
        <button
          className={styles["fullscreen-control"]}
          title="Layar penuh"
          type="button"
          onClick={toggleFullscreen}
        >
          <Maximize />
        </button>

        <button
          type="button"
          title="Perbesar"
          onClick={() => zoom(1)}
        >
          <Plus />
        </button>

        <button
          type="button"
          title="Perkecil"
          onClick={() => zoom(-1)}
        >
          <Minus />
        </button>

        <button
          type="button"
          title="Posisi Pengguna"
          onClick={goToUserLocation}
        >
          <LocateFixed />
        </button>

        <button
          type="button"
          title="Reset tampilan peta"
          onClick={refreshMap}
        >
          <RefreshCw />
        </button>
      </div>

      <button
        type="button"
        className={
          sidebarOpen
            ? `${styles["sidebar-collapse"]} ${styles.open}`
            : styles["sidebar-collapse"]
        }
        onClick={() => setSidebarOpen((value) => !value)}
        title={
          sidebarOpen
            ? "Sembunyikan layer"
            : "Tampilkan layer"
        }
      >
        <ChevronLeft size={19} />
      </button>

      <aside
        className={
          sidebarOpen
            ? styles["layer-sidebar"]
            : `${styles["layer-sidebar"]} ${styles.hidden}`
        }
      >
        <div className={styles["sidebar-heading"]}>
          <span>
            <Layers size={22} />
            Layer Data
          </span>
        </div>

        <div className={styles["layer-search"]}>
          <Search size={17} />

          <input
            value={layerSearch}
            onChange={(event) => setLayerSearch(event.target.value)}
            placeholder="Cari layer..."
          />
        </div>

        <div className={styles["layer-groups"]}>
          <section
            className={styles["layer-group"]}
            style={{
              padding: "12px",
              marginBottom: "14px",
              border: "1px solid #dcebe1",
              borderRadius: "16px",
              background: "#f7fbf8",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                marginBottom: catalogLayersOnMap.length > 0 ? "10px" : "0",
              }}
            >
              <strong style={{ color: "#174b38", fontSize: "14px" }}>
                Layer dari Katalog
              </strong>
              <span
                style={{
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: "#e2f4e8",
                  color: "#08784f",
                  fontSize: "11px",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                {catalogLayersOnMap.length} aktif
              </span>
            </div>

            {catalogLayersOnMap.length > 0 ? (
              <div style={{ display: "grid", gap: "8px" }}>
                {catalogLayersOnMap.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <span
                      title={item.label}
                      style={{
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        color: "#40564b",
                        fontSize: "13px",
                      }}
                    >
                      {item.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeCatalogLayer(item.id)}
                      disabled={!mapReady || !!loadingLayers[item.id]}
                      title={`Keluarkan ${item.label} dari peta`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        flexShrink: 0,
                        border: 0,
                        borderRadius: "8px",
                        padding: "6px 8px",
                        background: "#fff0f0",
                        color: "#a33d3d",
                        fontSize: "11px",
                        fontWeight: 600,
                        cursor: loadingLayers[item.id] ? "wait" : "pointer",
                        opacity: loadingLayers[item.id] ? 0.55 : 1,
                      }}
                    >
                      <X size={13} />
                      {loadingLayers[item.id] ? "Memuat" : "Keluarkan"}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, color: "#829188", fontSize: "12px", lineHeight: 1.5 }}>
                Belum ada layer tambahan. Pilih data melalui Katalog Data Spasial.
              </p>
            )}
          </section>

          {filteredGroups.map((group) => {
            const isOpen = openGroups.includes(group.title);

            return (
              <section className={styles["layer-group"]} key={group.title}>
                <button
                  type="button"
                  className={styles["group-title"]}
                  onClick={() => toggleGroup(group.title)}
                >
                  {group.title}

                  <span>
                    {isOpen ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className={styles["layer-items"]}>
                    {group.items.map((item) => (
                      <div className={styles["layer-item"]} key={item.id}>
                        <span
                          className={styles["layer-symbol"]}
                          style={{ background: item.color }}
                        />

                        <span>{item.label}</span>

                        <button
                          type="button"
                          className={
                            loadingLayers[item.id]
                              ? `${styles.toggle} loading`
                              : enabled[item.id]
                                ? `${styles.toggle} ${styles.on}`
                                : styles.toggle
                          }
                          onClick={() => toggleLayer(item.id)}
                          disabled={!mapReady || !!loadingLayers[item.id]}
                          aria-label={`Tampilkan ${item.label}`}
                          aria-pressed={!!enabled[item.id]}
                        >
                          <i />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </aside>

      {activeLegendItems.length > 0 && (
        <div
          className={styles["map-legend"]}
          aria-label="Legenda layer aktif"
          style={{
            boxSizing: "border-box",
            padding: "14px 16px 12px",
            overflow: "visible",
            maxHeight: "min(60vh, 360px)",
            zIndex: 1000,
          }}
        >
          <strong
            style={{
              display: "block",
              flex: "0 0 auto",
              flexShrink: 0,
              margin: "0 0 10px",
              padding: "2px 0 0",
              lineHeight: 1.6,
              minHeight: "18px",
              overflow: "visible",
            }}
          >
            LEGENDA PETA
          </strong>
          {activeLegendItems.map((item) => (
            <div
              className={"legend-item"}
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                minWidth: 0,
                overflow: "visible",
              }}
            >
              <svg
                aria-hidden="true"
                width={24}
                height={20}
                viewBox="0 0 24 20"
                style={{
                  display: "block",
                  flex: "0 0 24px",
                  width: 24,
                  minWidth: 24,
                  height: 20,
                  flexShrink: 0,
                  overflow: "visible",
                  marginRight: 10,
                }}
              >
                {item.geometry === "line" ? (
                  <line
                    x1="1"
                    y1="10"
                    x2="23"
                    y2="10"
                    stroke={item.symbolStyle.color}
                    strokeWidth={Math.max(2, item.symbolStyle.lineWeight)}
                    strokeLinecap="round"
                  />
                ) : item.geometry === "point" ? (
                  <circle
                    cx="12"
                    cy="10"
                    r="6"
                    fill={hexToRgba(
                      item.symbolStyle.color,
                      item.symbolStyle.pointFillOpacity
                    )}
                    stroke={item.symbolStyle.color}
                    strokeWidth={Math.max(1, item.symbolStyle.pointWeight)}
                  />
                ) : (
                  <rect
                    x="5"
                    y="3"
                    width="14"
                    height="14"
                    fill={hexToRgba(
                      item.symbolStyle.color,
                      item.symbolStyle.polygonFillOpacity
                    )}
                    stroke={item.symbolStyle.color}
                    strokeWidth={Math.max(1, item.symbolStyle.polygonWeight)}
                  />
                )}
              </svg>
              <span style={{ minWidth: 0, flex: "1 1 auto", overflowWrap: "anywhere" }}>
                {item.label}
              </span>
              <span
                title={`${item.count.toLocaleString("id-ID")} fitur`}
                style={{
                  flex: "0 0 auto",
                  marginLeft: 8,
                  padding: "2px 7px",
                  borderRadius: 999,
                  background: "#E8F3EC",
                  color: "#286344",
                  fontSize: 10,
                  fontWeight: 700,
                  lineHeight: 1.5,
                  whiteSpace: "nowrap",
                }}
              >
                {item.count.toLocaleString("id-ID")} fitur
              </span>
            </div>
          ))}
        </div>
      )}

      {!mapReady && (
        <div className={styles["map-loading"]}>
          Memuat peta Kota Yogyakarta…
        </div>
      )}
    </section>
  );
}
