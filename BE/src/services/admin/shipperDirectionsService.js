const { getRoute } = require("../vietmapRoutingService");

const getDirections = async (origin, destination) => getRoute(origin, destination);

module.exports = { getDirections };
