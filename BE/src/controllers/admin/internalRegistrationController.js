const { INTERNAL_OTP, registerUser, sendVerificationCode } = require("../../services/client/registerService");

const sendCode = async (req, res, next) => {
  try {
    const data = await sendVerificationCode({ email: req.body.email, purpose: INTERNAL_OTP });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const register = async (req, res, next) => {
  try {
    const { email, password, code, name, phone, address } = req.body;
    const data = await registerUser({ email, password, code }, { name, phone, address });
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

module.exports = { sendCode, register };
