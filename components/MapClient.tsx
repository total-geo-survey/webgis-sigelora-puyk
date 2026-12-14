
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Crosshair,
  Maximize,
  Layers,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Plus,
  Minus,
  LocateFixed,
  RefreshCw,
} from "lucide-react";
import type * as Leaflet from "leaflet";

import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";

type LayerItem = {
  id: string;
  label: string;
  color?: string;
};

type LayerGroup = {
  title: string;
  items: LayerItem[];
};

type BasemapType = "osm" | "ortho" | "satellite";

const groups: LayerGroup[] = [
  {
    title: "Jaringan Jalan",
    items: [
      { id: "roads_eval", label: "Ruas Jalan Evaluasi", color: "#f5c400" },
      { id: "roads_city", label: "Jalan Kota", color: "#f59e0b" },
      { id: "roads_local", label: "Jalan Lingkungan", color: "#d97706" },
      { id: "roads_other", label: "Jaringan Lainnya", color: "#b45309" },
    ],
  },
  {
    title: "Batas Administrasi",
    items: [
      { id: "district", label: "Batas Kecamatan", color: "#ffffff" },
      { id: "village", label: "Batas Kelurahan", color: "#a3e635" },
    ],
  },
  {
    title: "Komponen Lingkungan",
    items: [
      { id: "survey", label: "Titik Survei", color: "#16a34a" },
      { id: "air_quality", label: "Kualitas Udara", color: "#38bdf8" },
      { id: "water_quality", label: "Kualitas Air", color: "#0ea5e9" },
      { id: "noise", label: "Kebisingan", color: "#a855f7" },
      { id: "vegetation", label: "Vegetasi", color: "#65a30d" },
      { id: "landuse", label: "Penggunaan Lahan", color: "#d6b779" },
    ],
  },
  {
    title: "Sarana Prasarana",
    items: [
      { id: "drainage", label: "Drainase", color: "#38bdf8" },
      { id: "street_light", label: "Lampu Jalan", color: "#facc15" },
    ],
  },
  {
    title: "Data Pendukung",
    items: [
      { id: "building", label: "Bangunan", color: "#c08457" },
      { id: "ortho", label: "Ortofoto", color: "#86a873" },
    ],
  },
];

const initialEnabled: Record<string, boolean> = {
  roads_eval: true,
  district: true,
  survey: true,
};

const basemapOptions: { id: BasemapType; label: string }[] = [
  { id: "osm", label: "OSM" },
  { id: "ortho", label: "Ortofoto" },
  { id: "satellite", label: "Satelit" },
];

