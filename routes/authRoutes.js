const express = require("express");
const router = express.Router();
const authController = require("../controllers/authContorller");

router.post("/send-otp", authController.sendOtp);
router.post("/verify-otp", authController.verifyOtp);
router.post("/signup", authController.signup);
router.post("/face-login", authController.faceLogin);

module.exports = router;