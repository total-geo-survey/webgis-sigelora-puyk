
"use client";

import { useMemo, useState } from "react";
import BrandHeader from "@/components/BrandHeader";
import styles from "./statistik.module.css";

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

export default function StatistikContent() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");

  const filteredCategories = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return categories;

    return categories.filter((category) =>
      `${category.name} ${category.detail}`
        .toLowerCase()
        .includes(keyword)
    );
  }, [search]);

  const selectedCategory = categories.find(
    (category) => category.name === activeCategory
  );

  return (
    <main className={styles["statistics-page"]}>
      <BrandHeader active="statistics" />

      <div className={styles["statistics-shell"]}>
        {/* INTRO */}
        <section className={styles["statistics-intro"]}>
          <div className={styles["statistics-eyebrow"]}>
            <span>✦</span>
            DELH · JALAN KOTA YOGYAKARTA
          </div>

          <h1>
            Statistik Data <em>SIGELORA</em>
          </h1>

          <p>
            Ringkasan, sebaran, dan visualisasi statistik seluruh
            data pendukung Evaluasi Lingkungan Hidup (DELH)
            Jalan Kota Yogyakarta.
          </p>
        </section>

        {/* SEARCH DAN RINGKASAN */}
        <section className={styles["statistics-search-panel"]}>
          <div className={styles["statistics-search"]}>
            <span>⌕</span>

            <input
              type="text"
              placeholder="Cari statistik berdasarkan layer, kategori, atau kata kunci..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Hapus pencarian"
              >
                ×
              </button>
            )}
          </div>

          <div className={styles["statistics-stats"]}>
            <div>
              <span>Total Layer</span>
              <strong>—</strong>
            </div>

            <div>
              <span>Total Fitur</span>
              <strong>—</strong>
            </div>

            <div>
              <span>Total Panjang</span>
              <strong>—</strong>
            </div>

            <div>
              <span>Total Luas</span>
              <strong>—</strong>
            </div>
          </div>
        </section>

        {/* KATEGORI STATISTIK */}
        <section className={styles["statistics-section"]}>
          <div className={styles["statistics-section-heading"]}>
            <div>
              <span className={styles["statistics-kicker"]}>
                JELAJAHI
              </span>

              <h2>Statistik per Kategori Data</h2>
            </div>

            <p>
              Pilih kategori untuk melihat informasi statistik.
            </p>
          </div>

          <div className={styles["statistics-category-grid"]}>
            {filteredCategories.map((category) => (
              <button
                key={category.name}
                type="button"
                aria-pressed={activeCategory === category.name}
                className={[
                  styles["statistics-category-card"],
                  styles[category.tone],
                  activeCategory === category.name
                    ? styles.active
                    : "",
                ].join(" ")}
                onClick={() =>
                  setActiveCategory(
                    activeCategory === category.name
                      ? ""
                      : category.name
                  )
                }
              >
                <span
                  className={styles["statistics-category-symbol"]}
                >
                  {category.icon}
                </span>

                <span
                  className={styles["statistics-category-name"]}
                >
                  {category.name}
                </span>

                <span
                  className={styles["statistics-category-detail"]}
                >
                  {category.detail}
                </span>

                <span
                  className={styles["statistics-category-arrow"]}
                >
                  ↗
                </span>
              </button>
            ))}
          </div>

          {filteredCategories.length === 0 && (
            <div className={styles["statistics-empty"]}>
              <span>⌕</span>
              <h3>Statistik tidak ditemukan</h3>
              <p>
                Coba gunakan kata kunci atau nama kategori lainnya.
              </p>
            </div>
          )}
        </section>

        {/* DETAIL KATEGORI TERPILIH */}
        {selectedCategory && (
          <section className={styles["statistics-selection"]}>
            <div>
              <span className={styles["statistics-kicker"]}>
                DETAIL KATEGORI
              </span>

              <h3>{selectedCategory.name}</h3>

              <p>{selectedCategory.detail}</p>
            </div>

            <button
              type="button"
              onClick={() => setActiveCategory("")}
              aria-label="Tutup detail kategori"
            >
              ×
            </button>

            <div className={styles["statistics-detail-content"]}>
              {selectedCategory.name === "Data Spasial" ? (
                <p>
                  Statistik data spasial akan menampilkan jumlah
                  layer, jumlah fitur, serta informasi panjang
                  dan luas berdasarkan data GeoJSON yang tersedia.
                </p>
              ) : (
                <p>
                  Informasi statistik untuk kategori{" "}
                  <strong>{selectedCategory.name}</strong> akan
                  ditampilkan berdasarkan data yang tersedia.
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
