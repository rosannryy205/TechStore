const { getShipperOrders, getShipperDestination, getShipperDirections } = require("../../services/client/shipperOrderService");
const { claimOrder, finishDelivery } = require("../../services/orderStatusService");

const listOrders = async (req, res, next) => {
  try {
    const { scope, page } = req.query;
    const data = await getShipperOrders({ actorId: req.user.id, scope, page: page && Number(page) });
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const claim = async (req, res, next) => {
  try {
    const data = await claimOrder({ orderId: req.params.id, actorId: req.user.id });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getDestination = async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  try {
    const data = await getShipperDestination({ orderId: req.params.id, actorId: req.user.id, candidateId: req.query.candidate });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getDirections = async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  try {
    const { origin, destination } = req.body;
    const data = await getShipperDirections({
      orderId: req.params.id,
      actorId: req.user.id,
      origin,
      destination,
    });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const finish = async (req, res, next) => {
  try {
    const { target_status: targetStatus, reason, cod_collected: isCodCollected } = req.body;
    const data = await finishDelivery({ orderId: req.params.id, actorId: req.user.id, targetStatus, reason, isCodCollected });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

module.exports = { listOrders, getDestination, getDirections, claim, finish };
