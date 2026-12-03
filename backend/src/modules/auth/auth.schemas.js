import { z } from "zod";

const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address");

export const registerSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),

    email: emailSchema,

    password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
    email: emailSchema,

    password: z.string().min(1, "Password is required"),
});

export const verifyEmailSchema = z.object({
    verificationToken: z
        .string()
        .trim()
        .min(1, "Verification token is required"),
});

export const resendVerificationSchema = z.object({
    email: emailSchema,
});

export const forgotPasswordSchema = z.object({
    email: emailSchema,
});

export const resetPasswordSchema = z.object({
    resetToken: z
        .string()
        .trim()
        .min(1, "Reset token is required"),

    newPassword: z
        .string()
        .min(8, "Password must be at least 8 characters"),
});