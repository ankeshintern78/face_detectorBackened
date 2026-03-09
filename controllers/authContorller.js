const axios = require("axios");
const { User } = require("../models");
const nodemailer = require("nodemailer");

// Generate OTP
const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Email transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});


// SEND OTP
const sendOtp = async (req, res, next) => {
  try {

    const { name, email, mobile } = req.body;

    if (!name || !email || !mobile) {
      return res.status(400).json({
        message: "Name, email and mobile required",
      });
    }

    const existingUser = await User.findOne({ where: { email } });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    const otp = generateOtp();

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "OTP Verification",
      text: `Your OTP is ${otp}`,
    });

    const user = await User.create({
      name,
      email,
      mobile,
      otp,
      isVerified: false,
    });

    res.json({
      message: "OTP sent successfully",
      email,
    });

  } catch (error) {
    next(error);
  }
};



// VERIFY OTP
const verifyOtp = async (req, res, next) => {
  try {

    const { email, otp } = req.body;

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    user.isVerified = true;
    user.otp = null;

    await user.save();

    res.json({
      message: "OTP verified successfully",
    });

  } catch (error) {
    next(error);
  }
};



// SIGNUP WITH FACE
const signup = async (req, res, next) => {
  try {

    const { email, image } = req.body;

    if (!email || !image) {
      return res.status(400).json({
        message: "Email and image required",
      });
    }

    const user = await User.findOne({ where: { email } });

    if (!user || !user.isVerified) {
      return res.status(400).json({
        message: "OTP verification required",
      });
    }

    const response = await axios.post(
      process.env.FACE_SERVICE_URL + "/extract",
      { image }
    );

    const encoding = response.data.encoding;

    user.photo = "face_photo.jpg";
    user.faceEncoding = encoding;

    await user.save();

    res.status(201).json({
      message: "Signup completed successfully",
      user,
    });

  } catch (error) {
    next(error);
  }
};



// FACE LOGIN
const faceLogin = async (req, res, next) => {
  try {

    const { image } = req.body;

    if (!image) {
      return res.status(400).json({
        message: "Image required",
      });
    }

    const response = await axios.post(
      process.env.FACE_SERVICE_URL + "/extract",
      { image }
    );

    const loginEncoding = response.data.encoding;

    const users = await User.findAll();

    let bestMatch = null;
    let highestConfidence = 0;

    for (let user of users) {

      const storedEncoding = user.faceEncoding;

      if (!storedEncoding) continue;

      const distance = Math.sqrt(
        storedEncoding.reduce((sum, val, i) => {
          return sum + Math.pow(val - loginEncoding[i], 2);
        }, 0)
      );

      const confidence = (1 - distance) * 100;

      if (confidence > highestConfidence) {
        highestConfidence = confidence;
        bestMatch = user;
      }
    }

    if (highestConfidence >= 85) {
      return res.json({
        message: "Face login successful",
        user: bestMatch,
        confidence: highestConfidence,
      });
    }

    res.status(401).json({
      message: "Face not recognized",
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendOtp,
  verifyOtp,
  signup,
  faceLogin,
};