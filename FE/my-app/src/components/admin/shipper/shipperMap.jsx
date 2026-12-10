import { useEffect, useRef, useState } from "react";
import { circleMarker, control, featureGroup, geoJSON, map, tileLayer } from "leaflet";
import "leaflet/dist/leaflet.css";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors";
const DESTINATION_ZOOM = 16;
const MAP_CLASSES = [
  "bg-(--shipper-parchment) font-[family-name:var(--shipper-text-font)]!",
  "max-[834px]:min-h-[clamp(260px,48svh,430px)] max-[834px]:flex-1",
  "min-[834px]:h-[clamp(260px,calc(100svh-445px-var(--shipper-subnav-height)),560px)]",
  "[&_.leaflet-bar]:overflow-hidden [&_.leaflet-bar]:rounded-lg! [&_.leaflet-bar]:border! [&_.leaflet-bar]:border-(--shipper-hairline)! [&_.leaflet-bar]:shadow-none!",
  "[&_.leaflet-bar_a]:grid! [&_.leaflet-bar_a]:size-11! [&_.leaflet-bar_a]:place-items-center [&_.leaflet-bar_a]:border-(--shipper-hairline)!",
  "[&_.leaflet-bar_a]:bg-(--shipper-canvas)! [&_.leaflet-bar_a]:text-(color:--shipper-primary)! [&_.leaflet-bar_a:focus-visible]:-outline-offset-3",
  "[&_.leaflet-bar_a.leaflet-disabled]:text-(color:--shipper-muted)! [&_.leaflet-control-attribution_a]:text-(color:--shipper-primary)! [&_.leaflet-tooltip]:shadow-none!",
].join(" ");

function fitRoute(mapInstance, routeLayers, destination) {
  const bounds = routeLayers.getBounds().extend(destination);
  mapInstance.fitBounds(bounds, { padding: [30, 30], maxZoom: 17, animate: false });
}

export default function ShipperMap({ destination, destinationName, geometry }) {
  const containerRef = useRef(null);
  const tileLayerRef = useRef(null);
  const routeLayersRef = useRef(null);
  const [hasTileError, setHasTileError] = useState(false);
  const { latitude, longitude } = destination;

  useEffect(() => {
    const container = containerRef.current;
    const center = [latitude, longitude];
    const accent = getComputedStyle(container).getPropertyValue("--shipper-primary").trim();
    const canvas = getComputedStyle(container).getPropertyValue("--shipper-canvas").trim();
    const mapInstance = map(container, {
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: !window.matchMedia("(pointer: coarse)").matches,
      zoomAnimation: false,
      fadeAnimation: false,
    }).setView(center, DESTINATION_ZOOM);
    mapInstance.attributionControl.setPrefix(false);
    control.zoom({ zoomInTitle: "Phóng to", zoomOutTitle: "Thu nhỏ" }).addTo(mapInstance);

    const tiles = tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION });
    let failedTile = false;
    tiles
      .on("loading", () => { failedTile = false; })
      .on("tileerror", () => { failedTile = true; })
      .on("load", () => setHasTileError(failedTile));

    const routeLayers = featureGroup().addTo(mapInstance);
    const tooltip = document.createElement("span");
    tooltip.textContent = destinationName;
    circleMarker(center, { radius: 9, weight: 3, color: canvas, fillColor: accent, fillOpacity: 1 })
      .bindTooltip(tooltip)
      .addTo(mapInstance);

    const resizeObserver = new ResizeObserver(() => {
      if (!container.clientWidth || !container.clientHeight) return;
      mapInstance.invalidateSize({ animate: false });
      if (!mapInstance.hasLayer(tiles)) tiles.addTo(mapInstance);
      if (routeLayers.getLayers().length > 0) fitRoute(mapInstance, routeLayers, center);
    });
    resizeObserver.observe(container);
    tileLayerRef.current = tiles;
    routeLayersRef.current = { mapInstance, routeLayers, accent };

    return () => {
      resizeObserver.disconnect();
      mapInstance.remove();
    };
  }, [latitude, longitude, destinationName]);

  useEffect(() => {
    const { mapInstance, routeLayers, accent } = routeLayersRef.current;
    routeLayers.clearLayers();
    if (!geometry) {
      mapInstance.setView([latitude, longitude], DESTINATION_ZOOM, { animate: false });
      return;
    }

    const route = geoJSON(geometry, { style: { color: accent, weight: 5, opacity: 0.9 } });
    routeLayers.addLayer(route);
    if (containerRef.current.clientWidth) fitRoute(mapInstance, routeLayers, [latitude, longitude]);
  }, [geometry, latitude, longitude]);

  return (
    <div className="relative isolate overflow-hidden rounded-lg border border-(--shipper-hairline) focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--shipper-focus) max-[834px]:flex max-[834px]:min-w-0 max-[834px]:flex-1">
      <div ref={containerRef} className={MAP_CLASSES} role="region" aria-label={`Bản đồ điểm giao ${destinationName}`} />
      {hasTileError && (
        <div className="absolute right-2 bottom-6 z-[1000] max-w-[calc(100%-16px)] rounded-lg border border-(--shipper-hairline) bg-(--shipper-canvas) px-3 pt-2" role="status">
          <p>Chưa tải được nền bản đồ.</p>
          <button className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-(color:--shipper-primary)" type="button" onClick={() => tileLayerRef.current.redraw()}>
            Tải lại nền
          </button>
        </div>
      )}
    </div>
  );
}
