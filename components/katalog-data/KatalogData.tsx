
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FeatureCollection } from "geojson";
import { getPublicR2ObjectUrl } from "@/app/lib/data";
import "leaflet/dist/leaflet.css";
import BrandHeader from "@/components/BrandHeader";
import styles from "./katalog-data.module.css";

type Format = "PDF" | "XLSX" | "XLS" | "DOCX" | "DOC" | "CSV";

type DocumentItem = {
  id: string;
  title: string;
  category: string;
  year: number;
  format: Format;
  description: string;
  url?: string | null;
  size?: number;
};

type ApiDocument = {
  id?: string | number;
  title?: string;
  category?: string;
  year?: number | string;
  format?: string;
  description?: string;
  url?: string | null;
  size?: number;
};

type DocumentsApiResponse = {
  success: boolean;
  message?: string;
  documents: ApiDocument[];
};

type SpatialLayer = {
  id: string;
  label: string;
  objectKey: string;
  format: "geojson";
  lastModified: string | null;
  size: number;
};

type LayersApiResponse = {
  success: boolean;
  message?: string;
  layers: SpatialLayer[];
};

const categories = [
  {
    name: "Kesehatan",
    icon: "♥",
    detail: "Profil dan data kesehatan",
    tone: "mint",
  },
  {
    name: "Transportasi",
    icon: "↗",
    detail: "Kecelakaan dan jalan kota",
    tone: "amber",
  },
  {
    name: "Lingkungan",
    icon: "♧",
    detail: "Kualitas air dan udara",
    tone: "green",
  },
  {
    name: "SDA & Kondisi Fisik Wilayah",
    icon: "⌖",
    detail: "DAS, geologi, dan hidrologi",
    tone: "violet",
  },
  {
    name: "Statistik & Kependudukan",
    icon: "▥",
    detail: "Statistik dan data penduduk",
    tone: "blue",
  },
  {
    name: "Perencanaan",
    icon: "▤",
    detail: "RTRW, RDTR, dan dokumen rencana",
    tone: "rose",
  },
  {
    name: "Data Spasial",
    icon: "⌖",
    detail: "Layer GeoJSON untuk ditampilkan pada peta",
    tone: "green",
  },
];

const FORMATS: Format[] = [
  "PDF",
  "XLSX",
  "XLS",
  "DOCX",
  "DOC",
  "CSV",
];

function FileIcon({ format }: { format: Format }) {
  return (
    <span
      className={`${styles["catalog-file-icon"]} ${
        styles[format.toLowerCase()]
      }`}
    >
      {format === "XLSX" || format === "CSV"
        ? "▦"
        : format === "DOCX" || format === "DOC"
          ? "W"
          : "PDF"}
    </span>
  );
}

function normalizeDocument(
  item: ApiDocument,
  index: number
): DocumentItem {
  const rawFormat = String(item.format || "PDF").toUpperCase();

  const format: Format = FORMATS.includes(rawFormat as Format)
    ? (rawFormat as Format)
    : "PDF";

  return {
    id: String(item.id ?? `document-${index}`),
    title: String(item.title || "Dokumen tanpa judul"),
    category: String(item.category || "Perencanaan"),
    year: Number(item.year) || new Date().getFullYear(),
    format,
    description: String(item.description || ""),
    url: item.url || null,
    size: Number(item.size) || 0,
  };
}

