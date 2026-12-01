import { Queue } from "bullmq";
import { bullmqConnection } from "../../integrations/redis/bullmq.connection.js";

export const summarizationQueue = new Queue("conversation-summarization",{
    connection: bullmqConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 2000,
        },
        removeOnComplete: true,
        removeOnFail: 100,
    },
});