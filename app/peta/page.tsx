import BrandHeader from "@/components/BrandHeader";
import MapClient from "@/components/MapClient";

export default function MapPage() {
  return (
    <main className="map-page">
      <BrandHeader active="map" />
      <MapClient />
    </main>
  );
}
