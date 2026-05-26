const express = require("express");
const router = express.Router();
const asyncWrap = require("../utils/asyncWrap");
const { isUserLoggedIn } = require("../utils/middlewares");
const { isOwner } = require("../utils/middlewares");
const controllersProduct = require("../controllers/product");
// const validateProduct = require("../utils/validateProduct");
const multer = require("multer");
const { storage } = require("../cloudConfig");
const upload = multer({ storage });

// all products
router.get("/", asyncWrap(controllersProduct.allProducts));

// searched Products
router.post("/search", asyncWrap(controllersProduct.searchedProducts));

// adding new product
router.get("/new", isUserLoggedIn, controllersProduct.getNewProductForm);
router.post(
  "/new",
  isUserLoggedIn,
  upload.single("url"),
  // validateProduct,
  asyncWrap(controllersProduct.postNewProduct),
);

// details of each product
router.get("/:id", asyncWrap(controllersProduct.getProductDetails));

// editing a product
router.get(
  "/:id/edit",
  isUserLoggedIn,
  isOwner,
  asyncWrap(controllersProduct.getProductEditingForm),
);
router.patch(
  "/:id/edit",
  isUserLoggedIn,
  isOwner,
  upload.single("url"),
  asyncWrap(controllersProduct.submittingModifiedProduct),
);

// deleting a product
router.delete(
  "/:id/delete",
  isUserLoggedIn,
  isOwner,
  asyncWrap(controllersProduct.destroyingProduct),
);

module.exports = router;

