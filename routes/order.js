const express = require("express");
const router = express.Router();
const asyncWrap = require("../utils/asyncWrap");
const orderController = require("../controllers/order");
const { isUserLoggedIn } = require("../utils/middlewares");

router.get("/", isUserLoggedIn, asyncWrap(orderController.renderOrdersPage));
router.post(
  "/buy-now",
  isUserLoggedIn,
  asyncWrap(orderController.placeSingleOrder),
);
router.post(
  "/checkout",
  isUserLoggedIn,
  asyncWrap(orderController.placeCartOrder),
);
router.patch(
  "/:id/status",
  isUserLoggedIn,
  asyncWrap(orderController.updateOrderStatus),
);

module.exports = router;
