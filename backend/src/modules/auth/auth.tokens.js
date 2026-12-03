import crypto from "crypto";
import jwt from "jsonwebtoken";
import env from "../../config/env.js";
import { getRefreshTokenExpirySeconds } from "./auth.cookies.js";

export const generateAccessToken = (userId) => {
    return jwt.sign(
        { userId },
        env.JWT_ACCESS_SECRET,
        {
            expiresIn: env.ACCESS_TOKEN_EXPIRY,
        }
    );
};

export const generateRefreshToken = (userId) => {
    return jwt.sign(
        { userId },
        env.JWT_REFRESH_SECRET,
        {
            expiresIn: getRefreshTokenExpirySeconds(),
            jwtid: crypto.randomUUID(),
        }
    );
};

export const hashRefreshToken = (token) => {
    return crypto.createHash("sha256").update(token).digest("hex");
};

export const compareRefreshToken = (token, storedHash) => {
    if (typeof storedHash !== "string" || !/^[a-f0-9]{64}$/i.test(storedHash)) {
        return false;
    }

    const tokenHash = hashRefreshToken(token);
    const tokenBuffer = Buffer.from(tokenHash, "hex");
    const storedBuffer = Buffer.from(storedHash, "hex");

    if (tokenBuffer.length !== storedBuffer.length) {
        return false;
    }

    return crypto.timingSafeEqual(tokenBuffer, storedBuffer);
};

export const verifyAccessToken = (token) => {
    return jwt.verify(token, env.JWT_ACCESS_SECRET);
};

export const verifyRefreshToken = (token) => {
    return jwt.verify(token, env.JWT_REFRESH_SECRET)
}