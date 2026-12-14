
"use client";

import { useEffect, useMemo, useState } from "react";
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
              placeholder="Cari nama dokumen, kategori, atau kata kunci..."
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
              <h2>Semua Dokumen</h2>
            </div>

            <span className={styles["catalog-result-count"]}>
              {loading
                ? "Memuat dokumen..."
                : `${filtered.length} dokumen ditemukan`}
            </span>
          </div>

          {/* FILTER */}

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

          {/* ISI DAFTAR DOKUMEN */}

          <div className={styles["catalog-document-list"]}>
            {loading && (
              <div className={styles["catalog-empty"]}>
                <h3>Memuat katalog dokumen...</h3>
                <p>
                  Mengambil daftar dokumen dari Cloudflare R2.
                </p>
              </div>
            )}

            {!loading && loadError && (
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

            {!loading &&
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

            {!loading &&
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
            Dokumen ditampilkan otomatis dari penyimpanan
            Cloudflare R2.
          </p>
        </section>
      </section>
    </main>
  );
}
