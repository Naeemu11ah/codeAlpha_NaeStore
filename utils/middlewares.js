const Product = require("../models/product");
const Review = require("../models/reviews");

module.exports.isUserLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.session.userPrevPage = req.originalUrl;
    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.status(401).json({ error: "Please login to proceed" });
    }
    req.flash("error", "Please log in to continue!");
    return res.redirect("/login");
  }
  next();
};

module.exports.userPrevPage = (req, res, next) => {
  if (req.session.userPrevPage) {
    res.locals.userPrevPage = req.session.userPrevPage;
  }
  next();
};

module.exports.isOwner = async (req, res, next) => {
  let { id } = req.params;
  let data = await Product.findById(id);
  if (!data) {
    req.flash("error", "Product not found!");
    return res.redirect(`/product/${id}`);
  }
  if (!data.owner.equals(res.locals.currentUser._id)) {
    req.flash("error", "You can't make changes!");
    return res.redirect(`/product/${id}`);
  }
  next();
};

module.exports.isAuthor = async (req, res, next) => {
  let { id, reviewId } = req.params;
  let data = await Review.findById(reviewId);
  if (!data) {
    req.flash("error", "Review does not exist!");
    return res.redirect(`/product/${id}`);
  }
  if (!data.author.equals(res.locals.currentUser._id)) {
    req.flash("error", "You can't make changes!");
    return res.redirect(`/product/${id}`);
  }
  next();
};

module.exports.isProfileOwner = (req, res, next) => {
  let { id } = req.params;
  if (!res.locals.currentUser || !res.locals.currentUser._id.equals(id)) {
    req.flash("error", "You don't have permission to view that profile.");
    return res.redirect(`/product`);
  }
  next();
};
