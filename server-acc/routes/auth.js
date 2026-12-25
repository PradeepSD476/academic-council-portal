import express from 'express';
import { Login, LogoutUser, Register, sendEmailVerification, GetMe, forgotPassword, verifyResetOtp, resetPassword } from '../controllers/authControllers.js';
import { checkAuth } from '../middlewares/checkAuth.js';
import { loginLimit, otpSendLimit, otpVerifyLimit } from '../middlewares/authRateLimit.js';

const router = express.Router();

router.post('/auth/login', loginLimit, Login);
router.post('/auth/register', otpVerifyLimit, Register);
router.get('/auth/logout', checkAuth, LogoutUser);
router.post('/auth/send-otp', otpSendLimit, sendEmailVerification);
router.get('/auth/me', GetMe);
router.post('/auth/forgot-password', otpSendLimit, forgotPassword);
router.post('/auth/verify-reset-otp', otpVerifyLimit, verifyResetOtp);
router.post('/auth/reset-password', resetPassword);

export default router;