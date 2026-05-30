const Product = require("../models/product");
const User = require("../models/user");
const { cloudinary } = require("../cloudConfig");

function normalizeText(text) {
  return (text || "")
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function getBigrams(text) {
  const normalized = normalizeText(text);
  if (normalized.length < 2) return [normalized];
  const bigrams = [];
  for (let i = 0; i < normalized.length - 1; i += 1) {
    bigrams.push(normalized.slice(i, i + 2));
  }
  return bigrams;
}
function getTokenScore(query, value) {
  const normalizedQuery = normalizeText(query);
  const normalizedValue = normalizeText(value);
  if (!normalizedQuery || !normalizedValue) return 0;
  if (normalizedValue.includes(normalizedQuery)) return 1;

  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const valueTokens = normalizedValue.split(/\s+/).filter(Boolean);
  const tokenMatches = queryTokens.filter((token) =>
    valueTokens.some(
      (valueToken) => valueToken.includes(token) || token.includes(valueToken),
    ),
  ).length;
  const tokenScore =
    tokenMatches / Math.max(queryTokens.length, valueTokens.length, 1);

  const queryBigrams = getBigrams(normalizedQuery);
  const valueBigrams = getBigrams(normalizedValue);
  const bigramMatches = queryBigrams.filter((bg) =>
    valueBigrams.includes(bg),
  ).length;
  const bigramScore =
    bigramMatches / Math.max(queryBigrams.length, valueBigrams.length, 1);

  return Math.max(tokenScore, bigramScore);
}
function meetsSearchThreshold(value, query) {
  return getTokenScore(query, value) >= 0.5;
}

module.exports.allProducts = async (req, res) => {
  const allProducts = await Product.find({});
  res.render("products/allProducts", { allProducts });
};

module.exports.searchedProducts = async (req, res) => {
  const searchQuery = (req.query.search || req.body.search || "").trim();
  if (!searchQuery) {
    return res.render("products/searchedProducts", {
      products: [],
      users: [],
      searchQuery: "",
    });
  }

  const [allProducts, allUsers] = await Promise.all([
    Product.find({}).lean(),
    User.find({}).lean(),
  ]);

  const productResults = allProducts
    .map((product) => ({
      product,
      score: getTokenScore(
        searchQuery,
        `${product.name} ${product.description || ""}`,
      ),
    }))
    .filter(({ score }) => score >= 0.5)
    .sort((a, b) => b.score - a.score)
    .map(({ product }) => product);

  const userResults = allUsers
    .map((user) => ({
      user,
      score: Math.max(
        getTokenScore(searchQuery, user.name),
        getTokenScore(searchQuery, user.username),
      ),
    }))
    .filter(({ score }) => score >= 0.5)
    .sort((a, b) => b.score - a.score)
    .map(({ user }) => user);

  res.render("products/searchedProducts", {
    products: productResults,
    users: userResults,
    searchQuery,
  });
};

module.exports.getNewProductForm = (req, res) => {
  res.render("Products/newProduct");
};

module.exports.postNewProduct = async (req, res, next) => {
  try {
    let { name, description, price, discountPrice, stock, category } = req.body;
    // ensure image was uploaded
    if (!req.file) {
      req.flash("error", "Product image is required.");
      return res.redirect("/product/newProduct");
    }
    const url = req.file.path;
    const filename = req.file.filename;
    const owner = req.user && req.user._id ? req.user._id : undefined;

    const newProduct = {
      name,
      description,
      price: price ? Number(price) : undefined,
      discount: discountPrice ? Number(discountPrice) : undefined,
      stock: stock ? Number(stock) : undefined,
      category,
      owner,
    };
    newProduct.image = { url, filename };

    await Product.create(newProduct);
    req.flash("success", "Product added!");
    res.redirect("/product");
  } catch (err) {
    next(err);
  }
};

module.exports.getProductDetails = async (req, res) => {
  let { id } = req.params;
  let product = await Product.findById(id)
    .populate({ path: "reviews", populate: { path: "author" } })
    .populate("owner");
  if (!product) {
    req.flash("error", "Product do not exists!");
    return res.redirect("/product");
  }

  // Calculate average rating
  let averageRating = 0;
  let totalRating = 0;
  if (product.reviews.length > 0) {
    for (let review of product.reviews) {
      totalRating += review.reviewRating;
    }
    averageRating = Math.ceil(totalRating / product.reviews.length);
  }

  res.render("Products/productDetail", { product, averageRating });
};

module.exports.getProductEditingForm = async (req, res) => {
  let { id } = req.params;
  let data = await Product.findById(id);
  if (!data) {
    req.flash("error", "Requested data not found.");
    return res.redirect(`/product/${id}`);
  }
  res.render("Products/editProduct", { data });
};

// editing a product
module.exports.submittingModifiedProduct = async (req, res, next) => {
  let { id } = req.params;
  let { name, description, price, discountPrice, stock, category } = req.body;
  const updateData = {
    name,
    description,
    price: Number(price),
    discount: discountPrice ? Number(discountPrice) : 0,
    stock: Number(stock),
    category,
  };
  let product = await Product.findById(id);
  if (!product) {
    req.flash("error", "Requested data not found.");
    return res.redirect(`/product/${id}`);
  }
  await Product.findByIdAndUpdate(id, updateData);
  req.flash("success", "Product details updated!");
  res.redirect(`/product/${id}`);
};

// deleting a product
module.exports.destroyingProduct = async (req, res) => {
  let { id } = req.params;
  const product = await Product.findById(id);
  if (!product) {
    req.flash("error", "Requested data not found.");
    return res.redirect("/product");
  }
  // Delete image from cloudinary
  // Delete image from cloudinary (support older `Image` key and possible `public_id`)
  const publicId =
    (product.image && (product.image.filename || product.image.public_id)) ||
    (product.Image && (product.Image.filename || product.Image.public_id));
  if (publicId) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (e) {
      console.error("Cloudinary deletion error:", e);
    }
  }
  // Delete all related reviews
  await require("../models/reviews").deleteMany({
    _id: { $in: product.reviews },
  });
  // Delete the product
  await Product.findByIdAndDelete(id);
  req.flash("success", "Product and all reviews deleted!");
  res.redirect("/product");
};
