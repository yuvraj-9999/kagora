
import { Worker } from "bullmq";
import { bullmqConnection } from "../../integrations/redis/bullmq.connection.js";
import {
    getConversationById,
    updateConversationSummary,
} from "../../modules/conversations/conversation.service.js";
import { selectSummaryBatch } from "../context/context.manager.js";
import { generateSummary } from "../context/summarizer.js";

export const summarizationWorker = new Worker(
    "conversation-summarization",
    async (job) => {
        const { conversationId, userId } = job.data;

        while (true) {
            const conversation = await getConversationById(
                userId,
                conversationId
            );

            const batch = await selectSummaryBatch(
                conversation.messages,
                conversation.summaryUpToMessageId
            );

            if (batch.messages.length === 0) {
                break;
            }

            const summaryMessages = batch.messages.map((message) => ({
                role: message.role,
                content: message.content,
            }));

            const summary = await generateSummary(
                conversation.summary,
                summaryMessages
            );

            const updatedConversation = await updateConversationSummary(
                conversationId,
                userId,
                conversation.summaryUpToMessageId,
                summary,
                batch.lastMessageId,
            );

            if (!updatedConversation) {
                throw new Error(
                    "Summary update conflict: conversation summary was updated by another job."
                );
            }
        }
    },
    {
        connection: bullmqConnection,
    }
);
