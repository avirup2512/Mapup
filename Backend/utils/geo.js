function isValidCoordinatePair(pair) {
  if (!Array.isArray(pair) || pair.length !== 2) {
    return false;
  }

  const [latitude, longitude] = pair;

  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return false;
  }

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return false;
  }

  return (
    latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180
  );
}

function validateGeofenceCoordinates(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length < 4) {
    return {
      valid: false,
      message:
        "coordinates must be an array with at least 4 points including the closing point",
    };
  }

  for (const point of coordinates) {
    if (!isValidCoordinatePair(point)) {
      return {
        valid: false,
        message:
          "each coordinate must be a [latitude, longitude] pair within the valid ranges",
      };
    }
  }

  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];

  if (first[0] !== last[0] || first[1] !== last[1]) {
    return {
      valid: false,
      message:
        "the first and last coordinate must be identical to close the polygon",
    };
  }

  const uniqueVertices = new Set(
    coordinates.map(([lat, lon]) => `${lat},${lon}`),
  );
  if (uniqueVertices.size < 3) {
    return {
      valid: false,
      message: "at least 3 unique coordinate points are required",
    };
  }

  return { valid: true };
}

function isPointInsidePolygon(point, polygon) {
  if (!Array.isArray(polygon) || polygon.length === 0) {
    return false;
  }

  const [lat, lng] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][1];
    const yi = polygon[i][0];
    const xj = polygon[j][1];
    const yj = polygon[j][0];

    const intersects =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + Number.EPSILON) + xi;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

function nowNs() {
  return process.hrtime.bigint().toString();
}

module.exports = {
  isValidCoordinatePair,
  validateGeofenceCoordinates,
  isPointInsidePolygon,
  nowNs,
};
