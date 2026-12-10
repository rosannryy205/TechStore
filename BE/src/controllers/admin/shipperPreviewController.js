const shipperDirectionsService = require("../../services/admin/shipperDirectionsService");

const getDirections = async (req, res, next) => {
  try {
    const { origin, destination } = req.body;
    const directions = await shipperDirectionsService.getDirections(origin, destination);
    return res.set("Cache-Control", "no-store").json({ success: true, data: directions });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getDirections };
