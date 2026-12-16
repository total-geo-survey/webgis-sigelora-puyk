
import Image from "next/image";
import Link from "next/link";
import { Map, ArrowRight } from "lucide-react";
import BrandHeader from "@/components/BrandHeader";

export default function HomePage() {
  return (
    <main className="home-page">
      <BrandHeader active="home" />

      <section className="hero">
        <div className="hero-photo" />
        <div className="hero-wash" />

        <div className="hero-content">
          <div className="eyebrow">
            <Image
              src="/logoJogja.png"
              alt="Logo Kota Yogyakarta"
              width={48}
              height={48}
              className="brand-image"
              priority
            />

            <Image
              src="/logoDPUPKP.png"
              alt="Logo DPUPKP Kota Yogyakarta"
              width={48}
              height={48}
              className="brand-image"
              priority
            />

            <span>DELH · Jalan Kota Yogyakarta</span>
          </div>

          <h1>
            <span className="hero-title-main">
              Evaluasi Lingkungan Hidup (DELH)
            </span>
            <span className="hero-title-location">
              Jalan Kota Yogyakarta
            </span>
          </h1>

          <p>
            Platform geospasial untuk mendukung penyusunan dan analisis
            Dokumen Evaluasi Lingkungan Hidup (DELH) ruas jalan Kota
            Yogyakarta.
          </p>

          <Link href="/peta" className="primary-cta">
            <Map size={27} />
            <span>Buka Peta</span>
            <ArrowRight size={25} />
          </Link>
        </div>
      </section>
    </main>
  );
}
