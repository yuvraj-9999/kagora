import { HumanMessage } from "@langchain/core/messages";
import { agent } from "../../src/ai/agents/agent.js";

if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run standalone AI debug script in production.");
    process.exit(1);
}

const result = await agent.invoke(
    {
        messages: [
            new HumanMessage("Hello, how are you?"),
        ],
    },
    {
        context: {
            userId: "000000000000000000000000",
        },
    }
);

console.log(result.messages[result.messages.length - 1]);
