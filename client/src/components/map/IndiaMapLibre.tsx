"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Satellite, Map as MapIcon } from "lucide-react";
import { getApiBaseUrl } from "@/lib/api";

export interface MapPlacePin {
  _id?: string;
  slug: string;
  name: { en: string };
  type: string;
  stateCode: string;
  districtSlug: string;
  verificationTier: string;
  location: { coordinates: [number, number] };
  dayNumber?: number;
}

interface IndiaMapLibreProps {
  places: MapPlacePin[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  enableViewportFetch?: boolean;
  showRouteLine?: boolean;
  onSelectPlace?: (slug: string) => void;
}

/* WebGL MapLibre paint expressions require concrete color literals. */
const MAP_LAYER_PALETTE = {
  routeLine: "#224ce0",
  clusterFill: "#171c28",
  clusterStroke: "#fcfdff",
  clusterText: "#ebb334",
  tier1: "#047857",
  tier2: "#224ce0",
  tier3: "#d97706",
  pinStroke: "#fcfdff",
  labelText: "#171c28",
  labelHalo: "#fcfdff",
} as const;

const INDIA_MAP_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
    satellite: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Tiles © Esri, Maxar, Earthstar Geographics",
    },
  },
  layers: [
    {
      id: "osm-tiles",
      type: "raster",
      source: "osm",
      minzoom: 0,
      maxzoom: 19,
      layout: { visibility: "visible" },
    },
    {
      id: "satellite-tiles",
      type: "raster",
      source: "satellite",
      minzoom: 0,
      maxzoom: 19,
      layout: { visibility: "none" },
    },
  ],
};

