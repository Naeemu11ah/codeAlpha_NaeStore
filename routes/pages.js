const express = require("express");
const router = express.Router();
const asyncWrap = require("../utils/asyncWrap");

// redirecting "/" to /product
router.get(
  "/",
  asyncWrap(async (req, res) => {
    res.redirect("/product");
  }),
);

// getting cart page
router.get(
  "/cart",
  asyncWrap(async (req, res) => {
    res.render("pages/cart");
  }),
);

// getting about us page
router.get(
  "/about",
  asyncWrap(async (req, res) => {
    res.render("pages/about");
  }),
);

// getting terms and condition page
router.get(
  "/terms",
  asyncWrap(async (req, res) => {
    res.render("pages/terms&conditions");
  }),
);

// getting privacy and policy page
router.get(
  "/privacy",
  asyncWrap(async (req, res) => {
    res.render("pages/privacyPolicy");
  }),
);

module.exports = router;
