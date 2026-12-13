import { useEffect, useRef, useState } from "react";
import { circle, circleMarker, control, featureGroup, geoJSON, latLngBounds, map, tileLayer } from "leaflet";
import "leaflet/dist/leaflet.css";
import { isValidLatLng } from "@/utils/geoDistance";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors";
const DESTINATION_ZOOM = 16;
const DESTINATION_PIN_COLOR = "#d92d20";
const SHIPPER_PIN_COLOR = "#0071e3";
const MAP_CLASSES = [
  "bg-(--shipper-parchment) font-[family-name:var(--shipper-text-font)]!",
  "max-[834px]:min-h-[clamp(260px,48svh,430px)] max-[834px]:flex-1",
  "min-[834px]:h-[clamp(260px,calc(100svh-445px-var(--shipper-subnav-height)),560px)]",
  "[&_.leaflet-bar]:overflow-hidden [&_.leaflet-bar]:rounded-lg! [&_.leaflet-bar]:border! [&_.leaflet-bar]:border-(--shipper-hairline)! [&_.leaflet-bar]:shadow-none!",
  "[&_.leaflet-bar_a]:grid! [&_.leaflet-bar_a]:size-11! [&_.leaflet-bar_a]:place-items-center [&_.leaflet-bar_a]:border-(--shipper-hairline)!",
  "[&_.leaflet-bar_a]:bg-(--shipper-canvas)! [&_.leaflet-bar_a]:text-(color:--shipper-primary)! [&_.leaflet-bar_a:focus-visible]:-outline-offset-3",
  "[&_.leaflet-bar_a.leaflet-disabled]:text-(color:--shipper-muted)! [&_.leaflet-control-attribution_a]:text-(color:--shipper-primary)! [&_.leaflet-tooltip]:shadow-none!",
].join(" ");

function fitRoute(mapInstance, routeLayers, destination, origin) {
  const bounds = latLngBounds([destination, destination]);
  if (routeLayers.getLayers().length > 0) {
    bounds.extend(routeLayers.getBounds());
  }
  if (isValidLatLng(origin)) {
    bounds.extend([origin.latitude, origin.longitude]);
  }
  if (!bounds.isValid()) return;

  if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
    mapInstance.setView(bounds.getCenter(), DESTINATION_ZOOM, { animate: false });
    return;
  }
  mapInstance.fitBounds(bounds, { padding: [30, 30], maxZoom: 17, animate: false });
}

function renderOriginLayers(originLayers, origin, originAccuracy, canvas) {
  originLayers.clearLayers();
  if (!isValidLatLng(origin)) return;

  const point = [origin.latitude, origin.longitude];
  if (Number.isFinite(originAccuracy) && originAccuracy > 0) {
    circle(point, {
      radius: originAccuracy,
      weight: 1,
      color: SHIPPER_PIN_COLOR,
      opacity: 0.35,
      fillColor: SHIPPER_PIN_COLOR,
      fillOpacity: 0.12,
      interactive: false,
    }).addTo(originLayers);
  }

  const originTooltip = document.createElement("span");
  originTooltip.textContent = "Vị trí hiện tại của bạn";
  circleMarker(point, {
    radius: 8,
    weight: 3,
    color: canvas,
    fillColor: SHIPPER_PIN_COLOR,
    fillOpacity: 1,
  })
    .bindTooltip(originTooltip)
    .addTo(originLayers);
}

