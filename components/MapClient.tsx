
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
