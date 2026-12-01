import { runAI } from "./ai.service.js";

export const runAIController = async (req, res, next) => {
    try {
        const { message, conversationId } = req.validated;

        res.status(200);
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");

        res.flushHeaders();

        let clientDisconnected = false;

        res.on("close", () => {
            if(!res.writeableEnded){
                clientDisconnected = true;
            }
        });

        const sendEvent = (event, data) => {
            if(clientDisconnected || res.writeableEnded) return;

            res.write(`event: ${event}\n`);
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        };

        const result = await runAI(message, req.user.id, conversationId, {
            onChunk: (content) => {
                if (!clientDisconnected && !res.writableEnded) {
                res.write(`event: token\n`);
                res.write(`data: ${content}\n\n`);
            }
        },
        });

       sendEvent("done", {
            conversationId: result.conversationId,
            message: result.message,
        });

        if (!res.writableEnded) {
            res.end();
        }

    } catch (error) {
        if (res.headersSent) {
            if (!res.writableEnded) {
                res.write(
                    `event: error\ndata: ${JSON.stringify({
                        message: "Failed to generate response.",
                    })}\n\n`
                );
                res.end();
            }
            return;
        }

        next(error);
    }
};