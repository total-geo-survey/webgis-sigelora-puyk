
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Layers3 } from "lucide-react";
import BrandHeader from "@/components/BrandHeader";
import styles from "./home.module.css";

export default function HomePage() {
  return (
    <main className={styles.homePage}>
      <BrandHeader active="home" />

      <section className={styles.hero}>
        {/* Foto utama */}
        <div className={styles.photoAccent} />

        <div className={styles.photoFrame}>
          <div className={styles.heroPhoto} />
          <div className={styles.photoTint} />
        </div>

        {/* Area konten */}
        <div className={styles.heroContent}>
          <div className={styles.eyebrow}>
            <Layers3 size={18} strokeWidth={2.5} />
            <span>
              Sistem Informasi Geografis · DPUPKP Kota Yogyakarta
            </span>
          </div>

          <div className={styles.brandLogos}>
            <Image
              src="/logoJogja.png"
              alt="Logo Kota Yogyakarta"
              width={44}
              height={44}
              priority
            />

            <Image
              src="/logoDPUPKP.png"
              alt="Logo DPUPKP Kota Yogyakarta"
              width={44}
              height={44}
              priority
            />
          </div>

          {/* Judul */}
          <h1>
            Evaluasi Lingkungan
            <br />
            Hidup (DELH)
            <span>Jalan Kota Yogyakarta</span>
          </h1>

          {/* Deskripsi */}
          <p className={styles.description}>
            Platform geospasial interaktif untuk mendukung penyusunan,
            pemantauan, dan analisis Dokumen Evaluasi Lingkungan Hidup
            (DELH) pada seluruh ruas jalan Kota Yogyakarta secara akurat
            dan transparan.
          </p>

          {/* Tombol peta */}
          <Link href="/peta" className={styles.primaryCta}>
            <span>Buka Peta Interaktif</span>
            <ArrowRight size={23} strokeWidth={2.5} />
          </Link>
        </div>

        {/* Siluet landmark Yogyakarta */}
        <div className={styles.landmark} aria-hidden="true">
          <div className={`${styles.hill} ${styles.hillBack}`} />
          <div className={`${styles.hill} ${styles.hillFront}`} />

          <div className={`${styles.tree} ${styles.treeOne}`}>
            <i />
          </div>

          <div className={`${styles.tree} ${styles.treeTwo}`}>
            <i />
          </div>

          <div className={`${styles.tree} ${styles.treeThree}`}>
            <i />
          </div>

          <div className={`${styles.tree} ${styles.treeFour}`}>
            <i />
          </div>

          {/* Tugu Yogyakarta */}
          <div className={styles.tugu}>
            <span className={styles.tuguPeak} />
            <span className={styles.tuguColumn} />
            <span className={styles.tuguFoot} />
          </div>

          {/* Pendapa */}
          <div className={styles.pavilion}>
            <span className={styles.pavilionRoof} />
            <span className={styles.pavilionTop} />
            <span className={styles.pavilionBody} />

            <span className={styles.pavilionColumns}>
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
