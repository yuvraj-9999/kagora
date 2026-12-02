import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import env from "./config/env.js";
import apiRoutes from "./api/index.js";
import errorHandler from "./middlewares/error.middleware.js";
import notFound from "./middlewares/notFound.middleware.js";

const app = express();

app.use(
    cors({
        origin: env.CLIENT_URL,
        credentials: true,
    })
);

app.use(express.json())

app.use(cookieParser());

app.use("/api", apiRoutes);

// 404 handler
app.use(notFound);

// error handler
app.use(errorHandler);

export default app;
