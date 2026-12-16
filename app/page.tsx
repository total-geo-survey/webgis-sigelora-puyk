
import Image from "next/image";
import Link from "next/link";
import { Map, ArrowRight } from "lucide-react";
import BrandHeader from "@/components/BrandHeader";
import styles from "./home.module.css";

export default function HomePage() {
  return (
    <main className={styles.homePage}>
      <BrandHeader active="home" />

      <section className={styles.hero}>
        <div className={styles.heroPhoto} />
        <div className={styles.photoOverlay} />
        <div className={styles.geoAccent} />
        <div className={styles.geoAccentSmall} />

        <div className={styles.heroContent}>
          <div className={styles.eyebrow}>
            <Image
              src="/logoJogja.png"
              alt="Logo Kota Yogyakarta"
              width={38}
              height={38}
              className={styles.brandImage}
              priority
            />

            <Image
              src="/logoDPUPKP.png"
              alt="Logo DPUPKP Kota Yogyakarta"
              width={38}
              height={38}
              className={styles.brandImage}
              priority
            />

            <span>DELH · Jalan Kota Yogyakarta</span>
          </div>

          <div className={styles.titleAccent}>
            SISTEM INFORMASI GEOGRAFIS
          </div>

          <h1>
            Evaluasi Lingkungan
            <br />
            Hidup (DELH)
            <span>Jalan Kota Yogyakarta</span>
          </h1>

          <p className={styles.description}>
            Platform geospasial interaktif untuk mendukung penyusunan,
            pemantauan, dan analisis Dokumen Evaluasi Lingkungan Hidup
            (DELH) ruas jalan Kota Yogyakarta secara akurat dan transparan.
          </p>

          <Link href="/peta" className={styles.primaryCta}>
            <Map size={21} strokeWidth={2.2} />
            <span>Buka Peta Interaktif</span>
            <ArrowRight size={20} strokeWidth={2.2} />
          </Link>

          <div className={styles.heroMeta}>
            <span />
            DPUPKP KOTA YOGYAKARTA
          </div>
        </div>

        <div className={styles.cityOrnament}>
          <span className={styles.cityLine} />
          <span className={styles.cityTower} />
          <span className={styles.cityBuilding} />
          <span className={styles.cityTree} />
        </div>

        <div className={styles.heroIndex}>
          <span>01</span>
          <span className={styles.indexLine} />
          YOGYAKARTA
        </div>
      </section>
    </main>
  );
}
