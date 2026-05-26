let User = require("../models/user");
let Product = require("../models/product");
let Review = require("../models/reviews");
let Order = require("../models/order");
let { cloudinary } = require("../cloudConfig");
const getCloudinaryPublicId = (profilePic) => {
  if (!profilePic) return null;
  if (profilePic.filename) return profilePic.filename;
  if (profilePic.public_id) return profilePic.public_id;
  if (profilePic.url) {
    const match = profilePic.url.match(
      /\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+(?:$|\?)/,
    );
    return match ? match[1] : null;
  }
  return null;
};

module.exports.renderSignupForm = (req, res) => {
  res.render("users/signup");
};

module.exports.postingSignupForm = async (req, res, next) => {
  try {
    let {
      name,
      email,
      username,
      password,
      phoneNumber,
      address,
      city,
      country,
      bio,
    } = req.body;

    let newUserData = {
      name: name,
      email: email,
      username: username,
      phoneNumber: phoneNumber,
      address: address,
      city: city,
      country: country,
    };
    if (bio && bio.trim().length > 0) {
      newUserData.bio = bio.trim();
    }

    let newUser = new User(newUserData);

    await User.register(newUser, password);
    req.login(newUser, (err) => {
      if (err) {
        return next(err);
      }
      req.flash("success", "Welcome to NaeStore!");
      res.redirect("/product");
    });
  } catch {
    req.flash("error", "username is already taken!");
    res.redirect("/signup");
  }
};

module.exports.renderLoginForm = (req, res) => {
  res.render("users/login");
};

module.exports.afterLogin = async (req, res) => {
  req.flash("success", "Successfully Logged in!");
  let userPrevPage = res.locals.userPrevPage || "/product";
  res.redirect(userPrevPage);
};

module.exports.logout = (req, res, next) => {
  req.logOut((err) => {
    if (err) {
      return next(err);
    }
    req.flash("success", "Successfully Logged out!");
    res.redirect("/product");
  });
};

module.exports.renderUserProfile = async (req, res) => {
  let { id } = req.params;
  let user = await User.findById(id);
  if (!user) {
    req.flash("error", "User profile not found.");
    return res.redirect("/product");
  }

  // Check if this is the current user's own profile
  let isOwnProfile =
    res.locals.currentUser && res.locals.currentUser._id.equals(id);

  // Fetch user's products (posts)
  let products = await Product.find({ owner: id });

  // Determine profile picture source
  let profilePicSrc =
    user.profilePic && user.profilePic.url
      ? user.profilePic.url
      : "/assets/userProfilePicture.jpg";

  res.render("users/userProfile", {
    user,
    isOwnProfile,
    products,
    profilePicSrc,
  });
};

module.exports.renderEditUserProfileForm = async (req, res) => {
  let { id } = req.params;
  let user = await User.findById(id);
  res.render("users/editUserInfo", { user });
};

module.exports.editUserProfile = async (req, res) => {
  let { id } = req.params;
  let {
    name,
    email,
    username,
    phoneNumber,
    address,
    city,
    country,
    bio,
    password,
  } = req.body;

  // Get current user to check existing data
  let currentUser = await User.findById(id);

  // Build updated data object
  let updatedData = {
    name,
    email,
    phoneNumber,
    address,
    city,
    country,
    bio,
  };

  // Handle username: only update if provided, not empty, and different from current
  if (username && username.trim().length > 0) {
    let trimmedUsername = username.trim();

    // Check if username is different from current username
    if (trimmedUsername !== currentUser.username) {
      // Check if new username already exists in database
      let existingUser = await User.findOne({ username: trimmedUsername });
      if (existingUser) {
        req.flash("error", "Username is already taken by another person!");
        return res.redirect(`/user/${id}/profile/edit`);
      }
      updatedData.username = trimmedUsername;
    }
    // If username is same as current, don't include it in updatedData
  }
  // If username is empty, don't include it in updatedData (no change)

  // Update user with basic data
  let user = await User.findByIdAndUpdate(id, updatedData, { new: true });

  // Handle password: only update if provided and not empty
  if (password && password.trim().length > 0) {
    // Set new password using passport-local-mongoose
    await user.setPassword(password.trim());
    await user.save();
  }

  req.flash("success", "Profile updated successfully!");
  res.redirect(`/user/${id}/profile`);
};

