
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Home,
  Map,
  ChartNoAxesColumn,
  Layers3,
  UploadCloud,
  Menu,
  X,
} from "lucide-react";

export default function BrandHeader({
  active,
}: {
  active: "home" | "map" | "upload" | "catalog" | "statistics";
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header className="site-header">
      <Link
        href="/"
        className="brand-lockup"
        aria-label="SIGELORA Beranda"
        onClick={closeMenu}
      >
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

        <span className="brand-name">
          <span className="brand-name-si">SI</span>
          <span className="brand-name-gelora">GELORA</span>
        </span>
      </Link>

      <div className="brand-divider" />

      <div className="brand-description">
        <strong className="brand-description-title">
          Sistem Informasi Geografis
        </strong>

        <span className="brand-description-subtitle">
          Pendukung Penyusunan Dokumen Evaluasi Lingkungan Hidup (DELH)
        </span>

        <strong className="brand-description-location">
          Jalan Kota Yogyakarta
        </strong>
      </div>

      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={`main-nav ${menuOpen ? "menu-open" : ""}`}>
        <Link
          href="/"
          className={active === "home" ? "nav-link active" : "nav-link"}
          onClick={closeMenu}
        >
          <Home />
          <span>Beranda</span>
        </Link>

        <Link
          href="/peta"
          className={active === "map" ? "nav-link active" : "nav-link"}
          onClick={closeMenu}
        >
          <Map />
          <span>Peta</span>
        </Link>

        <Link
          href="/upload"
          className={active === "upload" ? "nav-link active" : "nav-link"}
          onClick={closeMenu}
        >
          <UploadCloud />
          <span>Upload Data</span>
        </Link>

        <Link
          href="/statistik"
          className={
            active === "statistics" ? "nav-link active" : "nav-link"
          }
          onClick={closeMenu}
        >
          <ChartNoAxesColumn />
          <span>Statistik</span>
        </Link>

        <Link
          href="/katalog-data"
          className={active === "catalog" ? "nav-link active" : "nav-link"}
          onClick={closeMenu}
        >
          <Layers3 />
          <span>Katalog Data</span>
        </Link>
      </nav>
    </header>
  );
}
