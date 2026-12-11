import Link from "next/link";
import { Map, ArrowRight, Leaf } from "lucide-react";
import BrandHeader from "@/components/BrandHeader";

export default function HomePage() {
  return (
    <main className="home-page">
      <BrandHeader active="home" />
      <section className="hero">
        <div className="hero-photo" />
        <div className="hero-wash" />
        <div className="hero-content">
          <div className="eyebrow"><Leaf size={20} /> DELH · Jalan Kota Yogyakarta</div>
          <h1>Evaluasi Lingkungan Hidup (DELH) <span>Jalan Kota Yogyakarta</span></h1>
          <p>
            Platform geospasial untuk mendukung penyusunan dan analisis
            Dokumen Evaluasi Lingkungan Hidup (DELH) ruas jalan Kota Yogyakarta.
          </p>
          <Link href="/peta" className="primary-cta"><Map size={27} /> Buka Peta <ArrowRight size={25} /></Link>
        </div>
        <div className="wave wave-one" />
        <div className="wave wave-two" />
      </section>
    </main>
  );
}
