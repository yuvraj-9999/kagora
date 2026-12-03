import env from "./config/env.js"
import app from "./app.js";
import { connectDB } from "./integrations/mongodb/mongodb.connection.js";
import { resolveTrustProxy } from "./config/trustProxy.js";
import { getRefreshTokenExpiryMs } from "./modules/auth/auth.cookies.js";
import "./ai/jobs/summarization.worker.js";

const startServer = async () => {
    getRefreshTokenExpiryMs();
    resolveTrustProxy();

    await connectDB();

    app.listen(env.PORT, () => {
        console.log(`Kagora Backend running on http://localhost:${env.PORT}`);
    });
};

startServer();
