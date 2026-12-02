import { runAI } from "./ai.service.js";

export const runAIController = async (req, res, next) => {
    const abortController = new AbortController();
    let clientDisconnected = false;

    const handleClose = () => {
        if (!res.writableEnded) {
            clientDisconnected = true;
            abortController.abort();
        }
    };

    res.on("close", handleClose);

    const initSSE = () => {
        if (res.headersSent || clientDisconnected) return;

        res.status(200);
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");

        res.flushHeaders();
    };

    const sendEvent = (event, data) => {
        if (clientDisconnected || res.writableEnded) return;

        res.write(`event: ${event}\n`);
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    const sendToken = (content) => {
        if (clientDisconnected || res.writableEnded) return;

        const normalized = content.replace(/\r\n?/g, "\n");
        const dataLines = normalized
            .split("\n")
            .map((line) => `data: ${line}`)
            .join("\n");

        res.write(`event: token\n${dataLines}\n\n`);
    };

    try {
        const { message, conversationId } = req.validated;

        const result = await runAI(message, req.user.id, conversationId, {
            signal: abortController.signal,
            onReady: initSSE,
            onChunk: (content) => {
                sendToken(content);
            },
        });

        if (!result.aborted && !clientDisconnected) {
            sendEvent("done", {
                conversationId: result.conversationId,
                message: result.message,
            });
        }

        if (!res.writableEnded) {
            res.end();
        }
    } catch (error) {
        if (abortController.signal.aborted) {
            if (!res.writableEnded) {
                res.end();
            }
            return;
        }

        if (res.headersSent) {
            if (!res.writableEnded && !clientDisconnected) {
                sendEvent("error", {
                    message: error.isOperational
                        ? error.message
                        : "Failed to generate response.",
                });
                res.end();
            }
            return;
        }

        next(error);
    } finally {
        res.off("close", handleClose);
    }
};