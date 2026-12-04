import mongoose from "mongoose";
import env from "../../config/env.js";
import { logSafeError } from "../../shared/logging/safeError.js";

export const connectDB = async () => {
    try {
        await mongoose.connect(env.MONGODB_URI);

        console.log("MongoDB connected");
    } catch (error) {
        logSafeError("MongoDB connection failed:", error);
        process.exit(1);
    }
};