export default function MapClient() {
  const mapRef = useRef<Leaflet.Map | null>(null);
  const baseLayersRef = useRef<Record<string, Leaflet.Layer>>({});
  const dataLayersRef = useRef<Record<string, Leaflet.Layer>>({});

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openGroups, setOpenGroups] = useState<string[]>([
    "Jaringan Jalan",
    "Batas Administrasi",
    "Komponen Lingkungan",
  ]);
  const [enabled, setEnabled] =
    useState<Record<string, boolean>>(initialEnabled);
  const [basemap, setBasemap] = useState<BasemapType>("osm");
  const [layerSearch, setLayerSearch] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [basemapMessage, setBasemapMessage] = useState("");

  useEffect(() => {
    let alive = true;
    let map: Leaflet.Map | null = null;

    const initializeMap = async () => {
      try {
        const [L, maplibreAdapter, maplibre] = await Promise.all([
          import("leaflet"),
          import("@maplibre/maplibre-gl-leaflet"),
          import("maplibre-gl"),
        ]);

        if (!alive) return;

        maplibre.setWorkerUrl(
          new URL(
            "maplibre-gl/dist/maplibre-gl-worker.mjs",
            import.meta.url
          ).toString()
        );

        const el = document.getElementById("sigelora-map");
        if (!el || mapRef.current) return;

        map = L.map(el, {
          zoomControl: false,
          minZoom: 1,
          maxZoom: 19,
          maxBounds: [
            [180, -Infinity],
            [-180, Infinity],
          ],
          maxBoundsViscosity: 1,
        }).setView([-7.7972, 110.3688], 13);

        mapRef.current = map;

        const osm = maplibreAdapter.maplibreGL({
          style: "https://tiles.openfreemap.org/styles/liberty",
          maxZoom: 19,
        });

        const satellite = L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 19,
            attribution: "Tiles © Esri",
          }
        );

        const orthoUrl = process.env.NEXT_PUBLIC_ORTHO_TILE_URL;

        const ortho = orthoUrl
          ? L.tileLayer("https://web-pupr.s3.ap-southeast-2.amazonaws.com/ortho2/%7Bz%7D/%7Bx%7D/%7By%7D.png", {
              maxZoom: 22,
              attribution: "Ortofoto Kota Yogyakarta",
            })
          : null;

        baseLayersRef.current = {
          osm,
          satellite,
          ...(ortho ? { ortho } : {}),
        };

        osm.addTo(map);

        const base = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(
          /\/$/,
          ""
        );

        const roadsFile =
          process.env.NEXT_PUBLIC_ROADS_GEOJSON ||
          "ruas_jalan_evaluasi.geojson";

        const boundaryFile =
          process.env.NEXT_PUBLIC_BOUNDARY_GEOJSON ||
          "batas_kota.geojson";

        const loadGeoJson = async (
          id: string,
          url: string,
          style: Leaflet.PathOptions
        ) => {
          try {
            const response = await fetch(url);

            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }

            const geojson = await response.json();

            if (!alive || !map) return;

            const layer = L.geoJSON(geojson, {
              style: () => style,
            });

            dataLayersRef.current[id] = layer;

            if (initialEnabled[id]) {
              layer.addTo(map);
            }
          } catch (error) {
            console.warn(`Layer ${id} belum dapat dimuat:`, error);
          }
        };

        if (base) {
          await Promise.all([
            loadGeoJson(
              "roads_eval",
              `${base}/${roadsFile}`,
              {
                color: "#f5c400",
                weight: 4,
                opacity: 0.95,
              }
            ),
            loadGeoJson(
              "district",
              `${base}/${boundaryFile}`,
              {
                color: "#ffffff",
                weight: 3,
                fillOpacity: 0,
              }
            ),
          ]);
        }

        if (alive) {
          setMapReady(true);
        }
      } catch (error) {
        console.error("Gagal menginisialisasi peta:", error);
      }
    };

    initializeMap();

    return () => {
      alive = false;
      map?.remove();
      mapRef.current = null;
      baseLayersRef.current = {};
      dataLayersRef.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const baseLayers = baseLayersRef.current;

    if (!map || !mapReady) return;

    Object.values(baseLayers).forEach((layer) => {
      if (map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    });

    const selectedLayer = baseLayers[basemap];

    if (selectedLayer) {
      selectedLayer.addTo(map);
    }

    if (basemap === "ortho" && !selectedLayer) {
      setBasemapMessage(
        "Ortofoto belum disambungkan ke Cloudflare R2."
      );
    } else {
      setBasemapMessage("");
    }
  }, [basemap, mapReady]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    Object.entries(dataLayersRef.current).forEach(([id, layer]) => {
      if (enabled[id] && !map.hasLayer(layer)) {
        layer.addTo(map);
      }

      if (!enabled[id] && map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    });
  }, [enabled, mapReady]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [sidebarOpen]);

  const toggleLayer = (id: string) => {
    setEnabled((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleGroup = (title: string) => {
    setOpenGroups((prev) =>
      prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title]
    );
  };

  const filteredGroups = useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) =>
            item.label.toLowerCase().includes(layerSearch.toLowerCase())
          ),
        }))
        .filter((group) => group.items.length > 0),
    [layerSearch]
  );

  const zoom = (delta: number) => {
    const map = mapRef.current;

    if (!map) return;

    if (delta > 0) {
      map.zoomIn();
    } else {
      map.zoomOut();
    }
  };

  const goToCity = () => {
    mapRef.current?.setView([-7.7972, 110.3688], 13);
  };

  const searchLocation = () => {
    const query = locationSearch.trim();

    if (!query) return;

    const url =
      `https://nominatim.openstreetmap.org/search?format=json&q=` +
      `${encodeURIComponent(query + ", Yogyakarta")}&limit=1`;

    fetch(url)
      .then((response) => response.json())
      .then((items: { lat: string; lon: string }[]) => {
        if (items[0]) {
          mapRef.current?.setView(
            [Number(items[0].lat), Number(items[0].lon)],
            16
          );
        }
      })
      .catch(() => undefined);
  };

  const refreshMap = () => {
    mapRef.current?.invalidateSize();
  };

  const toggleFullscreen = () => {
    const workspace = document.querySelector(".map-workspace");

    if (!document.fullscreenElement) {
      workspace?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  return (
    <section className="map-workspace">
      <div id="sigelora-map" className="leaflet-map" />

      <form
        className="map-search"
        onSubmit={(event) => {
          event.preventDefault();
          searchLocation();
        }}
      >
        <Search size={19} />

        <input
          value={locationSearch}
          onChange={(event) => setLocationSearch(event.target.value)}
          placeholder="Cari lokasi atau ruas jalan..."
          aria-label="Cari lokasi atau ruas jalan"
        />

        <button
          type="button"
          title="Lokasi Kota Yogyakarta"
          onClick={goToCity}
        >
          <Crosshair size={19} />
        </button>
      </form>

      <div className="basemap-switch">
        {basemapOptions.map((option) => (
          <button
            type="button"
            key={option.id}
            className={basemap === option.id ? "selected" : ""}
            onClick={() => setBasemap(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {basemapMessage && (
        <div className="basemap-message">
          {basemapMessage}
        </div>
      )}

      <div className="map-controls">
        <button
          className="fullscreen-control"
          title="Layar penuh"
          type="button"
          onClick={toggleFullscreen}
        >
          <Maximize />
        </button>

        <button
          type="button"
          title="Perbesar"
          onClick={() => zoom(1)}
        >
          <Plus />
        </button>

        <button
          type="button"
          title="Perkecil"
          onClick={() => zoom(-1)}
        >
          <Minus />
        </button>

        <button
          type="button"
          title="Kembali ke Yogyakarta"
          onClick={goToCity}
        >
          <LocateFixed />
        </button>

        <button
          type="button"
          title="Refresh ukuran peta"
          onClick={refreshMap}
        >
          <RefreshCw />
        </button>
      </div>

      <button
        type="button"
        className={
          sidebarOpen
            ? "sidebar-collapse open"
            : "sidebar-collapse"
        }
        onClick={() => setSidebarOpen((value) => !value)}
        title={
          sidebarOpen
            ? "Sembunyikan layer"
            : "Tampilkan layer"
        }
      >
        <ChevronLeft size={19} />
      </button>

      <aside
        className={
          sidebarOpen
            ? "layer-sidebar"
            : "layer-sidebar hidden"
        }
      >
        <div className="sidebar-heading">
          <span>
            <Layers size={22} />
            Layer Data
          </span>
        </div>

        <div className="layer-search">
          <Search size={17} />

          <input
            value={layerSearch}
            onChange={(event) => setLayerSearch(event.target.value)}
            placeholder="Cari layer..."
          />
        </div>

        <div className="layer-groups">
          {filteredGroups.map((group) => {
            const isOpen = openGroups.includes(group.title);

            return (
              <section className="layer-group" key={group.title}>
                <button
                  type="button"
                  className="group-title"
                  onClick={() => toggleGroup(group.title)}
                >
                  {group.title}

                  <span>
                    {isOpen ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="layer-items">
                    {group.items.map((item) => (
                      <div className="layer-item" key={item.id}>
                        <span
                          className="layer-symbol"
                          style={{ background: item.color }}
                        />

                        <span>{item.label}</span>

                        <button
                          type="button"
                          className={
                            enabled[item.id]
                              ? "toggle on"
                              : "toggle"
                          }
                          onClick={() => toggleLayer(item.id)}
                          aria-label={`Tampilkan ${item.label}`}
                          aria-pressed={!!enabled[item.id]}
                        >
                          <i />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </aside>

      <div className="map-legend">
        <strong>LEGENDA PETA</strong>

        <div>
          <i className="legend-line road" />
          Ruas Jalan Evaluasi
        </div>

        <div>
          <i className="legend-line boundary" />
          Batas Administrasi
        </div>

        <div>
          <i className="legend-dot survey" />
          Titik Survei
        </div>
      </div>

      {!mapReady && (
        <div className="map-loading">
          Memuat peta Kota Yogyakarta…
        </div>
      )}
    </section>
  );
}
