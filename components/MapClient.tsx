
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
import type { FeatureCollection } from "geojson";
import { r2LayerAssets, getPublicR2ObjectUrl } from "../app/lib/data";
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

type UploadedLayer = {
  id: string;
  label: string;
  objectKey: string;
  format: "geojson";
  lastModified: string | null;
  size: number;
};

type BasemapType = "osm" | "ortho" | "satellite";

const layerGroups: { title: string; ids: string[] }[] = [
  {
    title: "Bangunan",
    ids: ["kawasan_kumuh", "pembangunan_gedung"],
  },
  {
    title: "Atribut Jalan",
    ids: [
      "cermin_jalan",
      "high_mes_tower",
      "kamera_pengawas",
      "lampu_jalan",
      "lampu_lalu_lintas",
      "rambu_lalu_lintas",
    ],
  },
  {
    title: "Halte",
    ids: ["titik_halte", "jalur_halte_trans"],
  },
  {
    title: "Infrastruktur Pendukung",
    ids: ["hidran", "papan_tanah_negara", "rantai_pasok", "reklame", "titik_bench_mark"],
  },
  {
    title: "Jaringan Drainase",
    ids: ["inlet", "manhole_drainase", "saluran_air_hujan", "sumur_resapan", "zona_drainase"],
  },
  {
    title: "Jaringan Fiber Optik",
    ids: [
      "kabel_fiber_optik",
      "manhole_fiber_optik",
      "tiang_fiber_optik",
    ],
  },
  {
    title: "Jaringan IPAL",
    ids: [
      "manhole_saluran_air_limbah",
      "pipa_glontor",
      "pipa_induk",
      "pipa_lateral",
    ],
  },
  {
    title: "Jaringan Jalan",
    ids: ["jalan_kampung", "jalan_kota", "jalan_lingkungan", "jalan_inspeksi", "jalur_pemandu", "jembatan", "rumija", "trotoar"],
  },
  {
    title: "Jaringan Listrik",
    ids: [
      "jaringan_kabel_listrik_tegangan_menengah",
      "jaringan_kabel_listrik_tegangan_rendah",
      "rumah_kabel",
      "trafo_listrik",
      "tiang_listrik",
    ],
  },
  {
    title: "Jaringan PDAM",
    ids: ["jaringan_pdam"],
  },
  {
    title: "Sungai",
    ids: ["titik_talud_sungai", "talud_code"],
  },
  {
    title: "Batas Administrasi",
    ids: [
      "batas_administrasi_kampung",
      "batas_administrasi_kelurahan",
      "batas_administrasi_kemantren",
      "batas_administrasi_kota",
      "batas_administrasi_rw",
    ],
  },
];

const groups: LayerGroup[] = layerGroups.map((group) => ({
  title: group.title,
  items: group.ids.flatMap((id): LayerItem[] => {
    const asset = r2LayerAssets.find((item) => item.id === id);

    if (!asset) return [];

    return [
      {
        id: asset.id,
        label: asset.label,
        color: "#16A085",
      },
    ];
  }),
}));

const initialEnabled: Record<string, boolean> = {};

const basemapOptions: { id: BasemapType; label: string }[] = [
  { id: "osm", label: "OSM" },
  { id: "ortho", label: "Ortofoto" },
  { id: "satellite", label: "Satelit" },
];

const ORTHO_MIN_ZOOM = 18;

const layerColors: Record<string, string> = {
  batas_administrasi_kota: "#E6FF00",
  batas_administrasi_kemantren: "#00D4FF",
  batas_administrasi_kelurahan: "#FFB000",
  batas_administrasi_kampung: "#FF65C3",
  batas_administrasi_rw: "#FFFFFF",
  jaringan_pdam: "#168BFF",
  saluran_air_hujan: "#00B7FF",
  manhole_drainase: "#FF8A00",
  inlet: "#00E0C6",
  jalan_inspeksi: "#FFD43B",
  trotoar: "#F472B6",
  rumija: "#A78BFA",
  titik_talud_sungai: "#00C2A8",
  talud_code: "#38BDF8",
};

const getLayerColor = (id: string) => layerColors[id] || "#16A085";

type LegendGeometry = "point" | "line" | "polygon";

const getGeometryType = (geojson: FeatureCollection): LegendGeometry => {
  const geometry = geojson.features.find(
    (feature) => feature.geometry !== null
  )?.geometry?.type;

  if (geometry === "Point" || geometry === "MultiPoint") return "point";
  if (geometry === "LineString" || geometry === "MultiLineString") return "line";

  return "polygon";
};

