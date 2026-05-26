const express = require("express");
const router = express.Router({ mergeParams: true });
const asyncWrap = require("../utils/asyncWrap");
const passport = require("passport");
const multer = require("multer");
const { storage } = require("../cloudConfig");
const {
  userPrevPage,
  isUserLoggedIn,
  isOwner,
  isProfileOwner,
} = require("../utils/middlewares");
const controllersUser = require("../controllers/user");

const upload = multer({ storage });

// get user profile
router.get("/user/:id/profile", controllersUser.renderUserProfile);

// edit user profile
router.get(
  "/user/:id/profile/edit",
  isUserLoggedIn,
  isProfileOwner,
  controllersUser.renderEditUserProfileForm,
);
router.patch(
  "/user/:id/profile/edit",
  isUserLoggedIn,
  isProfileOwner,
  controllersUser.editUserProfile,
);

// edit profile picture
router.get(
  "/user/:id/profile/editProfilePic",
  isUserLoggedIn,
  isProfileOwner,
  controllersUser.renderEditProfilePicForm,
);
router.patch(
  "/user/:id/profile/editProfilePic",
  isUserLoggedIn,
  isProfileOwner,
  upload.single("profilePic"),
  controllersUser.editUserProfilePic,
);

// deleting profile picture
router.delete(
  "/user/:id/profile/editProfilePic",
  isUserLoggedIn,
  isProfileOwner,
  controllersUser.deleteUserProfilePic,
);

// delete user account
router.delete(
  "/user/:id/profile/delete",
  isUserLoggedIn,
  isProfileOwner,
  asyncWrap(controllersUser.deleteUserAccount),
);

// signup
router
  .route("/signup")
  .get(controllersUser.renderSignupForm)
  .post(asyncWrap(controllersUser.postingSignupForm));

// logging in
router
  .route("/login")
  .get(controllersUser.renderLoginForm)
  .post(
    userPrevPage,
    passport.authenticate("local", {
      failureRedirect: "/login",
      failureFlash: true,
    }),
    controllersUser.afterLogin,
  );

// logout
router.get("/logout", controllersUser.logout);

module.exports = router;
