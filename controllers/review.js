const Review = require("../models/reviews");
const Product = require("../models/product");

module.exports.postingReview = async (req, res, next) => {
  const { id } = req.params;
  const { reviewRating, comment } = req.body;
  const product = await Product.findById(id);
  if (!product) {
    req.flash("error", "Product does not exist!");
    return res.redirect("/product");
  }

  const newReview = new Review({
    comment,
    reviewRating: Number(reviewRating),
    author: req.user._id,
  });

  await newReview.save();
  product.reviews.push(newReview._id);
  await product.save();
  req.flash("success", "Review posted!");
  res.redirect(`/product/${id}`);
};

module.exports.renderEditingForm = async (req, res) => {
  const { id, reviewId } = req.params;
  const data = await Review.findById(reviewId);
  if (!data) {
    req.flash("error", "Review does not exist!");
    return res.redirect(`/product/${id}`);
  }
  res.render("Products/editReview", { data, id });
};

module.exports.postingModifiedReview = async (req, res, next) => {
  const { id, reviewId } = req.params;
  const { reviewRating, comment } = req.body;

  await Review.findByIdAndUpdate(reviewId, {
    comment,
    reviewRating: Number(reviewRating),
  });
  req.flash("success", "Review updated!");
  res.redirect(`/product/${id}`);
};

module.exports.destroyReview = async (req, res) => {
  const { id, reviewId } = req.params;
  await Review.findByIdAndDelete(reviewId);
  await Product.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
  req.flash("success", "Review Deleted!");
  res.redirect(`/product/${id}`);
};
