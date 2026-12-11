"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search, LocateFixed,
  Filter, Layers3, Map as MapIcon, ClipboardList, Waves, Recycle, FileText,
  Leaf, Droplets, Wind, Building2
} from "lucide-react";
import Header from "@/components/Header";

const MapCanvas = dynamic(() => import("@/components/MapCanvas"), {
  ssr: false,
  loading: () => <div className="map-loading">Memuat peta SIGELORA...</div>
});

type LayerItem = { id: string; label: string; enabled?: boolean };
type LayerGroup = { id: string; title: string; items: LayerItem[] };

const groups: LayerGroup[] = [
  { id: "jalan", title: "Jaringan Jalan", items: [
    { id: "ruas-jalan-evaluasi", label: "Ruas Jalan Evaluasi", enabled: true },
    { id: "jalan-kota", label: "Jalan Kota" },
    { id: "jalan-lingkungan", label: "Jalan Lingkungan" },
    { id: "jaringan-lainnya", label: "Jaringan Lainnya" }
  ]},
  { id: "administrasi", title: "Batas Administrasi", items: [
    { id: "batas-kecamatan", label: "Batas Kecamatan", enabled: true },
    { id: "batas-kelurahan", label: "Batas Kelurahan" }
  ]},
  { id: "lingkungan", title: "Komponen Lingkungan", items: [
    { id: "titik-survei", label: "Titik Survei", enabled: true },
    { id: "kualitas-udara", label: "Kualitas Udara" },
    { id: "kualitas-air", label: "Kualitas Air" },
    { id: "kebisingan", label: "Kebisingan" },
    { id: "vegetasi", label: "Vegetasi" },
    { id: "penggunaan-lahan", label: "Penggunaan Lahan" }
  ]},
  { id: "sarana", title: "Sarana Prasarana", items: [
    { id: "fasilitas-umum", label: "Fasilitas Umum" },
    { id: "drainase", label: "Drainase" },
    { id: "penerangan-jalan", label: "Penerangan Jalan" }
  ]},
  { id: "pendukung", title: "Data Pendukung", items: [
    { id: "ortofoto", label: "Ortofoto" },
    { id: "tutupan-lahan", label: "Tutupan Lahan" }
  ]}
];

const nav = [
  { label: "Peta", Icon: MapIcon, active: true },
  { label: "Inventarisasi", Icon: ClipboardList },
  { label: "Survei Lingkungan", Icon: Waves },
  { label: "Evaluasi", Icon: Recycle },
  { label: "Pelaporan", Icon: FileText }
];

export default function MapWorkspace() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expanded, setExpanded] = useState<string[]>(["jalan", "administrasi", "lingkungan"]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(groups.flatMap(g => g.items.map(i => [i.id, Boolean(i.enabled)])))
  );
  const [layerSearch, setLayerSearch] = useState("");
  const [mapSearch, setMapSearch] = useState("");
  const [base, setBase] = useState<"street" | "satellite" | "hybrid">("hybrid");
  const [legendOpen, setLegendOpen] = useState(true);

  const visibleGroups = useMemo(() => groups.map(group => ({
    ...group,
    items: group.items.filter(item => item.label.toLowerCase().includes(layerSearch.toLowerCase()))
  })).filter(group => group.items.length > 0 || group.title.toLowerCase().includes(layerSearch.toLowerCase())), [query]);

  const toggleGroup = (id: string) => setExpanded(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  const toggleLayer = (id: string) => setEnabled(current => ({ ...current, [id]: !current[id] }));

  return (
    <main className="map-page">
      <Header />
      <div className="map-shell">
        <aside className="left-rail">
          {nav.map(({ label, Icon, active }) => (
            <Link href={label === "Peta" ? "/peta" : "#"} className={`rail-item ${active ? "active" : ""}`} key={label}>
              <Icon size={24} /><span>{label}</span>
            </Link>
          ))}
          <div className="rail-leaves"><Leaf size={58} /><Leaf size={36} /></div>
        </aside>

        <section className={`layer-drawer ${sidebarOpen ? "is-open" : "is-closed"}`} aria-label="Panel layer data">
          {sidebarOpen && (
            <div className="layer-panel">
              <div className="panel-heading"><span><Layers3 size={22} /> Layer Data</span><button onClick={() => setSidebarOpen(false)} aria-label="Sembunyikan panel"><ChevronLeft size={20} /></button></div>
              <div className="layer-search"><Search size={17} /><input value={layerSearch} onChange={e => setLayerSearch(e.target.value)} placeholder="Cari layer..." /><button aria-label="Filter layer"><Filter size={17} /></button></div>
              <div className="layer-groups">
                {visibleGroups.map(group => {
                  const isExpanded = expanded.includes(group.id);
                  return <section className="layer-group" key={group.id}>
                    <button className="group-title" onClick={() => toggleGroup(group.id)}>
                      <span>{group.title}</span>{isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    {isExpanded && <div className="group-items">
                      {group.items.map(item => <div className="layer-row" key={item.id}>
                        <span className="layer-node" />
                        <span className="layer-label">{item.label}</span>
                        <button className={`switch ${enabled[item.id] ? "on" : ""}`} onClick={() => toggleLayer(item.id)} aria-label={`${enabled[item.id] ? "Matikan" : "Aktifkan"} ${item.label}`} aria-pressed={Boolean(enabled[item.id])}><i /></button>
                      </div>)}
                    </div>}
                  </section>;
                })}
              </div>
            </div>
          )}
          {!sidebarOpen && <button className="drawer-handle" onClick={() => setSidebarOpen(true)} aria-label="Tampilkan panel layer"><ChevronRight size={21} /></button>}
        </section>

        <section className="map-stage">
          <MapCanvas enabledLayers={enabled} base={base} />
          <div className="map-search">
            <Search size={20} /><input value={mapSearch} onChange={e => setMapSearch(e.target.value)} placeholder="Cari lokasi atau ruas jalan..." />
            <button aria-label="Gunakan lokasi saya"><LocateFixed size={21} /></button>
          </div>
          <div className="basemap-switch" role="group" aria-label="Pilih peta dasar">
            {(["street", "satellite", "hybrid"] as const).map(value => <button key={value} onClick={() => setBase(value)} className={base === value ? "selected" : ""}>{value === "street" ? "Peta" : value === "satellite" ? "Satelit" : "Hybrid"}</button>)}
          </div>
          <div className="map-scale"><span>0</span><span>1</span><span>2 km</span><i /></div>
          <div className={`legend ${legendOpen ? "" : "collapsed"}`}>
            <button className="legend-head" onClick={() => setLegendOpen(!legendOpen)}><span><Layers3 size={19} /> Legenda</span>{legendOpen ? <ChevronDown size={17} /> : <ChevronUp size={17} />}</button>
            {legendOpen && <div className="legend-items">
              <div><i className="legend-line road" />Jaringan Jalan</div>
              <div><i className="legend-boundary city" />Batas Administrasi Kota</div>
              <div><i className="legend-boundary district" />Batas Administrasi Kecamatan</div>
              <div><i className="legend-dot green"><Leaf size={12} /></i>Titik Survei Lingkungan</div>
              <div><i className="legend-dot blue"><Droplets size={12} /></i>Kualitas Air</div>
              <div><i className="legend-dot purple"><Wind size={12} /></i>Kualitas Udara</div>
              <div><i className="legend-dot orange"><Building2 size={12} /></i>Fasilitas Umum</div>
            </div>}
          </div>
          <div className="map-attribution">SIGELORA · Data geospasial DELH Jalan Kota Yogyakarta</div>
        </section>
      </div>
    </main>
  );
}
