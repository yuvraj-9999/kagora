
import { isAIMessageChunk } from "@langchain/core/messages";
import { agent } from "./agents/agent.js";
import { buildContext } from "./context/context.manager.js";
import {
    createConversation,
    getConversationById,
    addMessage,
} from "../modules/conversations/conversation.service.js";
import { summarizationQueue } from "./jobs/summarization.queue.js";
import AppError from "../shared/errors/AppError.js";

const extractChunkText = (chunk) => {
    if (!isAIMessageChunk(chunk)) {
        return "";
    }

    if (typeof chunk.content === "string") {
        return chunk.content;
    }

    if (Array.isArray(chunk.content)) {
        return chunk.content
            .filter((block) => block?.type === "text" && typeof block?.text === "string")
            .map((block) => block.text)
            .join("");
    }

    return "";
};

export const runAI = async (
    message,
    userId,
    conversationId,
    { onChunk, onReady, signal } = {}
) => {
    let conversation;

    if (conversationId) {
        conversation = await getConversationById(userId, conversationId);

        if (!conversation) {
            throw new AppError("Conversation not found", 404);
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

    if (onReady) {
        onReady();
    }

    const stream = await agent.stream(
        { messages },
        {
            context: { userId },
            streamMode: "messages",
            signal,
        }
    );

    let fullResponse = "";

    for await (const [chunk, metadata] of stream) {
        if (signal?.aborted) {
            break;
        }

        if (metadata?.langgraph_node && metadata.langgraph_node !== "model_request") {
            continue;
        }

        const text = extractChunkText(chunk);
        if (!text) {
            continue;
        }

        fullResponse += text;

        if (onChunk) {
            await onChunk(text);
        }
    }

    if (signal?.aborted) {
        return {
            conversationId,
            message: null,
            aborted: true,
        };
    }

    if (!fullResponse.trim()) {
        throw new AppError("Failed to generate response.", 502);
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
