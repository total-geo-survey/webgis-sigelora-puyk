import Link from "next/link";
import { ArrowRight, Map as MapIcon, Leaf, BarChart3, Layers3, FileText } from "lucide-react";
import Header from "@/components/Header";

const features = [
  { title: "Peta Geospasial", text: "Jelajahi informasi ruas jalan dan komponen lingkungan melalui peta interaktif.", Icon: MapIcon, href: "/peta" },
  { title: "Analisis Lingkungan", text: "Dukung proses analisis kondisi lingkungan pada wilayah kajian.", Icon: BarChart3, href: "/analisis" },
  { title: "Katalog Data", text: "Akses inventarisasi dan informasi data geospasial yang tersedia.", Icon: Layers3, href: "/data" },
  { title: "Dokumen DELH", text: "Temukan dokumen dan bahan pendukung penyusunan DELH.", Icon: FileText, href: "/dokumen" }
];

export default function HomePage() {
  return (
    <main className="home-page">
      <Header />
      <section className="hero">
        <div className="hero-wash" />
        <div className="hero-content">
          <div className="eyebrow"><Leaf size={17} /> DELH · Jalan Kota Yogyakarta</div>
          <h1>Evaluasi Lingkungan Hidup <span>(DELH)</span> <em>Jalan Kota Yogyakarta</em></h1>
          <p>Platform geospasial untuk mendukung penyusunan dan analisis Dokumen Evaluasi Lingkungan Hidup (DELH) ruas jalan Kota Yogyakarta.</p>
          <Link href="/peta" className="primary-cta"><MapIcon size={23} /> Buka Peta <ArrowRight size={22} /></Link>
          <div className="hero-note">Informasi geospasial · Inventarisasi · Analisis lingkungan</div>
        </div>
        <div className="hero-art" aria-label="Ilustrasi lanskap Kota Yogyakarta">
          <div className="art-sun" />
          <div className="art-mountain back" />
          <div className="art-mountain front" />
          <div className="art-city">
            <div className="tugu"><span /></div>
            <i /><i /><i /><i /><i /><i /><i />
          </div>
          <div className="art-road" />
        </div>
        <div className="hero-wave wave-one" />
        <div className="hero-wave wave-two" />
      </section>

      <section className="intro-section">
        <div>
          <span className="section-kicker">SIGELORA</span>
          <h2>Informasi lingkungan dalam satu platform geospasial.</h2>
          <p>Jelajahi data, pahami kondisi wilayah, dan dukung penyusunan dokumen DELH Jalan Kota Yogyakarta melalui informasi yang terintegrasi.</p>
        </div>
        <div className="feature-grid">
          {features.map(({ title, text, Icon, href }) => (
            <Link href={href} className="feature-card" key={title}>
              <span className="feature-icon"><Icon size={22} /></span>
              <strong>{title}</strong>
              <p>{text}</p>
              <span className="feature-arrow"><ArrowRight size={17} /></span>
            </Link>
          ))}
        </div>
      </section>
      <footer className="site-footer"><span>SIGELORA · DELH Jalan Kota Yogyakarta</span><span>Platform Informasi Geospasial</span></footer>
    </main>
  );
}