const escapePopupHTML = (value: unknown) =>
  String(value ?? "-").replace(/[&<>\"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '\"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });

const formatAttributeValue = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const createPopupContent = (
  properties: Record<string, unknown> | null | undefined,
  layerLabel: string
) => {
  const entries = Object.entries(properties || {});
  const rows = entries.length
    ? entries.map(([key, value]) => `
        <div class="sigelora-popup__row">
          <span class="sigelora-popup__key">${escapePopupHTML(key.replace(/_/g, " "))}</span>
          <strong class="sigelora-popup__value">${escapePopupHTML(formatAttributeValue(value))}</strong>
        </div>
      `).join("")
    : '<div class="sigelora-popup__empty">Tidak ada atribut pada objek ini.</div>';

  return `
    <div class="sigelora-popup__inner">
      <div class="sigelora-popup__header">
        <span class="sigelora-popup__eyebrow">INFORMASI OBJEK</span>
        <div class="sigelora-popup__title">${escapePopupHTML(layerLabel)}</div>
        <div class="sigelora-popup__subtitle">${entries.length} informasi atribut</div>
      </div>
      <div class="sigelora-popup__body">${rows}</div>
    </div>
  `;
};

export default function MapClient() {
  const mapRef = useRef<Leaflet.Map | null>(null);
  const baseLayersRef = useRef<Record<string, Leaflet.Layer>>({});
  const dataLayersRef = useRef<Record<string, Leaflet.Layer>>({});
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const loadingLayersRef = useRef<Record<string, boolean>>({});
  const autoOpenedLayerRef = useRef<Record<string, boolean>>({});

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openGroups, setOpenGroups] = useState<string[]>([
    "Bangunan",
    "Atribut Jalan",
    "Batas Administrasi",
  ]);
  const [enabled, setEnabled] =
    useState<Record<string, boolean>>(initialEnabled);
  const [legendGeometry, setLegendGeometry] = useState<Record<string, LegendGeometry>>({});
  const [basemap, setBasemap] = useState<BasemapType>("osm");
  const [layerSearch, setLayerSearch] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [loadingLayers, setLoadingLayers] = useState<Record<string, boolean>>({});
  const [basemapMessage, setBasemapMessage] = useState("");
  const [uploadedLayers, setUploadedLayers] = useState<UploadedLayer[]>([]);
  const [requestedLayerId, setRequestedLayerId] = useState<string | null>(null);

  useEffect(() => {
    setRequestedLayerId(new URLSearchParams(window.location.search).get("layer"));
  }, []);

  useEffect(() => {
    let alive = true;

    const loadUploadedLayers = async () => {
      try {
        const response = await fetch("/api/layers", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (alive && result.success && Array.isArray(result.layers)) {
          setUploadedLayers(result.layers as UploadedLayer[]);
        }
      } catch (error) {
        console.error("Gagal memperbarui daftar layer unggahan:", error);
      }
    };

    loadUploadedLayers();
    const interval = window.setInterval(loadUploadedLayers, 15000);

    return () => {
      alive = false;
      window.clearInterval(interval);
    };
  }, []);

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

        leafletRef.current = L;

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
          maxZoom: 22,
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

        const ortho = L.tileLayer(
          "https://web-pupr.s3.ap-southeast-2.amazonaws.com/ortho2/{z}/{x}/{y}.png",
          {
            minZoom: ORTHO_MIN_ZOOM,
            maxZoom: 22,
            attribution: "Ortofoto Kota Yogyakarta",
          }
        );

        baseLayersRef.current = {
          osm,
          satellite,
          ...(ortho ? { ortho } : {}),
        };

        osm.addTo(map);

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

      if (basemap === "ortho") {
        map.setZoom(ORTHO_MIN_ZOOM, { animate: true });
      }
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

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [sidebarOpen]);

  const toggleLayer = async (id: string) => {
    const map = mapRef.current;
    const L = leafletRef.current;

    console.log("TES TOGGLE:", id);
    console.log("TES MAP:", !!map);
    console.log("TES LEAFLET:", !!L);

    if (!map || !L) {
      console.error("Peta atau Leaflet belum siap.");
      return;
    }

    const existingLayer = dataLayersRef.current[id];

    if (existingLayer) {
      if (map.hasLayer(existingLayer)) {
        map.removeLayer(existingLayer);
        setEnabled((prev) => ({ ...prev, [id]: false }));
      } else {
        existingLayer.addTo(map);
        setEnabled((prev) => ({ ...prev, [id]: true }));
      }
      return;
    }

    if (loadingLayersRef.current[id]) return;

    const asset =
      r2LayerAssets.find((item) => item.id === id && item.format === "geojson") ??
      uploadedLayers.find((item) => item.id === id && item.format === "geojson");

    if (!asset) {
      console.error("Data GeoJSON tidak ditemukan untuk ID:", id);
      return;
    }

    const url = getPublicR2ObjectUrl(asset.objectKey);

    if (!url) {
      console.error("NEXT_PUBLIC_R2_BASE_URL belum diatur.");
      alert("URL Cloudflare Worker belum diatur.");
      return;
    }

    loadingLayersRef.current[id] = true;
    setLoadingLayers((prev) => ({ ...prev, [id]: true }));

    try {
      console.log("Memuat GeoJSON:", url);

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${asset.objectKey}`);
      }

      const geojson = (await response.json()) as FeatureCollection;

      if (!mapRef.current || mapRef.current !== map) return;

      const color = getLayerColor(id);
      const geometryType = getGeometryType(geojson);
      setLegendGeometry((prev) => ({ ...prev, [id]: geometryType }));

      const layer = L.geoJSON(geojson, {
        style: () => ({
          color,
          weight: 2,
          opacity: 0.95,
          fillColor: color,
          fillOpacity: 0.18,
        }),
        pointToLayer: (_feature, latlng) =>
          L.circleMarker(latlng, {
            radius: 6,
            color: "#FFFFFF",
            weight: 1.5,
            fillColor: color,
            fillOpacity: 1,
          }),
        onEachFeature: (feature, featureLayer) => {
          featureLayer.bindPopup(
            createPopupContent(feature.properties, asset.label),
            {
              maxWidth: 360,
              minWidth: 220,
              maxHeight: 320,
              autoPan: true,
              keepInView: true,
              autoPanPadding: [20, 20],
              className: "sigelora-feature-popup",
            }
          );
        },
      });

      dataLayersRef.current[id] = layer;
      layer.addTo(map);
      setEnabled((prev) => ({ ...prev, [id]: true }));
      console.log(`Layer berhasil dimuat: ${asset.label}`);
    } catch (error) {
      console.error(`Gagal memuat ${asset.label}:`, error);
      alert(
        `Data ${asset.label} gagal dimuat. Periksa nama file di R2 dan URL Worker.`
      );
    } finally {
      loadingLayersRef.current[id] = false;
      setLoadingLayers((prev) => ({ ...prev, [id]: false }));
    }
  };

  useEffect(() => {
    if (!mapReady || !requestedLayerId) return;
    if (autoOpenedLayerRef.current[requestedLayerId]) return;
    if (!uploadedLayers.some((item) => item.id === requestedLayerId)) return;

    autoOpenedLayerRef.current[requestedLayerId] = true;
    void toggleLayer(requestedLayerId);
  }, [mapReady, requestedLayerId, uploadedLayers]);

  const toggleGroup = (title: string) => {
    setOpenGroups((prev) =>
      prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title]
    );
  };

  const allGroups = useMemo<LayerGroup[]>(() => {
    const dynamicItems: LayerItem[] = uploadedLayers.map((item) => ({
      id: item.id,
      label: item.label,
      color: getLayerColor(item.id),
    }));

    return dynamicItems.length
      ? [...groups, { title: "Data Tambahan", items: dynamicItems }]
      : groups;
  }, [uploadedLayers]);

  const filteredGroups = useMemo(
    () =>
      allGroups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) =>
            item.label.toLowerCase().includes(layerSearch.toLowerCase())
          ),
        }))
        .filter((group) => group.items.length > 0),
    [allGroups, layerSearch]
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

  const activeLegendItems = allGroups.flatMap((group) =>
    group.items
      .filter((item) => enabled[item.id])
      .map((item) => ({
        id: item.id,
        label: item.label,
        color: getLayerColor(item.id),
        geometry: legendGeometry[item.id] || "polygon",
      }))
  );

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
                            loadingLayers[item.id]
                              ? "toggle loading"
                              : enabled[item.id]
                                ? "toggle on"
                                : "toggle"
                          }
                          onClick={() => toggleLayer(item.id)}
                          disabled={!mapReady || !!loadingLayers[item.id]}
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

      {activeLegendItems.length > 0 && (
        <div className="map-legend" aria-label="Legenda layer aktif">
          <strong>LEGENDA PETA</strong>
          {activeLegendItems.map((item) => (
            <div className="legend-item" key={item.id}>
              <i
                className={`legend-symbol ${item.geometry}`}
                style={{
                  backgroundColor: item.color,
                  borderColor: item.color,
                }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}

      {!mapReady && (
        <div className="map-loading">
          Memuat peta Kota Yogyakarta…
        </div>
      )}
    </section>
  );
}
