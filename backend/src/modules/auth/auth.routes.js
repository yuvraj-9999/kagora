import { Router } from "express";
import validate from "../../shared/validators/validate.js";
import authMiddleware from "./auth.middleware.js";
import {
    registerController,
    loginController,
    refreshController,
    logoutController,
    verifyEmailController,
    resendVerificationController,
    forgotPasswordController,
    resetPasswordController,
} from "./auth.controller.js";
import {
    registerSchema,
    loginSchema,
    verifyEmailSchema,
    resendVerificationSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
} from "./auth.schemas.js";
import {
    registerLimiter,
    loginLimiter,
    verifyEmailLimiter,
    resendVerificationLimiter,
    forgotPasswordLimiter,
    resetPasswordLimiter,
} from "./auth.rateLimit.js";

const router = Router();

router.post("/register", registerLimiter, validate({ body: registerSchema }), registerController);
router.post("/login", loginLimiter, validate({ body: loginSchema }), loginController);
router.post("/refresh", refreshController);
router.post("/logout", authMiddleware, logoutController);
router.post("/verify-email", verifyEmailLimiter, validate({ body: verifyEmailSchema }), verifyEmailController);
router.post(
    "/resend-verification",
    resendVerificationLimiter,
    validate({ body: resendVerificationSchema }),
    resendVerificationController
);
router.post("/forgot-password", forgotPasswordLimiter, validate({ body: forgotPasswordSchema }), forgotPasswordController);
router.post("/reset-password", resetPasswordLimiter, validate({ body: resetPasswordSchema }), resetPasswordController);

export default router;