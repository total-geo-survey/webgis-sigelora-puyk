import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIGELORA | DELH Jalan Kota Yogyakarta",
  description: "Sistem Informasi Geografis Pendukung Penyusunan Dokumen Evaluasi Lingkungan Hidup."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
