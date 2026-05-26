const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    default: "User993",
  },
  email: {
    type: String,
    required: true,
  },
  //   "username" and "password" will be set unique and automatically for each user by "Passport" library
  profilePic: {
    url: {
      type: String,
      default: "",
    },
    filename: {
      type: String,
    },
  },
  bio: {
    type: String,
    maxlength: 200,
    default: "Create bio 🌟",
  },
  phoneNumber: {
    type: Number,
    required: true,
  },
  country: { type: String, required: true },
  city: {
    type: String,
    required: true,
  },
  address: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

userSchema.plugin(passportLocalMongoose);
module.exports = mongoose.model("User", userSchema);
