"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FileText, Home, Layers3, Map as MapIcon, Leaf } from "lucide-react";

const navItems = [
  { href: "/", label: "Beranda", Icon: Home },
  { href: "/peta", label: "Peta", Icon: MapIcon },
  { href: "/analisis", label: "Analisis", Icon: BarChart3 },
  { href: "/data", label: "Data", Icon: Layers3 },
  { href: "/dokumen", label: "Dokumen", Icon: FileText }
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="SIGELORA Beranda">
        <span className="brand-emblem">✺</span>
        <Leaf className="brand-leaf" size={34} strokeWidth={2.4} />
        <span className="brand-name">SIGELORA</span>
      </Link>
      <div className="brand-divider" />
      <div className="brand-description">
        <strong>Sistem Informasi Geografis Pendukung</strong>
        <span>Penyusunan Dokumen Evaluasi Lingkungan Hidup (DELH)</span>
        <b>Jalan Kota Yogyakarta</b>
      </div>
      <nav className="top-nav" aria-label="Navigasi utama">
        {navItems.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={`top-nav-link ${active ? "active" : ""}`}>
              <Icon size={21} strokeWidth={2.2} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
