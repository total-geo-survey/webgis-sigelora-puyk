"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CloudUpload, FileJson2, LoaderCircle, Upload } from "lucide-react";
import BrandHeader from "@/components/BrandHeader";
import "./upload.css";

type UploadResult = { success: boolean; message: string; layerId?: string };

export default function UploadPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setResult({ success: false, message: "Pilih file GeoJSON terlebih dahulu." });
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("name", name.trim());
      body.append("password", password);

      const response = await fetch("/api/layers", { method: "POST", body });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Upload gagal.");
      }

      setResult({ success: true, layerId: data.layer.id, message: `${data.layer.label} berhasil diunggah ke Cloudflare R2.` });
      setFile(null);
      setName("");
      if (inputRef.current) inputRef.current.value = "";
    } catch (error) {
      setResult({ success: false, message: error instanceof Error ? error.message : "Terjadi kesalahan saat upload." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="upload-page">
      <BrandHeader active="upload" />
      <section className="upload-shell">
        <Link href="/peta" className="upload-back"><ArrowLeft size={17} /> Kembali ke Peta</Link>
        <div className="upload-heading">
          <span className="upload-eyebrow"><CloudUpload size={17} /> MANAJEMEN DATA SPASIAL</span>
          <h1>Upload Data GeoJSON</h1>
          <p>Tambahkan data spasial ke SIGELORA. File yang berhasil diunggah akan tersimpan di Cloudflare R2 dan otomatis tersedia sebagai layer pada peta.</p>
        </div>

        <form className="upload-card" onSubmit={submit}>
          <div className="upload-card-title">
            <span className="upload-icon"><FileJson2 size={23} /></span>
            <div><strong>Data GeoJSON</strong><small>Format .geojson atau .json · Maksimal 4 MB</small></div>
          </div>

          <label className="upload-label" htmlFor="geojson-name">Nama layer</label>
          <input id="geojson-name" className="upload-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Vegetasi" maxLength={100} />

          <label className="upload-label" htmlFor="upload-password">Kode akses upload</label>
          <input id="upload-password" className="upload-input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kode akses upload" autoComplete="current-password" required />

          <input ref={inputRef} className="upload-file-input" id="geojson-file" type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setResult(null); }} />
          <label className="upload-dropzone" htmlFor="geojson-file">
            <CloudUpload size={34} />
            <strong>{file ? file.name : "Pilih file GeoJSON"}</strong>
            <span>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "Klik untuk memilih file dari perangkat"}</span>
          </label>

          {result && (
            <div className={result.success ? "upload-feedback success" : "upload-feedback error"}>
              {result.success ? <CheckCircle2 size={19} /> : <span>!</span>}
              <span>{result.message}</span>
            </div>
          )}

          <button className="upload-submit" type="submit" disabled={loading || !file || !password}>
            {loading ? <><LoaderCircle className="upload-spinner" size={19} /> Mengunggah...</> : <><Upload size={19} /> Upload ke SIGELORA</>}
          </button>
        </form>

        <div className="upload-note"><strong>Catatan:</strong> GeoJSON harus bertipe <code>FeatureCollection</code>. Jika nama layer yang sama diunggah kembali, file sebelumnya dengan nama tersebut akan ditimpa.</div>
        {result?.success && result.layerId && <Link href={`/peta?layer=${encodeURIComponent(result.layerId)}`} className="upload-map-link">Buka peta &amp; tampilkan layer <span>→</span></Link>}
      </section>
    </main>
  );
}