export default function ShipperMap({
  destination,
  destinationName,
  geometry,
  origin = null,
  originAccuracy = null,
  fitTrigger = 0,
  autoFitOnGeometry = true,
  allowTouchDrag = false,
}) {
  const containerRef = useRef(null);
  const tileLayerRef = useRef(null);
  const layersRef = useRef(null);
  const destinationTooltipRef = useRef(null);
  const originRef = useRef(origin);
  const originAccuracyRef = useRef(originAccuracy);
  const destinationNameRef = useRef(destinationName);
  const autoFitRef = useRef(autoFitOnGeometry);
  const allowTouchDragRef = useRef(allowTouchDrag);
  const pendingFitRef = useRef(false);
  const [hasTileError, setHasTileError] = useState(false);
  const { latitude, longitude } = destination;

  useEffect(() => {
    originRef.current = origin;
    originAccuracyRef.current = originAccuracy;
  }, [origin, originAccuracy]);

  useEffect(() => {
    destinationNameRef.current = destinationName;
    if (destinationTooltipRef.current) {
      destinationTooltipRef.current.textContent = destinationName;
    }
  }, [destinationName]);

  useEffect(() => {
    autoFitRef.current = autoFitOnGeometry;
  }, [autoFitOnGeometry]);

  useEffect(() => {
    allowTouchDragRef.current = allowTouchDrag;
  }, [allowTouchDrag]);

  useEffect(() => {
    const container = containerRef.current;
    const center = [latitude, longitude];
    const accent = getComputedStyle(container).getPropertyValue("--shipper-primary").trim() || "#0066cc";
    const canvas = getComputedStyle(container).getPropertyValue("--shipper-canvas").trim() || "#ffffff";
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const mapInstance = map(container, {
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: !isCoarsePointer || allowTouchDragRef.current,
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
    const originLayers = featureGroup().addTo(mapInstance);
    const tooltip = document.createElement("span");
    tooltip.textContent = destinationNameRef.current;
    destinationTooltipRef.current = tooltip;
    circleMarker(center, { radius: 9, weight: 3, color: canvas, fillColor: DESTINATION_PIN_COLOR, fillOpacity: 1 })
      .bindTooltip(tooltip)
      .addTo(mapInstance);

    renderOriginLayers(originLayers, originRef.current, originAccuracyRef.current, canvas);

    const resizeObserver = new ResizeObserver(() => {
      if (!container.clientWidth || !container.clientHeight) return;
      mapInstance.invalidateSize({ animate: false });
      if (!mapInstance.hasLayer(tiles)) tiles.addTo(mapInstance);
      if ((autoFitRef.current && routeLayers.getLayers().length > 0) || pendingFitRef.current) {
        pendingFitRef.current = false;
        fitRoute(mapInstance, routeLayers, center, originRef.current);
      }
    });
    resizeObserver.observe(container);
    tileLayerRef.current = tiles;
    layersRef.current = { mapInstance, routeLayers, originLayers, accent, canvas };

    return () => {
      destinationTooltipRef.current = null;
      resizeObserver.disconnect();
      mapInstance.remove();
    };
  }, [latitude, longitude]);

  useEffect(() => {
    const { mapInstance } = layersRef.current;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (!isCoarsePointer || allowTouchDrag) {
      mapInstance.dragging.enable();
    } else {
      mapInstance.dragging.disable();
    }
  }, [allowTouchDrag]);

  useEffect(() => {
    const { mapInstance, routeLayers, accent } = layersRef.current;
    routeLayers.clearLayers();
    const hasPolyline = geometry?.type === "LineString" && Array.isArray(geometry.coordinates) && geometry.coordinates.length >= 2;
    if (hasPolyline) {
      const route = geoJSON(geometry, { style: { color: accent, weight: 5, opacity: 0.9 } });
      routeLayers.addLayer(route);
    }

    if (!autoFitOnGeometry) return;

    if (!geometry) {
      mapInstance.setView([latitude, longitude], DESTINATION_ZOOM, { animate: false });
      return;
    }
    if (containerRef.current.clientWidth) {
      fitRoute(mapInstance, routeLayers, [latitude, longitude], originRef.current);
    } else {
      pendingFitRef.current = true;
    }
  }, [geometry, latitude, longitude, autoFitOnGeometry]);

  useEffect(() => {
    const { originLayers, canvas } = layersRef.current;
    renderOriginLayers(originLayers, origin, originAccuracy, canvas);
  }, [origin, originAccuracy, latitude, longitude]);

  useEffect(() => {
    if (fitTrigger <= 0) return;
    const { mapInstance, routeLayers } = layersRef.current;
    if (containerRef.current.clientWidth) {
      fitRoute(mapInstance, routeLayers, [latitude, longitude], originRef.current);
    } else {
      pendingFitRef.current = true;
    }
  }, [fitTrigger, latitude, longitude]);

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
