import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import env from "./config/env.js";
import { resolveTrustProxy } from "./config/trustProxy.js";
import apiRoutes from "./api/index.js";
import errorHandler from "./middlewares/error.middleware.js";
import notFound from "./middlewares/notFound.middleware.js";

export const createApp = ({ trustProxy = resolveTrustProxy() } = {}) => {
    const app = express();

    // Derive trust proxy from validated TRUST_PROXY config instead of hardcoding a hop count or true.
    app.set("trust proxy", trustProxy);

    app.use(
        cors({
            origin: env.CLIENT_URL,
            credentials: true,
            exposedHeaders: [
                "Retry-After",
                "RateLimit-Limit",
                "RateLimit-Remaining",
                "RateLimit-Reset",
            ],
        })
    );

    app.use(express.json());

    app.use(cookieParser());

    app.use("/api", apiRoutes);

    // 404 handler
    app.use(notFound);

    // error handler
    app.use(errorHandler);

    return app;
};

const app = createApp();

export default app;
