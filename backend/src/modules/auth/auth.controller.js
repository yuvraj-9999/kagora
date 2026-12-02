import env from "../../config/env.js";
import { login, logout, refresh, register, verifyEmail, forgotPassword, resetPassword } from "./auth.service.js";
import AppError from "../../shared/errors/AppError.js";

export const registerController = async (req, res, next) => {
    try {
        const user = await register(req.validated);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });

    } catch (error) {
        next(error);
    }
};

export const verifyEmailController = async (req, res, next) => {
    try {
        const result = await verifyEmail(req.validated);

        res.status(200).json({
            success: true,
            message: result.message,
        });

    } catch (error) {
        next(error);
    }
};

export const loginController = async (req, res, next) => {
    try {
        const { user, accessToken, refreshToken } = await login(req.validated);

         res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 30 * 24 * 60 * 60 * 1000,
            path: "/api/v1/auth",
        });

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                },
                accessToken,
            },
        });
        
    } catch (error) {
        next(error)
    }
};

export const refreshController = async (req, res, next) => {
    try {
        const currentRefreshToken = req.cookies?.refreshToken;

        if (!currentRefreshToken) {
            throw new AppError("Refresh token is required", 401);
        }

        const { accessToken, refreshToken } = await refresh({
            refreshToken: currentRefreshToken,
        });

         res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 30 * 24 * 60 * 60 * 1000,
            path: "/api/v1/auth",
        });


       res.status(200).json({
            success: true,
            message: "Token refreshed successfully",
            data: {
                accessToken,
            },
        });
        
    } catch (error) {
        next(error);
    }
};

export const logoutController = async (req,res,next) => {
    try {
        await logout(req.user.id);

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/v1/auth",
        });

        res.status(200).json({
            success: true,
            message: "Logout successful",
        });

    } catch (error) {
        next(error);
    }
};

export const forgotPasswordController = async (req, res, next) => {
    try {
        const result = await forgotPassword(req.validated);

        res.status(200).json({
            success: true,
            message: result.message,
        });
        
    } catch (error) {
        next(error);
    }
};

export const resetPasswordController = async (req, res, next) => {
    try {
        const result = await resetPassword(req.validated);

        res.status(200).json({
            success: true,
            message: result.message,
        });
        
    } catch (error) {
        next(error);
    }
};