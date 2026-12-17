
"use client";

import { useMemo, useState } from "react";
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

    return categories.filter((category) =>
      `${category.name} ${category.detail}`
        .toLowerCase()
        .includes(keyword)
    );
  }, [search]);

  return (
    <main className={styles["statistics-page"]}>
      <div className={styles["statistics-shell"]}>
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
                className={`${styles["statistics-category-card"]} ${
                  styles[category.tone]
                } ${
                  activeCategory === category.name
                    ? styles.active
                    : ""
                }`}
                onClick={() =>
                  setActiveCategory(category.name)
                }
              >
                <span className={styles["statistics-category-symbol"]}>
                  {category.icon}
                </span>

                <span className={styles["statistics-category-name"]}>
                  {category.name}
                </span>

                <span className={styles["statistics-category-detail"]}>
                  {category.detail}
                </span>

                <span className={styles["statistics-category-arrow"]}>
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

        {activeCategory && (
          <div className={styles["statistics-selection"]}>
            Kategori dipilih: <strong>{activeCategory}</strong>
            <button
              type="button"
              onClick={() => setActiveCategory("")}
            >
              Tutup
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

