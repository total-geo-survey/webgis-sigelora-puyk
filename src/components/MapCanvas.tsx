"use client";

import { GeoJSON, MapContainer, TileLayer, CircleMarker, Popup, Polyline, useMap } from "react-leaflet";
import { useEffect, useMemo, useState } from "react";
import { Maximize, Minus, Navigation, Plus } from "lucide-react";
import type { LatLngExpression, PathOptions } from "leaflet";
import type { FeatureCollection } from "geojson";

type Props = {
  enabledLayers: Record<string, boolean>;
  base: "street" | "satellite" | "hybrid";
};

const center: LatLngExpression = [-7.7972, 110.3688];
const publicR2Base = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.replace(/\/$/, "");

const layerFiles: Record<string, string> = {
  "ruas-jalan-evaluasi": "layers/ruas-jalan-evaluasi.geojson",
  "jalan-kota": "layers/jalan-kota.geojson",
  "jalan-lingkungan": "layers/jalan-lingkungan.geojson",
  "jaringan-lainnya": "layers/jaringan-lainnya.geojson",
  "batas-kecamatan": "layers/batas-kecamatan.geojson",
  "batas-kelurahan": "layers/batas-kelurahan.geojson",
  "titik-survei": "layers/titik-survei.geojson",
  "kualitas-udara": "layers/kualitas-udara.geojson",
  "kualitas-air": "layers/kualitas-air.geojson",
  "kebisingan": "layers/kebisingan.geojson",
  "vegetasi": "layers/vegetasi.geojson",
  "penggunaan-lahan": "layers/penggunaan-lahan.geojson",
  "fasilitas-umum": "layers/fasilitas-umum.geojson",
  "drainase": "layers/drainase.geojson",
  "penerangan-jalan": "layers/penerangan-jalan.geojson",
  "ortofoto": "layers/ortofoto.geojson",
  "tutupan-lahan": "layers/tutupan-lahan.geojson"
};

const layerStyles: Record<string, PathOptions> = {
  "ruas-jalan-evaluasi": { color: "#f4d000", weight: 5, opacity: 0.95 },
  "jalan-kota": { color: "#ff8b24", weight: 3, opacity: 0.95 },
  "jalan-lingkungan": { color: "#fff2a6", weight: 2, opacity: 0.9 },
  "jaringan-lainnya": { color: "#d7a66a", weight: 2, opacity: 0.9 },
  "batas-kecamatan": { color: "#f8fff4", weight: 2, opacity: 0.9, fillOpacity: 0 },
  "batas-kelurahan": { color: "#e5e7eb", weight: 1, opacity: 0.8, fillOpacity: 0 },
  "penggunaan-lahan": { color: "#8dbb79", weight: 1, fillColor: "#8dbb79", fillOpacity: 0.35 },
  "tutupan-lahan": { color: "#8dbb79", weight: 1, fillColor: "#8dbb79", fillOpacity: 0.35 }
};

function MapControls() {
  const map = useMap();
  return (
    <div className="map-controls">
      <button onClick={() => map.zoomIn()} aria-label="Perbesar"><Plus size={21} /></button>
      <button onClick={() => map.zoomOut()} aria-label="Perkecil"><Minus size={21} /></button>
      <button onClick={() => map.locate({ setView: true, maxZoom: 16 })} aria-label="Lokasi saya"><Navigation size={19} /></button>
      <button onClick={() => {
        const target = document.querySelector(".map-stage");
        if (target && !document.fullscreenElement) void target.requestFullscreen();
        else if (document.fullscreenElement) void document.exitFullscreen();
      }} aria-label="Layar penuh"><Maximize size={19} /></button>
    </div>
  );
}

function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 250);
    return () => window.clearTimeout(timer);
  }, [map]);
  return null;
}

export default function MapCanvas({ enabledLayers, base }: Props) {
  const [geojsonByLayer, setGeojsonByLayer] = useState<Record<string, FeatureCollection>>({});

  const activeR2Layers = useMemo(
    () => Object.keys(enabledLayers).filter(id => enabledLayers[id] && layerFiles[id]),
    [enabledLayers]
  );

  useEffect(() => {
    if (!publicR2Base) return;
    let cancelled = false;

    async function loadLayers() {
      for (const id of activeR2Layers) {
        if (geojsonByLayer[id]) continue;
        try {
          const url = `${publicR2Base}/${layerFiles[id].split("/").map(encodeURIComponent).join("/")}`;
          const response = await fetch(url);
          if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
          const data = (await response.json()) as FeatureCollection;
          if (!cancelled) {
            setGeojsonByLayer(current => ({ ...current, [id]: data }));
          }
        } catch (error) {
          if (!cancelled) {
            console.error(`Gagal memuat layer ${id} dari R2`, error);
          }
        }
      }
    }

    void loadLayers();
    return () => { cancelled = true; };
  }, [activeR2Layers, geojsonByLayer]);

  const satellite = base !== "street";

  return (
    <MapContainer center={center} zoom={13} zoomControl={false} scrollWheelZoom className="leaflet-map">
      {base === "street" && <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />}
      {satellite && <TileLayer attribution="Tiles &copy; Esri" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />}
      {base === "hybrid" && <TileLayer attribution="Labels &copy; Esri" url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" opacity={0.9} />}
      <MapResizer />
      <MapControls />

      {publicR2Base && activeR2Layers.map(id => geojsonByLayer[id] ? (
        <GeoJSON key={id} data={geojsonByLayer[id]} style={() => layerStyles[id] ?? { color: "#24a35a", weight: 2, fillOpacity: 0.25 }} />
      ) : null)}

      {!publicR2Base && enabledLayers["ruas-jalan-evaluasi"] && (
        <Polyline positions={[
          [-7.785, 110.355], [-7.789, 110.362], [-7.795, 110.368], [-7.801, 110.374], [-7.807, 110.379]
        ] as LatLngExpression[]} pathOptions={{ color: "#f5d400", weight: 5, opacity: 0.95 }} />
      )}
      {!publicR2Base && enabledLayers["titik-survei"] && <>
        <CircleMarker center={[-7.791, 110.365]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: "#16a34a", fillOpacity: 1 }}><Popup>Titik Survei Lingkungan (contoh)</Popup></CircleMarker>
        <CircleMarker center={[-7.803, 110.372]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: "#16a34a", fillOpacity: 1 }}><Popup>Titik Survei Lingkungan (contoh)</Popup></CircleMarker>
      </>}
      {!publicR2Base && enabledLayers["kualitas-air"] && <CircleMarker center={[-7.797, 110.379]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: "#0ea5e9", fillOpacity: 1 }}><Popup>Kualitas Air (contoh)</Popup></CircleMarker>}
      {!publicR2Base && enabledLayers["kualitas-udara"] && <CircleMarker center={[-7.805, 110.356]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: "#a855f7", fillOpacity: 1 }}><Popup>Kualitas Udara (contoh)</Popup></CircleMarker>}
      {!publicR2Base && enabledLayers["fasilitas-umum"] && <CircleMarker center={[-7.786, 110.377]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: "#f97316", fillOpacity: 1 }}><Popup>Fasilitas Umum (contoh)</Popup></CircleMarker>}
    </MapContainer>
  );
}
