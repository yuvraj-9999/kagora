
import { agent } from "./ai/agents/agent.js";

const testStreaming = async () => {
    const stream = await agent.stream(
        {
            messages: [
                {
                    role: "user",
                    content: "Tell me briefly why The Dark Knight is worth watching. Do not use tools.",
                },
            ],
        },
        {
            context: {
                userId: "stream-test",
            },
            streamMode: "messages",
        }
    );

    for await (const [chunk] of stream) {
    if (typeof chunk.content === "string" && chunk.content.length > 0) {
        process.stdout.write(chunk.content);
    }
}

process.stdout.write("\n");
};

testStreaming().catch(console.error);