module.exports.renderEditProfilePicForm = async (req, res) => {
  let { id } = req.params;
  let user = await User.findById(id);
  res.render("users/editUserProfilePic", { user });
};

module.exports.editUserProfilePic = async (req, res, next) => {
  try {
    let { id } = req.params;
    let user = await User.findById(id);
    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/product");
    }

    if (!req.file) {
      req.flash("error", "Please select a profile picture to upload.");
      return res.redirect(`/user/${id}/profile/editProfilePic`);
    }

    const oldProfilePicId = getCloudinaryPublicId(user.profilePic);
    if (oldProfilePicId) {
      try {
        await cloudinary.uploader.destroy(oldProfilePicId);
      } catch (err) {
        console.error("Cloudinary deletion error:", err);
      }
    }

    user.profilePic = {
      url: req.file.path,
      filename: req.file.filename,
    };

    await user.save();
    req.flash("success", "Profile picture updated successfully.");
    res.redirect(`/user/${id}/profile`);
  } catch (err) {
    next(err);
  }
};

module.exports.deleteUserProfilePic = async (req, res, next) => {
  try {
    let { id } = req.params;
    let user = await User.findById(id);
    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/product");
    }

    const oldProfilePicId = getCloudinaryPublicId(user.profilePic);
    if (oldProfilePicId) {
      try {
        await cloudinary.uploader.destroy(oldProfilePicId);
      } catch (err) {
        console.error("Cloudinary deletion error:", err);
      }
    }

    user.profilePic = {
      url: "",
      filename: "",
    };
    await user.save();

    req.flash("success", "Profile picture deleted.");
    res.redirect(`/user/${id}/profile`);
  } catch (err) {
    next(err);
  }
};

module.exports.deleteUserAccount = async (req, res, next) => {
  try {
    let { id } = req.params;
    let user = await User.findById(id);
    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/product");
    }

    // Delete all products owned by this user and their Cloudinary media + product reviews
    let ownedProducts = await Product.find({ owner: id });
    for (let product of ownedProducts) {
      const publicId =
        (product.image &&
          (product.image.filename || product.image.public_id)) ||
        (product.Image &&
          (product.Image.filename || product.Image.public_id)) ||
        getCloudinaryPublicId(product.image) ||
        getCloudinaryPublicId(product.Image);
      if (publicId) {
        try {
          await cloudinary.uploader.destroy(publicId);
        } catch (err) {
          console.error("Cloudinary product image deletion error:", err);
        }
      }
      if (product.reviews && product.reviews.length > 0) {
        await Review.deleteMany({ _id: { $in: product.reviews } });
      }
    }
    await Product.deleteMany({ owner: id });

    // Delete profile picture from Cloudinary if present
    const oldProfilePicId = getCloudinaryPublicId(user.profilePic);
    if (oldProfilePicId) {
      try {
        await cloudinary.uploader.destroy(oldProfilePicId);
      } catch (err) {
        console.error("Cloudinary profile picture deletion error:", err);
      }
    }

    // Delete reviews created by this user on other products
    const userReviews = await Review.find({ author: id }).lean();
    const userReviewIds = userReviews.map((review) => review._id);
    if (userReviewIds.length > 0) {
      await Product.updateMany(
        { reviews: { $in: userReviewIds } },
        { $pull: { reviews: { $in: userReviewIds } } },
      );
      await Review.deleteMany({ _id: { $in: userReviewIds } });
    }

    // Delete orders where the user is buyer or seller
    await Order.deleteMany({
      $or: [{ buyer: id }, { "items.seller": id }],
    });

    await User.findByIdAndDelete(id);

    req.logOut((err) => {
      if (err) {
        console.error("Error logging out after account deletion:", err);
      }
      req.flash(
        "success",
        "Your account and all related data have been deleted.",
      );
      res.redirect("/product");
    });
  } catch (err) {
    next(err);
  }
};
