const isCoordinates = (coordinates) => {
  if (!coordinates || typeof coordinates !== "object" || Array.isArray(coordinates)) return false;
  const { latitude, longitude } = coordinates;
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90
    && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
};

module.exports = { isCoordinates };
