"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CloudUpload,
  FileJson2,
  FileText,
  LoaderCircle,
  Upload,
} from "lucide-react";
import BrandHeader from "@/components/BrandHeader";
import "./upload.css";

type UploadResult = {
  success: boolean;
  message: string;
  layerId?: string;
};

type DocumentUploadResult = {
  success: boolean;
  message: string;
};

const DOCUMENT_CATEGORIES = [
  "Kesehatan",
  "Transportasi",
  "Lingkungan",
  "Statistik & Kependudukan",
  "Dokumen Perencanaan & Referensi",
] as const;

const DOCUMENT_ACCEPT =
  ".pdf,.xlsx,.xls,.docx,.doc,.csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,text/csv";

export default function UploadPage() {
  // Upload data spasial GeoJSON
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [activeTab, setActiveTab] = useState<"spatial" | "document">("spatial");

  // Upload dokumen pendukung
  const documentInputRef = useRef<HTMLInputElement | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentCategory, setDocumentCategory] = useState<
    (typeof DOCUMENT_CATEGORIES)[number]
  >("Dokumen Perencanaan & Referensi");
  const [documentYear, setDocumentYear] = useState(
    String(new Date().getFullYear())
  );
  const [documentDescription, setDocumentDescription] = useState("");
  const [documentLoading, setDocumentLoading] = useState(false);
  const [documentResult, setDocumentResult] =
    useState<DocumentUploadResult | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setResult({
        success: false,
        message: "Pilih file GeoJSON terlebih dahulu.",
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const body = new FormData();
      body.append("file", file);
      body.append("name", name.trim());

      const response = await fetch("/api/layers", {
        method: "POST",
        body,
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Upload GeoJSON gagal.");
      }

      setResult({
        success: true,
        layerId: data.layer.id,
        message: `${data.layer.label} berhasil diunggah ke Cloudflare R2.`,
      });
      setFile(null);
      setName("");
      if (inputRef.current) inputRef.current.value = "";
    } catch (error) {
      setResult({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat upload GeoJSON.",
      });
    } finally {
      setLoading(false);
    }
  };

  const submitDocument = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!documentFile) {
      setDocumentResult({
        success: false,
        message: "Pilih file dokumen terlebih dahulu.",
      });
      return;
    }

    if (documentFile.size > 4 * 1024 * 1024) {
      setDocumentResult({
        success: false,
        message: "Ukuran file maksimal 4 MB.",
      });
      return;
    }

    if (!documentTitle.trim()) {
      setDocumentResult({
        success: false,
        message: "Nama dokumen wajib diisi.",
      });
      return;
    }

    if (!/^\d{4}$/.test(documentYear)) {
      setDocumentResult({
        success: false,
        message: "Tahun harus terdiri dari 4 angka.",
      });
      return;
    }

    setDocumentLoading(true);
    setDocumentResult(null);

    try {
      const body = new FormData();
      body.append("file", documentFile);
      body.append("title", documentTitle.trim());
      body.append("category", documentCategory);
      body.append("year", documentYear);
      body.append("description", documentDescription.trim());

      const response = await fetch("/api/documents", {
        method: "POST",
        body,
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Upload dokumen gagal.");
      }

      setDocumentResult({
        success: true,
        message: `${documentFile.name} berhasil diunggah ke Cloudflare R2.`,
      });
      setDocumentFile(null);
      setDocumentTitle("");
      setDocumentDescription("");
      if (documentInputRef.current) {
        documentInputRef.current.value = "";
      }
    } catch (error) {
      setDocumentResult({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat upload dokumen.",
      });
    } finally {
      setDocumentLoading(false);
    }
  };

  return (
    <main className="upload-page">
      <BrandHeader active="upload" />

      <section className="upload-shell">
        <div className="upload-heading">
          <span className="upload-eyebrow">
            <CloudUpload size={17} /> MANAJEMEN DATA SIGELORA
          </span>
          <h1>Upload Data</h1>
          <p>
            Tambahkan data spasial dan dokumen pendukung SIGELORA. Data akan
            disimpan di Cloudflare R2 sesuai jenisnya.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Jenis data yang akan diunggah"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 10,
            padding: 6,
            marginBottom: 18,
            borderRadius: 16,
            background: "#edf5ed",
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "spatial"}
            onClick={() => setActiveTab("spatial")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 9,
              minHeight: 48,
              padding: "10px 12px",
              border: 0,
              borderRadius: 12,
              background: activeTab === "spatial" ? "#ffffff" : "transparent",
              color: activeTab === "spatial" ? "#126b48" : "#52645b",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: activeTab === "spatial" ? "0 2px 8px rgba(20,60,40,.09)" : "none",
            }}
          >
            <FileJson2 size={19} />
            Data Spasial
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "document"}
            onClick={() => setActiveTab("document")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 9,
              minHeight: 48,
              padding: "10px 12px",
              border: 0,
              borderRadius: 12,
              background: activeTab === "document" ? "#ffffff" : "transparent",
              color: activeTab === "document" ? "#126b48" : "#52645b",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: activeTab === "document" ? "0 2px 8px rgba(20,60,40,.09)" : "none",
            }}
          >
            <FileText size={19} />
            Dokumen
          </button>
        </div>

        {activeTab === "spatial" && (
          <>
        {/* UPLOAD DATA SPASIAL */}
        <form className="upload-card" onSubmit={submit}>
          <div className="upload-card-title">
            <span className="upload-icon">
              <FileJson2 size={23} />
            </span>
            <div>
              <strong>Data Spasial</strong>
              <small>GeoJSON · .geojson atau .json · Maksimal 4 MB</small>
            </div>
          </div>

          <label className="upload-label" htmlFor="geojson-name">
            Nama layer
          </label>
          <input
            id="geojson-name"
            className="upload-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Contoh: Jaringan Jalan"
            maxLength={100}
          />

          <input
            ref={inputRef}
            className="upload-file-input"
            id="geojson-file"
            type="file"
            accept=".geojson,.json,application/geo+json,application/json"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setResult(null);
            }}
          />
          <label className="upload-dropzone" htmlFor="geojson-file">
            <CloudUpload size={34} />
            <strong>{file ? file.name : "Pilih file GeoJSON"}</strong>
            <span>
              {file
                ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                : "Klik untuk memilih file dari perangkat"}
            </span>
          </label>

          {result && (
            <div
              className={
                result.success
                  ? "upload-feedback success"
                  : "upload-feedback error"
              }
            >
              {result.success ? (
                <CheckCircle2 size={19} />
              ) : (
                <span>!</span>
              )}
              <span>{result.message}</span>
            </div>
          )}

          <button
            className="upload-submit"
            type="submit"
            disabled={loading || !file}
          >
            {loading ? (
              <>
                <LoaderCircle className="upload-spinner" size={19} />
                Mengunggah...
              </>
            ) : (
              <>
                <Upload size={19} />
                Upload Data Spasial
              </>
            )}
          </button>
        </form>

        <div className="upload-note">
          <strong>Catatan:</strong> GeoJSON harus bertipe{" "}
          <code>FeatureCollection</code>. Data yang berhasil diunggah akan
          tersedia di Katalog Data Spasial dan dapat dipilih untuk ditampilkan
          pada peta.
        </div>

        {result?.success && result.layerId && (
          <Link
            href={`/peta?layer=${encodeURIComponent(result.layerId)}`}
            className="upload-map-link"
          >
            Buka peta &amp; tampilkan layer <span>→</span>
          </Link>
        )}
          </>
        )}

        {activeTab === "document" && (
          <>
        {/* UPLOAD DOKUMEN PENDUKUNG */}
        <form className="upload-card" onSubmit={submitDocument}>
          <div className="upload-card-title">
            <span className="upload-icon">
              <FileText size={23} />
            </span>
            <div>
              <strong>Dokumen Pendukung</strong>
              <small>
                PDF, Excel, Word, dan CSV · Maksimal 4 MB
              </small>
            </div>
          </div>

          <label className="upload-label" htmlFor="document-title">
            Nama dokumen
          </label>
          <input
            id="document-title"
            className="upload-input"
            value={documentTitle}
            onChange={(event) => setDocumentTitle(event.target.value)}
            placeholder="Contoh: Dokumen Evaluasi Lingkungan Hidup"
            maxLength={150}
          />

          <label className="upload-label" htmlFor="document-category">
            Kategori dokumen
          </label>
          <select
            id="document-category"
            className="upload-input"
            value={documentCategory}
            onChange={(event) =>
              setDocumentCategory(
                event.target.value as (typeof DOCUMENT_CATEGORIES)[number]
              )
            }
          >
            {DOCUMENT_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <label className="upload-label" htmlFor="document-year">
            Tahun dokumen
          </label>
          <input
            id="document-year"
            className="upload-input"
            type="number"
            min="1900"
            max="2100"
            value={documentYear}
            onChange={(event) => setDocumentYear(event.target.value)}
            placeholder="2026"
          />

          <label className="upload-label" htmlFor="document-description">
            Deskripsi <span>(opsional)</span>
          </label>
          <textarea
            id="document-description"
            className="upload-input"
            value={documentDescription}
            onChange={(event) => setDocumentDescription(event.target.value)}
            placeholder="Keterangan singkat mengenai dokumen"
            rows={3}
          />

          <input
            ref={documentInputRef}
            className="upload-file-input"
            id="document-file"
            type="file"
            accept={DOCUMENT_ACCEPT}
            onChange={(event) => {
              setDocumentFile(event.target.files?.[0] ?? null);
              setDocumentResult(null);
            }}
          />
          <label className="upload-dropzone" htmlFor="document-file">
            <CloudUpload size={34} />
            <strong>
              {documentFile
                ? documentFile.name
                : "Pilih PDF, XLSX, DOC, atau CSV"}
            </strong>
            <span>
              {documentFile
                ? `${(documentFile.size / 1024 / 1024).toFixed(2)} MB`
                : "Format .pdf, .xlsx, .xls, .docx, .doc, .csv"}
            </span>
          </label>

          {documentResult && (
            <div
              className={
                documentResult.success
                  ? "upload-feedback success"
                  : "upload-feedback error"
              }
            >
              {documentResult.success ? (
                <CheckCircle2 size={19} />
              ) : (
                <span>!</span>
              )}
              <span>{documentResult.message}</span>
            </div>
          )}

          <button
            className="upload-submit"
            type="submit"
            disabled={documentLoading || !documentFile}
          >
            {documentLoading ? (
              <>
                <LoaderCircle className="upload-spinner" size={19} />
                Mengunggah...
              </>
            ) : (
              <>
                <Upload size={19} />
                Upload Dokumen
              </>
            )}
          </button>
        </form>

        <div className="upload-note">
          <strong>Catatan:</strong> Dokumen pendukung disimpan terpisah dari
          data spasial, pada folder <code>dokumen/</code> di Cloudflare R2.
          Dokumen yang berhasil diunggah akan tersedia di Katalog Dokumen.
        </div>
          </>
        )}
      </section>
    </main>
  );
}
