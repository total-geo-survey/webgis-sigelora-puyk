export type R2LayerAsset = {
  id: string;
  label: string;
  objectKey: string;
  format: "geojson" | "image" | "3d" | "tif";
};
export const r2LayerAssets: R2LayerAsset[] = [
  {
    id: "batas_administrasi_kampung",
    label: "Batas Administrasi Kampung",
    objectKey: "gis/Batas Administrasi Kampung.geojson",
    format: "geojson",
  },
  {
    id: "batas_administrasi_kelurahan",
    label: "Batas Administrasi Kelurahan",
    objectKey: "gis/Batas Administrasi Kelurahan.geojson",
    format: "geojson",
  },
  {
    id: "batas_administrasi_kemantren",
    label: "Batas Administrasi Kemantren",
    objectKey: "gis/Batas Administrasi Kemantren.geojson",
    format: "geojson",
  },
  {
    id: "batas_administrasi_kota",
    label: "Batas Administrasi Kota",
    objectKey: "gis/Batas Administrasi Kota.geojson",
    format: "geojson",
  },
  {
    id: "batas_administrasi_rw",
    label: "Batas Administrasi RW",
    objectKey: "gis/Batas Administrasi RW.geojson",
    format: "geojson",
  },
  {
    id: "cermin_jalan",
    label: "Cermin Jalan",
    objectKey: "gis/Cermin Jalan.geojson",
    format: "geojson",
  },
  {
    id: "hidran",
    label: "Hidran",
    objectKey: "gis/Hidran.geojson",
    format: "geojson",
  },
  {
    id: "rantai_pasok",
    label: "Rantai Pasok",
    objectKey: "gis/Rantai Pasok.geojson",
    format: "geojson",
  },
  {
    id: "high_mes_tower",
    label: "High Mes Tower",
    objectKey: "gis/High Mes Tower.geojson",
    format: "geojson",
  },
  {
    id: "inlet",
    label: "Inlet",
    objectKey: "gis/Inlet.geojson",
    format: "geojson",
  },
  {
    id: "zona_drainase",
    label: "Zona Drainase",
    objectKey: "gis/Zona Drainase.geojson",
    format: "geojson",
  },
  {
    id: "jalan_inspeksi",
    label: "Jalan Inspeksi",
    objectKey: "gis/Jalan Inspeksi.geojson",
    format: "geojson",
  },
  {
    id: "jalan_kota_garis",
    label: "Jalan Kota (Garis)",
    objectKey: "gis/Jalan Kota (Garis).geojson ",
    format: "geojson",
  },  
  {
    id: "jalan_kota_poligon",
    label: "Jalan Kota (Poligon)",
    objectKey: "gis/Jalan Kota (Poligon).geojson",
    format: "geojson",
  },  
  {
    id: "jalan_lingkungan",
    label: "Jalan Lingkungan",
    objectKey: "gis/Jalan Lingkungan.geojson",
    format: "geojson",
  },
    {
    id: "jalan_kampung",
    label: "Jalan Kampung",
    objectKey: "gis/Jalan Kampung.geojson",
    format: "geojson",
  },    
  {
    id: "jalur_halte_trans",
    label: "Jalur Halte Trans",
    objectKey: "gis/Jalur Halte Trans.geojson",
    format: "geojson",
  },
  {
    id: "jalur_pemandu",
    label: "Jalur Pemandu",
    objectKey: "gis/Jalur Pemandu.geojson",
    format: "geojson",
  },
  {
    id: "jaringan_kabel_listrik_tegangan_menengah",
    label: "Jaringan Kabel Listrik Tegangan Menengah",
    objectKey: "gis/Jaringan Kabel Listrik Tegangan Menengah.geojson",
    format: "geojson",
  },
  {
    id: "jaringan_kabel_listrik_tegangan_rendah",
    label: "Jaringan Kabel Listrik Tegangan Rendah",
    objectKey: "gis/Jaringan Kabel Listrik Tegangan Rendah.geojson",
    format: "geojson",
  },
  {
    id: "jaringan_pdam",
    label: "Jaringan PDAM",
    objectKey: "gis/Jaringan PDAM.geojson",
    format: "geojson",
  },
  {
    id: "jembatan",
    label: "Jembatan",
    objectKey: "gis/Jembatan.geojson",
    format: "geojson",
  },
  {
    id: "kabel_fiber_optik",
    label: "Kabel Fiber Optik",
    objectKey: "gis/Kabel Fiber Optik.geojson",
    format: "geojson",
  },
  {
    id: "kamera_pengawas",
    label: "Kamera Pengawas",
    objectKey: "gis/Kamera Pengawas.geojson",
    format: "geojson",
  },
  {
    id: "kawasan_kumuh",
    label: "Kawasan Kumuh",
    objectKey: "gis/Kawasan Kumuh.geojson",
    format: "geojson",
  },
  {
    id: "lampu_jalan",
    label: "Lampu Jalan",
    objectKey: "gis/Lampu Jalan.geojson",
    format: "geojson",
  },
  {
    id: "lampu_lalu_lintas",
    label: "Lampu Lalu Lintas",
    objectKey: "gis/Lampu Lalu Lintas.geojson",
    format: "geojson",
  },
  {
    id: "manhole_drainase",
    label: "Manhole Drainase",
    objectKey: "gis/Manhole Drainase.geojson",
    format: "geojson",
  },
  {
    id: "manhole_fiber_optik",
    label: "Manhole Fiber Optik",
    objectKey: "gis/Manhole Fiber Optik.geojson",
    format: "geojson",
  },
  {
    id: "manhole_saluran_air_limbah",
    label: "Manhole Saluran Air Limbah",
    objectKey: "gis/Manhole Saluran Air Limbah.geojson",
    format: "geojson",
  },
  {
    id: "papan_tanah_negara",
    label: "Papan Tanah Negara",
    objectKey: "gis/Papan Tanah Negara.geojson",
    format: "geojson",
  },
  {
    id: "pembangunan_gedung",
    label: "Pembangunan Gedung",
    objectKey: "gis/Pembangunan Gedung.geojson",
    format: "geojson",
  },
  {
    id: "pipa_glontor",
    label: "Pipa Glontor",
    objectKey: "gis/Pipa Glontor.geojson",
    format: "geojson",
  },
  {
    id: "pipa_induk",
    label: "Pipa Induk",
    objectKey: "gis/Pipa Induk.geojson",
    format: "geojson",
  },
  {
    id: "pipa_lateral",
    label: "Pipa Lateral",
    objectKey: "gis/Pipa Lateral.geojson",
    format: "geojson",
  },
  {
    id: "rambu_lalu_lintas",
    label: "Rambu Lalu Lintas",
    objectKey: "gis/Rambu Lalu Lintas.geojson",
    format: "geojson",
  },
  {
    id: "reklame",
    label: "Reklame",
    objectKey: "gis/Reklame.geojson",
    format: "geojson",
  },
  {
    id: "rumah_kabel",
    label: "Rumah Kabel",
    objectKey: "gis/Rumah Kabel.geojson",
    format: "geojson",
  },
  {
    id: "rumija",
    label: "Rumija",
    objectKey: "gis/Rumija.geojson",
    format: "geojson",
  },
  {
    id: "saluran_air_hujan",
    label: "Saluran Air Hujan",
    objectKey: "gis/Saluran Air Hujan.geojson",
    format: "geojson",
  },
  {
    id: "sumur_resapan",
    label: "Sumur Resapan",
    objectKey: "gis/Sumur Resapan.geojson",
    format: "geojson",
  },
  {
    id: "tiang_fiber_optik",
    label: "Tiang Fiber Optik",
    objectKey: "gis/Tiang Fiber Optik.geojson",
    format: "geojson",
  },
  {
    id: "tiang_listrik",
    label: "Tiang Listrik",
    objectKey: "gis/Tiang Listrik.geojson",
    format: "geojson",
  },
  {
    id: "titik_bench_mark",
    label: "Titik Bench Mark",
    objectKey: "gis/Titik Bench Mark.geojson",
    format: "geojson",
  },
  {
    id: "titik_halte",
    label: "Titik Halte",
    objectKey: "gis/Titik Halte.geojson",
    format: "geojson",
  },
  {
    id: "titik_talud_sungai",
    label: "Titik Talud Sungai",
    objectKey: "gis/Titik_Talud_Sungai.geojson",
    format: "geojson",
  },
  {
    id: "trafo_listrik",
    label: "Trafo Listrik",
    objectKey: "gis/Trafo Listrik.geojson",
    format: "geojson",
  },
  {
    id: "trotoar",
    label: "Trotoar",
    objectKey: "gis/Trotoar.geojson",
    format: "geojson",
  },
  {
    id: "talud_code",
    label: "Talud Code",
    objectKey: "gis/talud_code.geojson",
    format: "geojson",
  },
  
  // ==========================================
  // RDTR - RENCANA POLA RUANG
  // ==========================================
  {
    id: "rdtr_badan_air",
    label: "Badan Air",
    objectKey: "gis/RDTR/Badan Air.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_badan_jalan",
    label: "Badan Jalan",
    objectKey: "gis/RDTR/Badan Jalan.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_cagar_budaya",
    label: "Cagar Budaya",
    objectKey: "gis/RDTR/Cagar Budaya.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_campuran_intensitas_menengah_sedang",
    label: "Campuran Intensitas Menengah/Sedang",
    objectKey: "gis/RDTR/Campuran Intensitas Menengah_Sedang.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_campuran_intensitas_tinggi",
    label: "Campuran Intensitas Tinggi",
    objectKey: "gis/RDTR/Campuran Intensitas Tinggi.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_jalur_hijau",
    label: "Jalur Hijau",
    objectKey: "gis/RDTR/Jalur Hijau.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_pemakaman",
    label: "Pemakaman",
    objectKey: "gis/RDTR/Pemakaman.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_perdagangan_jasa_skala_kota",
    label: "Perdagangan dan Jasa Skala Kota",
    objectKey: "gis/RDTR/Perdagangan dan Jasa Skala Kota.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_perdagangan_jasa_skala_wp",
    label: "Perdagangan dan Jasa Skala WP",
    objectKey: "gis/RDTR/Perdagangan dan Jasa Skala WP.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_perkantoran",
    label: "Perkantoran",
    objectKey: "gis/RDTR/Perkantoran.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_perlindungan_setempat",
    label: "Perlindungan Setempat",
    objectKey: "gis/RDTR/Perlindungan Setempat.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_pertahanan_keamanan",
    label: "Pertahanan dan Keamanan",
    objectKey: "gis/RDTR/Pertahanan dan Keamanan.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_perumahan_kepadatan_sedang",
    label: "Perumahan Kepadatan Sedang",
    objectKey: "gis/RDTR/Perumahan Kepadatan Sedang.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_perumahan_kepadatan_tinggi",
    label: "Perumahan Kepadatan Tinggi",
    objectKey: "gis/RDTR/Perumahan Kepadatan Tinggi.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_ruang_terbuka_non_hijau",
    label: "Ruang Terbuka Non Hijau",
    objectKey: "gis/RDTR/Ruang Terbuka Non Hijau.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_spu_skala_kecamatan",
    label: "SPU Skala Kecamatan",
    objectKey: "gis/RDTR/SPU Skala Kecamatan.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_spu_skala_kelurahan",
    label: "SPU Skala Kelurahan",
    objectKey: "gis/RDTR/SPU Skala Kelurahan.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_spu_skala_kota",
    label: "SPU Skala Kota",
    objectKey: "gis/RDTR/SPU Skala Kota.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_taman_kecamatan",
    label: "Taman Kecamatan",
    objectKey: "gis/RDTR/Taman Kecamatan.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_taman_kelurahan",
    label: "Taman Kelurahan",
    objectKey: "gis/RDTR/Taman Kelurahan.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_taman_kota",
    label: "Taman Kota",
    objectKey: "gis/RDTR/Taman Kota.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_taman_rw",
    label: "Taman RW",
    objectKey: "gis/RDTR/Taman RW.geojson",
    format: "geojson",
  },
  {
    id: "rdtr_transportasi",
    label: "Transportasi",
    objectKey: "gis/RDTR/Transportasi.geojson",
    format: "geojson",
  },
  {
    id: "laka_2023",
    label: "Laka Lantas 2023",
    objectKey: "gis/Kecelakaan/Laka 2023.geojson",
    format: "geojson",
  },
  {
    id: "laka_2024",
    label: "Laka Lantas 2024",
    objectKey: "gis/Kecelakaan/Laka 2024.geojson",
    format: "geojson",
  },
  {
    id: "laka_2025",
    label: "Laka Lantas 2025",
    objectKey: "gis/Kecelakaan/Laka 2025.geojson",
    format: "geojson",
  },
  {
    id: "udara_2019",
    label: "Kualitas Udara Ambien 2019",
    objectKey: "gis/Kualitas Udara/Kualitas Udara Ambien 2019.geojson",
    format: "geojson",
  },
  {
    id: "udara_2020",
    label: "Kualitas Udara Ambien 2020",
    objectKey: "gis/Kualitas Udara/Kualitas Udara Ambien 2020.geojson",
    format: "geojson",
  },
  {
    id: "udara_2021",
    label: "Kualitas Udara Ambien 2021",
    objectKey: "gis/Kualitas Udara/Kualitas Udara Ambien 2021.geojson",
    format: "geojson",
  },
    {
    id: "udara_2022",
    label: "Kualitas Udara Ambien 2022",
    objectKey: "gis/Kualitas Udara/Kualitas Udara Ambien 2022.geojson",
    format: "geojson",
  },
  {
    id: "udara_2023",
    label: "Kualitas Udara Ambien 2023",
    objectKey: "gis/Kualitas Udara/Kualitas Udara Ambien 2023.geojson",
    format: "geojson",
  },
  {
    id: "udara_2024",
    label: "Kualitas Udara Ambien 2024",
    objectKey: "gis/Kualitas Udara/Kualitas Udara Ambien 2024.geojson",
    format: "geojson",
  },
  {
    id: "so2",
    label: "Kualitas Udara SO₂ Tahun 2024",
    objectKey: "gis/SO2_IDW_2024_Clip.tif",
    format: "tif",
  },
  {
    id: "no2",
    label: "Kualitas Udara NO₂ Tahun 2024",
    objectKey: "gis/NO2_IDW_2024_Clip.tif",
    format: "tif",
  },
  {
    id: "geologi",
    label: "Geologi",
    objectKey: "gis/Geologi.geojson",
    format: "geojson",
  },
  {
    id: "das",
    label: "Batas DAS KLHK",
    objectKey: "gis/Batas DAS KLHK.geojson",
    format: "geojson",
  },
  {
    id: "jaringan_persampahan",
    label: "Jaringan Persampahan",
    objectKey: "gis/Jaringan Persampahan.geojson",
    format: "geojson",
  },
  {
    id: "bank_sampah",
    label: "Sebaran Bank Sampah",
    objectKey: "gis/Sebaran Bank Sampah.geojson",
    format: "geojson",
  },
    {
    id: "mataair",
    label: "Status Mutu Mata Air",
    objectKey: "gis/Status Mutu Mata Air .geojson",
    format: "geojson",
  },
  {
    id: "sungai_embung",
    label: "Status Mutu Sungai dan Embung",
    objectKey: "gis/Status Mutu Sungai dan Embung.geojson",
    format: "geojson",
  },


];

export function getPublicR2ObjectUrl(objectKey: string) {
  const base = process.env.NEXT_PUBLIC_R2_BASE_URL;

  if (!base) return null;

  return `${base.replace(/\/$/, "")}/${objectKey
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
