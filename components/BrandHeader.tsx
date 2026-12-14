"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Home,
  Map,
  ChartNoAxesColumn,
  Layers3,
  FileText,
  UploadCloud,
  Menu,
  X,
} from "lucide-react";

export default function BrandHeader({
  active,
}: {
  active: "home" | "map" | "upload" | "catalog";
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

        <span className="brand-name">SIGELORA</span>
      </Link>

      <div className="brand-divider" />

      <div className="brand-description">
        <span>Sistem Informasi Geografis Pendukung</span>
        <span>
          Penyusunan Dokumen Evaluasi Lingkungan Hidup (DELH)
        </span>
        <strong>Jalan Kota Yogyakarta</strong>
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
          className={
            active === "home" ? "nav-link active" : "nav-link"
          }
          onClick={closeMenu}
        >
          <Home />
          <span>Beranda</span>
        </Link>

        <Link
          href="/peta"
          className={
            active === "map" ? "nav-link active" : "nav-link"
          }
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
          href="/#statistik"
          className="nav-link"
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

        <Link
          href="/#dokumen"
          className="nav-link"
          onClick={closeMenu}
        >
          <FileText />
          <span>Dokumen</span>
        </Link>
      </nav>
    </header>
  );
}
