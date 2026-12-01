
import { agent } from "./agents/agent.js";
import { buildContext } from "./context/context.manager.js";
import {
    createConversation,
    getConversationById,
    addMessage,
} from "../modules/conversations/conversation.service.js";
import { summarizationQueue } from "./jobs/summarization.queue.js";

export const runAI = async (
    message,
    userId,
    conversationId,
    { onChunk } = {}
) => {
    let conversation;

    if (conversationId) {
        conversation = await getConversationById(userId, conversationId);

        if (!conversation) {
            throw new Error("Conversation not found");
        }
    } else {
        conversation = await createConversation(userId, message);
        conversationId = conversation._id;
    }

    await addMessage(conversationId, userId, {
        role: "user",
        content: message,
    });

    const { messages, needsCompaction } = await buildContext(
        conversation,
        message
    );

    const stream = await agent.stream(
        { messages },
        {
            context: { userId },
            streamMode: "messages",
        }
    );

    let fullResponse = "";

    for await (const [chunk] of stream) {
        if (typeof chunk.content !== "string" || !chunk.content) {
            continue;
        }

        fullResponse += chunk.content;

        if (onChunk) {
            await onChunk(chunk.content);
        }
    }

    const assistantMessage = {
        role: "assistant",
        content: fullResponse,
    };

    await addMessage(conversationId, userId, assistantMessage);

    if (needsCompaction) {
        await summarizationQueue.add("summarize-conversation", {
            conversationId: conversationId.toString(),
            userId: userId.toString(),
        });
    }

    return {
        conversationId,
        message: assistantMessage,
    };
};
