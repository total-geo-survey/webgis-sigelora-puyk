import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIGELORA | DELH Jalan Kota Yogyakarta",
  description: "Sistem Informasi Geografis Pendukung Penyusunan Dokumen Evaluasi Lingkungan Hidup Jalan Kota Yogyakarta."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
