import { Resend } from "resend";
import env from "../../config/env.js";
import AppError from "../../shared/errors/AppError.js";
import {
    renderPasswordResetEmail,
    renderVerificationEmail,
} from "./templates.js";

export const resend = new Resend(env.RESEND_API_KEY);

const sendEmail = async (payload) => {
    try {
        const response = await resend.emails.send(payload);

        if (response?.error) {
            console.error("Email delivery failed:", response.error.message || "Unknown email error");
            throw new AppError("Failed to send email. Please try again later.", 502);
        }

        return response;
    } catch (error) {
        if (error instanceof AppError) {
            throw error;
        }

        console.error("Email delivery error:", error?.message || "Unknown email error");
        throw new AppError("Failed to send email. Please try again later.", 502);
    }
};

export const sendVerificationEmail = async (
    email,
    name,
    verificationLink
) => {
    const template = renderVerificationEmail({ name, verificationLink });

    return sendEmail({
        from: "Kagora <noreply@mail.goslings.online>",
        to: email,
        subject: template.subject,
        html: template.html,
        text: template.text,
    });
};

export const sendPasswordResetEmail = async (
    email,
    name,
    resetLink
) => {
    const template = renderPasswordResetEmail({ name, resetLink });

    return sendEmail({
        from: "Kagora <noreply@mail.goslings.online>",
        to: email,
        subject: template.subject,
        html: template.html,
        text: template.text,
    });
};
