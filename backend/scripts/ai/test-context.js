import { connectDB } from "../../src/integrations/mongodb/mongodb.connection.js";
import { runAI } from "../../src/ai/ai.service.js";
import "../../src/modules/users/user.model.js";

if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run standalone AI debug script in production.");
    process.exit(1);
}

await connectDB();

const testUserId = "6a8f0c04c3e697f6f88f1105";

const result = await runAI(
    "Show me my reviews.",
    testUserId
);

console.log(result);