export default function KatalogDataPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua kategori");
  const [format, setFormat] = useState("Semua format");
  const [year, setYear] = useState("Semua tahun");
  const [sort, setSort] = useState("Terbaru");

  const [spatialLayers, setSpatialLayers] = useState<SpatialLayer[]>([]);
  const [spatialLoading, setSpatialLoading] = useState(true);
  const [spatialError, setSpatialError] = useState("");
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [previewLayer, setPreviewLayer] = useState<SpatialLayer | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [previewFeatureCount, setPreviewFeatureCount] = useState(0);
  const previewMapElementRef = useRef<HTMLDivElement | null>(null);

  // ==========================================
  // MEMUAT SELURUH DOKUMEN DARI R2
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadDocuments() {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch("/api/documents", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            `Gagal mengambil dokumen. Status: ${response.status}`
          );
        }

        const data: DocumentsApiResponse = await response.json();

        if (
          !data.success ||
          !Array.isArray(data.documents)
        ) {
          throw new Error(
            data.message || "Data dokumen dari server tidak valid."
          );
        }

        const normalizedDocuments = data.documents
          .filter((item) => item && item.title)
          .map((item, index) => normalizeDocument(item, index));

        if (!controller.signal.aborted) {
          setDocuments(normalizedDocuments);
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        console.error("Gagal memuat katalog dokumen:", error);

        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Gagal memuat katalog dokumen."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDocuments();

    return () => controller.abort();
  }, []);

  // ==========================================
  // MEMUAT DATA SPASIAL DARI R2
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadSpatialLayers() {
      try {
        setSpatialLoading(true);
        setSpatialError("");

        const response = await fetch("/api/layers", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Gagal mengambil data spasial. Status: ${response.status}`);
        }

        const data: LayersApiResponse = await response.json();

        if (!data.success || !Array.isArray(data.layers)) {
          throw new Error(data.message || "Daftar data spasial dari server tidak valid.");
        }

        if (!controller.signal.aborted) {
          setSpatialLayers(data.layers);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        if (!controller.signal.aborted) {
          setSpatialError(
            error instanceof Error ? error.message : "Gagal memuat data spasial."
          );
        }
      } finally {
        if (!controller.signal.aborted) setSpatialLoading(false);
      }
    }

    loadSpatialLayers();

    return () => controller.abort();
  }, []);

  // Ambil daftar layer yang sedang dipilih untuk ditampilkan pada peta.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sigelora-selected-layers");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setSelectedLayerIds(parsed.filter((item): item is string => typeof item === "string"));
        }
      }
    } catch (error) {
      console.error("Gagal membaca pilihan layer:", error);
    }
  }, []);

  const openMapWithLayers = (ids: string[]) => {
    const uniqueIds = Array.from(new Set(ids));
    window.localStorage.setItem("sigelora-selected-layers", JSON.stringify(uniqueIds));

    const params = new URLSearchParams();
    if (uniqueIds.length > 0) params.set("layers", uniqueIds.join(","));

    window.location.href = params.size > 0 ? `/peta?${params.toString()}` : "/peta";
  };

  const toggleSpatialLayer = (id: string) => {
    const isSelected = selectedLayerIds.includes(id);
    const nextIds = isSelected
      ? selectedLayerIds.filter((item) => item !== id)
      : [...selectedLayerIds, id];

    setSelectedLayerIds(nextIds);
    openMapWithLayers(nextIds);
  };

  useEffect(() => {
    if (!previewLayer || !previewMapElementRef.current) return;
    let active = true;
    let map: import("leaflet").Map | null = null;

    const loadPreview = async () => {
      setPreviewLoading(true);
      setPreviewError("");
      setPreviewFeatureCount(0);
      try {
        const url = getPublicR2ObjectUrl(previewLayer.objectKey);
        if (!url) throw new Error("URL Cloudflare Worker belum tersedia.");
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) throw new Error(`GeoJSON gagal dimuat. Status: ${response.status}`);
        const geojson = (await response.json()) as FeatureCollection;
        if (!active || !previewMapElementRef.current) return;
        const L = await import("leaflet");
        if (!active || !previewMapElementRef.current) return;

        map = L.map(previewMapElementRef.current, { zoomControl: true }).setView([-7.7972, 110.3688], 12);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        }).addTo(map);

        const color = "#159568";
        const geoJsonLayer = L.geoJSON(geojson, {
          style: () => ({ color, weight: 2, opacity: 0.95, fillColor: color, fillOpacity: 0.2 }),
          pointToLayer: (_feature, latlng) => L.circleMarker(latlng, {
            radius: 5, color: "#FFFFFF", weight: 1.5, fillColor: color, fillOpacity: 0.9,
          }),
        }).addTo(map);
        setPreviewFeatureCount(Array.isArray(geojson.features) ? geojson.features.length : 0);
        const bounds = geoJsonLayer.getBounds();
        if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 17 });
        window.setTimeout(() => { if (active) map?.invalidateSize(); }, 120);
      } catch (error) {
        if (active) setPreviewError(error instanceof Error ? error.message : "Gagal menampilkan pratinjau layer.");
      } finally {
        if (active) setPreviewLoading(false);
      }
    };
    void loadPreview();
    return () => { active = false; map?.remove(); };
  }, [previewLayer]);

  // ==========================================
  // DAFTAR TAHUN DOKUMEN
  // ==========================================

  const years = useMemo(() => {
    return Array.from(
      new Set(documents.map((item) => item.year))
    ).sort((a, b) => b - a);
  }, [documents]);

  // ==========================================
  // FILTER DOKUMEN
  // ==========================================

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const result = documents.filter((item) => {
      const searchableText = [
        item.title,
        item.category,
        item.description,
        item.year,
      ]
        .join(" ")
        .toLowerCase();

      const matchQuery =
        !q || searchableText.includes(q);

      const matchCategory =
        category === "Semua kategori" ||
        item.category === category;

      const matchFormat =
        format === "Semua format" ||
        item.format === format;

      const matchYear =
        year === "Semua tahun" ||
        String(item.year) === year;

      return (
        matchQuery &&
        matchCategory &&
        matchFormat &&
        matchYear
      );
    });

    return [...result].sort((a, b) => {
      if (sort === "A–Z") {
        return a.title.localeCompare(b.title);
      }

      if (sort === "Terlama") {
        return (
          a.year - b.year ||
          a.title.localeCompare(b.title)
        );
      }

      return (
        b.year - a.year ||
        a.title.localeCompare(b.title)
      );
    });
  }, [documents, query, category, format, year, sort]);

  // ==========================================
  // RESET FILTER
  // ==========================================

  const resetFilters = () => {
    setQuery("");
    setCategory("Semua kategori");
    setFormat("Semua format");
    setYear("Semua tahun");
    setSort("Terbaru");
  };

  return (
    <main className={styles["catalog-page"]}>
      <BrandHeader active="catalog" />

      <section className={styles["catalog-shell"]}>
        <div className={styles["catalog-intro"]}>
          <div className={styles["catalog-eyebrow"]}>
            <span>✦</span> DELH · JALAN KOTA YOGYAKARTA
          </div>

          <h1>
            Katalog Data <em>& Dokumen</em>
          </h1>

          <p>
            Pusat informasi dan dokumen pendukung untuk penyusunan
            Dokumen Evaluasi Lingkungan Hidup (DELH) Jalan Kota
            Yogyakarta.
          </p>
        </div>

        {/* STATISTIK DAN PENCARIAN */}

        <div className={styles["catalog-search-panel"]}>
          <label className={styles["catalog-search"]}>
            <span>⌕</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={category === "Data Spasial" ? "Cari nama layer atau file GeoJSON..." : "Cari nama dokumen, kategori, atau kata kunci..."}
            />
          </label>

          <div className={styles["catalog-stats"]}>
            <div>
              <span>Total dokumen</span>
              <strong>
                {documents.length.toString().padStart(2, "0")}
              </strong>
            </div>

            <div>
              <span>Kategori</span>
              <strong>
                {categories.length.toString().padStart(2, "0")}
              </strong>
            </div>

            <div>
              <span>Format file</span>
              <strong>
                {new Set(documents.map((item) => item.format))
                  .size.toString()
                  .padStart(2, "0")}
              </strong>
            </div>
          </div>
        </div>

        {/* KATEGORI */}

        <section className={styles["catalog-section"]}>
          <div className={styles["catalog-section-heading"]}>
            <div>
              <span className={styles["catalog-kicker"]}>
                JELAJAHI
              </span>
              <h2>Kategori Dokumen</h2>
            </div>

            <p>
              Pilih kategori untuk mempersempit daftar dokumen.
            </p>
          </div>

          <div className={styles["catalog-category-grid"]}>
            {categories.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`
                  ${styles["catalog-category-card"]}
                  ${styles[item.tone]}
                  ${category === item.name ? styles.active : ""}
                `}
                onClick={() =>
                  setCategory(
                    category === item.name
                      ? "Semua kategori"
                      : item.name
                  )
                }
              >
                <span className={styles["catalog-category-symbol"]}>
                  {item.icon}
                </span>

                <span className={styles["catalog-category-name"]}>
                  {item.name}
                </span>

                <span className={styles["catalog-category-detail"]}>
                  {item.detail}
                </span>

                <span className={styles["catalog-category-arrow"]}>
                  ↗
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* DAFTAR DOKUMEN */}

        <section
          className={`${styles["catalog-section"]} ${styles["catalog-list-section"]}`}
        >
          <div className={styles["catalog-section-heading"]}>
            <div>
              <span className={styles["catalog-kicker"]}>
                PERPUSTAKAAN DIGITAL
              </span>
              <h2>{category === "Data Spasial" ? "Katalog Data Spasial" : category === "Semua kategori" ? "Semua Dokumen" : `Dokumen ${category}`}</h2>
            </div>

            <span className={styles["catalog-result-count"]}>
              {category === "Data Spasial"
                ? spatialLoading
                  ? "Memuat data spasial..."
                  : `${spatialLayers.length} layer tersedia`
                : loading
                  ? "Memuat dokumen..."
                  : `${filtered.length} dokumen ditemukan`}
            </span>
          </div>

          {/* FILTER DOKUMEN */}

          {category !== "Data Spasial" && (
          <div className={styles["catalog-filters"]}>
            <label>
              <span>Kategori</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Semua kategori">
                  Semua kategori
                </option>

                {categories.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Format file</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                <option value="Semua format">
                  Semua format
                </option>

                {FORMATS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Tahun</span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                <option value="Semua tahun">
                  Semua tahun
                </option>

                {years.map((item) => (
                  <option key={item} value={String(item)}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Urutkan</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="Terbaru">Terbaru</option>
                <option value="Terlama">Terlama</option>
                <option value="A–Z">A–Z</option>
              </select>
            </label>

            <button
              type="button"
              className={styles["catalog-reset"]}
              onClick={resetFilters}
            >
              Reset filter
            </button>
          </div>
          )}

          {/* ISI KATALOG */}

          <div className={styles["catalog-document-list"]}>
            {category === "Data Spasial" && spatialLoading && (
              <div className={styles["catalog-empty"]}>
                <h3>Memuat katalog data spasial...</h3>
                <p>Mengambil daftar GeoJSON dari Cloudflare R2.</p>
              </div>
            )}

            {category === "Data Spasial" && !spatialLoading && spatialError && (
              <div className={styles["catalog-empty"]}>
                <h3>Katalog data spasial belum dapat dimuat</h3>
                <p>{spatialError}</p>
                <button type="button" onClick={() => window.location.reload()}>
                  Coba lagi
                </button>
              </div>
            )}

            {category === "Data Spasial" && !spatialLoading && !spatialError &&
              spatialLayers
                .filter((item) => {
                  const q = query.trim().toLowerCase();
                  return !q || item.label.toLowerCase().includes(q) || item.objectKey.toLowerCase().includes(q);
                })
                .map((item) => {
                  const isSelected = selectedLayerIds.includes(item.id);
                  const sizeLabel = item.size >= 1024 * 1024
                    ? `${(item.size / (1024 * 1024)).toFixed(2)} MB`
                    : `${(item.size / 1024).toFixed(1)} KB`;

                  return (
                    <article className={styles["catalog-document"]} key={item.id}>
                      <span className={styles["catalog-file-icon"]} style={{ color: "#16845b", background: "#e8f6ef" }}>
                        GEO
                      </span>

                      <div className={styles["catalog-document-main"]}>
                        <h3>{item.label}</h3>
                        <p>Data spasial berformat GeoJSON yang tersimpan di Cloudflare R2.</p>
                        <div className={styles["catalog-document-meta"]}>
                          <span>GeoJSON</span>
                          <i />
                          <span>{sizeLabel}</span>
                          {item.lastModified && (
                            <>
                              <i />
                              <span>{new Date(item.lastModified).toLocaleDateString("id-ID")}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className={styles["catalog-document-actions"]} style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <button type="button" onClick={() => setPreviewLayer(item)} style={{ border: "1px solid #d7e8de", borderRadius: "9px", padding: "9px 12px", cursor: "pointer", fontWeight: 600, fontSize: "12px", whiteSpace: "nowrap", color: "#176b4d", background: "#ffffff" }}>
                          Preview
                        </button>
                        <button type="button" onClick={() => toggleSpatialLayer(item.id)} style={{ border: 0, borderRadius: "9px", padding: "9px 12px", cursor: "pointer", fontWeight: 600, fontSize: "12px", whiteSpace: "nowrap", color: isSelected ? "#9b3d3d" : "#08784f", background: isSelected ? "#fff0f0" : "#e8f6ef" }}>
                          {isSelected ? "Keluarkan dari peta" : "Masukkan ke peta"}
                        </button>
                      </div>
                    </article>
                  );
                })}

            {category === "Data Spasial" && !spatialLoading && !spatialError &&
              spatialLayers.filter((item) => {
                const q = query.trim().toLowerCase();
                return !q || item.label.toLowerCase().includes(q) || item.objectKey.toLowerCase().includes(q);
              }).length === 0 && (
                <div className={styles["catalog-empty"]}>
                  <span>⌕</span>
                  <h3>Data spasial belum tersedia</h3>
                  <p>Unggah file GeoJSON terlebih dahulu melalui halaman Update Data. Data yang diunggah akan muncul di katalog ini dan tidak langsung ditampilkan pada peta.</p>
                </div>
              )}

            {category !== "Data Spasial" && loading && (
              <div className={styles["catalog-empty"]}>
                <h3>Memuat katalog dokumen...</h3>
                <p>
                  Mengambil daftar dokumen dari Cloudflare R2.
                </p>
              </div>
            )}

            {category !== "Data Spasial" && !loading && loadError && (
              <div className={styles["catalog-empty"]}>
                <h3>Katalog belum dapat dimuat</h3>
                <p>{loadError}</p>

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                >
                  Coba lagi
                </button>
              </div>
            )}

            {category !== "Data Spasial" &&
              !loading &&
              !loadError &&
              filtered.map((item) => (
                <article
                  className={styles["catalog-document"]}
                  key={item.id}
                >
                  <FileIcon format={item.format} />

                  <div className={styles["catalog-document-main"]}>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>

                    <div className={styles["catalog-document-meta"]}>
                      <span>{item.category}</span>
                      <i />
                      <span>{item.year}</span>
                      <i />
                      <span>{item.format}</span>
                    </div>
                  </div>

                  <div className={styles["catalog-document-actions"]}>
                    <span
                      className={`${styles["catalog-format-pill"]} ${
                        styles[item.format.toLowerCase()]
                      }`}
                    >
                      {item.format}
                    </span>

                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Buka ${item.title}`}
                      >
                        ↗
                      </a>
                    ) : (
                      <span
                        className={styles["catalog-no-file"]}
                        title="Tautan file belum tersedia"
                      >
                        Belum tersedia
                      </span>
                    )}
                  </div>
                </article>
              ))}

            {category !== "Data Spasial" &&
              !loading &&
              !loadError &&
              filtered.length === 0 && (
                <div className={styles["catalog-empty"]}>
                  <span>⌕</span>
                  <h3>Dokumen tidak ditemukan</h3>
                  <p>
                    Coba ubah kata kunci atau filter yang digunakan.
                  </p>

                  <button
                    type="button"
                    onClick={resetFilters}
                  >
                    Hapus semua filter
                  </button>
                </div>
              )}
          </div>

          <p className={styles["catalog-note"]}>
            {category === "Data Spasial"
              ? "Data spasial ditampilkan dari Cloudflare R2. Pilih layer untuk memasukkannya ke peta; layer tidak ditampilkan secara otomatis."
              : "Dokumen ditampilkan otomatis dari penyimpanan Cloudflare R2."}
          </p>
        </section>
      </section>

      {previewLayer && (
        <div role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setPreviewLayer(null); }} style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "rgba(15,35,27,.58)", backdropFilter: "blur(4px)" }}>
          <section role="dialog" aria-modal="true" aria-label={`Pratinjau ${previewLayer.label}`} style={{ width: "min(920px, 100%)", overflow: "hidden", borderRadius: 18, background: "#fff", boxShadow: "0 24px 80px rgba(0,0,0,.25)" }}>
            <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "18px 22px", borderBottom: "1px solid #e8eee9" }}>
              <div><span style={{ display: "block", marginBottom: 4, color: "#16845b", fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>PREVIEW DATA SPASIAL</span><h2 style={{ margin: 0, color: "#18392b", fontSize: 20 }}>{previewLayer.label}</h2><p style={{ margin: "5px 0 0", color: "#718078", fontSize: 12 }}>GeoJSON · {previewFeatureCount.toLocaleString("id-ID")} fitur</p></div>
              <button type="button" onClick={() => setPreviewLayer(null)} aria-label="Tutup preview" style={{ width: 36, height: 36, border: 0, borderRadius: "50%", background: "#f0f5f1", color: "#294638", cursor: "pointer", fontSize: 22 }}>×</button>
            </header>
            <div style={{ position: "relative", height: "min(62vh, 520px)", minHeight: 300, background: "#edf3ef" }}>
              <div ref={previewMapElementRef} style={{ width: "100%", height: "100%" }} />
              {previewLoading && <div style={{ position: "absolute", inset: 0, zIndex: 500, display: "grid", placeItems: "center", background: "rgba(255,255,255,.78)", color: "#176b4d", fontSize: 13, fontWeight: 600 }}>Memuat pratinjau layer...</div>}
              {previewError && <div style={{ position: "absolute", inset: 0, zIndex: 600, display: "grid", placeItems: "center", padding: 24, background: "rgba(255,255,255,.94)", color: "#a33b3b", textAlign: "center", fontSize: 13 }}>{previewError}</div>}
            </div>
            <footer style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, padding: "14px 22px" }}>
              <span style={{ color: "#718078", fontSize: 12 }}>Pratinjau tidak mengaktifkan layer pada peta utama.</span>
              <button type="button" onClick={() => toggleSpatialLayer(previewLayer.id)} style={{ border: 0, borderRadius: 9, padding: "10px 15px", background: "#e8f6ef", color: "#08784f", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>{selectedLayerIds.includes(previewLayer.id) ? "Keluarkan dari peta" : "Masukkan ke peta"}</button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