export function IndiaMapLibre({
  places,
  center = [78.9629, 21.5937],
  zoom = 4.2,
  heightClass = "h-[420px]",
  enableViewportFetch = false,
  showRouteLine = false,
  onSelectPlace,
}: IndiaMapLibreProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [viewportPlaces, setViewportPlaces] = useState<MapPlacePin[]>(places);
  const [mapMode, setMapMode] = useState<"street" | "satellite">("street");
  const mapModeRef = useRef<"street" | "satellite">("street");

  useEffect(() => {
    setViewportPlaces(places);
  }, [places]);

  useEffect(() => {
    mapModeRef.current = mapMode;
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer("osm-tiles") && map.getLayer("satellite-tiles")) {
      map.setLayoutProperty("osm-tiles", "visibility", mapMode === "street" ? "visible" : "none");
      map.setLayoutProperty(
        "satellite-tiles",
        "visibility",
        mapMode === "satellite" ? "visible" : "none",
      );
      map.triggerRepaint?.();
    }
  }, [mapMode]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: INDIA_MAP_STYLE,
      center,
      zoom,
      maxBounds: [
        [66.0, 5.0],
        [99.0, 38.5],
      ],
    });
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    mapRef.current = map;

    const updateGeoJson = (items: MapPlacePin[]) => {
      const src = map.getSource("places") as maplibregl.GeoJSONSource | undefined;
      if (!src) return;
      src.setData({
        type: "FeatureCollection",
        features: items.map((p) => ({
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: p.location.coordinates,
          },
          properties: {
            slug: p.slug,
            name: p.name.en,
            type: p.type,
            tier: p.verificationTier,
            dayNumber: p.dayNumber ?? 0,
          },
        })),
      });

      const routeSrc = map.getSource("route-line") as maplibregl.GeoJSONSource | undefined;
      if (routeSrc && showRouteLine) {
        routeSrc.setData({
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: items.map((p) => p.location.coordinates),
          },
          properties: {},
        });
      }
    };

    map.on("load", () => {
      map.addSource("places", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: !showRouteLine,
        clusterMaxZoom: 11,
        clusterRadius: 45,
      });

      map.addSource("route-line", {
        type: "geojson",
        data: { type: "Feature", geometry: { type: "LineString", coordinates: [] }, properties: {} },
      });

      if (showRouteLine) {
        map.addLayer({
          id: "route-line-layer",
          type: "line",
          source: "route-line",
          paint: {
            "line-color": MAP_LAYER_PALETTE.routeLine,
            "line-width": 3.5,
            "line-dasharray": [2, 1.5],
          },
        });
      }

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "places",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": MAP_LAYER_PALETTE.clusterFill,
          "circle-radius": ["step", ["get", "point_count"], 16, 20, 22, 80, 28],
          "circle-stroke-width": 2,
          "circle-stroke-color": MAP_LAYER_PALETTE.clusterStroke,
        },
      });

      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "places",
        filter: ["has", "point_count"],
        layout: {
          "text-field": "{point_count_abbreviated}",
          "text-size": 12,
        },
        paint: { "text-color": MAP_LAYER_PALETTE.clusterText },
      });

      map.addLayer({
        id: "unclustered-point",
        type: "circle",
        source: "places",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": [
            "match",
            ["get", "tier"],
            "tier1_hero",
            MAP_LAYER_PALETTE.tier1,
            "tier2_standard",
            MAP_LAYER_PALETTE.tier2,
            MAP_LAYER_PALETTE.tier3,
          ],
          "circle-radius": 7.5,
          "circle-stroke-width": 2,
          "circle-stroke-color": MAP_LAYER_PALETTE.pinStroke,
        },
      });

      map.addLayer({
        id: "unclustered-label",
        type: "symbol",
        source: "places",
        filter: ["!", ["has", "point_count"]],
        layout: {
          "text-field": ["get", "name"],
          "text-size": 11,
          "text-offset": [0, 1.3],
          "text-anchor": "top",
          "text-optional": true,
        },
        paint: {
          "text-color": MAP_LAYER_PALETTE.labelText,
          "text-halo-color": MAP_LAYER_PALETTE.labelHalo,
          "text-halo-width": 1.6,
        },
      });

      map.on("click", "unclustered-point", (e) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const props = feat.properties as { slug: string; name: string; tier: string };
        const coords = (feat.geometry as GeoJSON.Point).coordinates as [number, number];
        const wrapper = document.createElement("div");
        wrapper.style.cssText =
          "font-family:var(--font-chivo-mono),monospace;font-size:12px;color:var(--color-foreground)";
        const strong = document.createElement("strong");
        strong.textContent = props.name ?? "Place";
        const br = document.createElement("br");
        const link = document.createElement("a");
        link.href = `/places/${encodeURIComponent(props.slug ?? "")}`;
        link.style.cssText = "color:var(--color-link);font-weight:700;text-decoration:underline";
        link.textContent = "Open place guide";
        wrapper.append(strong, br, link);
        new maplibregl.Popup().setLngLat(coords).setDOMContent(wrapper).addTo(map);
        onSelectPlace?.(props.slug);
      });

      const activeMode = mapModeRef.current;
      if (map.getLayer("osm-tiles") && map.getLayer("satellite-tiles")) {
        map.setLayoutProperty("osm-tiles", "visibility", activeMode === "street" ? "visible" : "none");
        map.setLayoutProperty(
          "satellite-tiles",
          "visibility",
          activeMode === "satellite" ? "visible" : "none",
        );
      }

      updateGeoJson(viewportPlaces);
    });

    if (enableViewportFetch) {
      map.on("moveend", async () => {
        const b = map.getBounds();
        const bbox = `${b.getWest().toFixed(3)},${b.getSouth().toFixed(3)},${b.getEast().toFixed(3)},${b.getNorth().toFixed(3)}`;
        try {
          const res = await fetch(`${getApiBaseUrl()}/places/viewport?bbox=${bbox}`);
          if (res.ok) {
            const data = (await res.json()) as { items: MapPlacePin[] };
            setViewportPlaces(data.items);
            updateGeoJson(data.items);
          }
        } catch {
          // Keep existing pins on transient network error
        }
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1], zoom, enableViewportFetch, showRouteLine]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const src = map.getSource("places") as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    src.setData({
      type: "FeatureCollection",
      features: viewportPlaces.map((p) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: p.location.coordinates },
        properties: {
          slug: p.slug,
          name: p.name.en,
          type: p.type,
          tier: p.verificationTier,
          dayNumber: p.dayNumber ?? 0,
        },
      })),
    });
    const routeSrc = map.getSource("route-line") as maplibregl.GeoJSONSource | undefined;
    if (routeSrc && showRouteLine) {
      routeSrc.setData({
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: viewportPlaces.map((p) => p.location.coordinates),
        },
        properties: {},
      });
    }
  }, [viewportPlaces, showRouteLine]);

  const switcherFocus =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-surface";

  return (
    <div className="wayfind-plate relative overflow-hidden">
      {/* Street / Satellite Switcher */}
      <div
        data-testid="map-layer-toggle"
        className="absolute left-3 top-3 z-20 inline-flex items-center border-2 border-border bg-surface text-xs font-bold text-foreground"
      >
        <button
          type="button"
          onClick={() => setMapMode("street")}
          aria-pressed={mapMode === "street"}
          className={`inline-flex cursor-pointer items-center gap-1.5 border-r-2 border-border px-3 py-1.5 transition-colors duration-150 ${switcherFocus} ${
            mapMode === "street"
              ? "bg-primary text-primary-foreground"
              : "bg-surface text-foreground hover:bg-surface-muted"
          }`}
        >
          <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Street</span>
        </button>
        <button
          type="button"
          onClick={() => setMapMode("satellite")}
          aria-pressed={mapMode === "satellite"}
          className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 transition-colors duration-150 ${switcherFocus} ${
            mapMode === "satellite"
              ? "bg-primary text-primary-foreground"
              : "bg-surface text-foreground hover:bg-surface-muted"
          }`}
        >
          <Satellite className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Satellite</span>
        </button>
      </div>

      <div
        ref={containerRef}
        data-testid="maplibre-container"
        data-map-mode={mapMode}
        className={`w-full ${heightClass}`}
        aria-label="Interactive map of India"
      />
      <div className="flex flex-wrap items-center justify-end gap-2 border-t-2 border-border bg-surface-muted px-3.5 py-2.5 text-xs text-muted-foreground">
        <span>
          {mapMode === "satellite"
            ? "Satellite view (Esri World Imagery)"
            : "Street view (OpenStreetMap ODbL)"}
        </span>
      </div>
    </div>
  );
}
