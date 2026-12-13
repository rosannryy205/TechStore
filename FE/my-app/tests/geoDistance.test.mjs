import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateDistanceMeters,
  distancePointToRouteMeters,
  distancePointToSegmentMeters,
} from "../src/utils/geoDistance.js";

test("calculateDistanceMeters tính đúng khoảng cách 0 và khoảng cách giữa hai điểm TP.HCM", () => {
  const origin = { latitude: 10.7757, longitude: 106.6995 };
  const destination = { latitude: 10.7798, longitude: 106.69985 };

  assert.equal(calculateDistanceMeters(origin, origin), 0);
  const distance = calculateDistanceMeters(origin, destination);
  assert.ok(distance > 440 && distance < 475, `expected ~457m, got ${distance}`);
  assert.equal(calculateDistanceMeters(null, destination), Infinity);
});

test("distancePointToSegmentMeters và distancePointToRouteMeters xử lý điểm trên tuyến, lệch tuyến và tuyến 1 điểm", () => {
  const start = { latitude: 10.775, longitude: 106.7 };
  const end = { latitude: 10.775, longitude: 106.702 };
  const onSegment = { latitude: 10.775, longitude: 106.701 };
  const offRoute = { latitude: 10.7759, longitude: 106.701 };

  assert.ok(distancePointToSegmentMeters(onSegment, start, end) < 0.01);
  const deviation = distancePointToSegmentMeters(offRoute, start, end);
  assert.ok(deviation > 95 && deviation < 105, `expected ~100m, got ${deviation}`);

  const routeGeometry = {
    type: "LineString",
    coordinates: [
      [106.7, 10.775],
      [106.702, 10.775],
      [106.702, 10.777],
    ],
  };
  assert.ok(distancePointToRouteMeters(offRoute, routeGeometry) > 95);

  const singlePointRoute = { type: "LineString", coordinates: [[106.7, 10.775]] };
  assert.equal(distancePointToRouteMeters(start, singlePointRoute), 0);
  assert.equal(distancePointToRouteMeters(start, { type: "LineString", coordinates: [] }), Infinity);
});
