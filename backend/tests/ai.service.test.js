import test, { mock } from "node:test";
import assert from "node:assert/strict";

function resetMocks() {
    agentStream.mock.resetCalls();
    buildContext.mock.resetCalls();
    createConversation.mock.resetCalls();
    getConversationById.mock.resetCalls();
    addMessage.mock.resetCalls();
    queueAdd.mock.resetCalls();
}

// Mock dependencies before importing ai.service.js

const agentStream = mock.fn();

mock.module("../src/ai/agents/agent.js", {
    namedExports: {
        agent: {
            stream: agentStream,
        },
    },
});

const buildContext = mock.fn();

mock.module("../src/ai/context/context.manager.js", {
    namedExports: {
        buildContext,
    },
});

const createConversation = mock.fn();
const getConversationById = mock.fn();
const addMessage = mock.fn();

mock.module("../src/modules/conversations/conversation.service.js", {
    namedExports: {
        createConversation,
        getConversationById,
        addMessage,
    },
});

const queueAdd = mock.fn();

mock.module("../src/ai/jobs/summarization.queue.js", {
    namedExports: {
        summarizationQueue: {
            add: queueAdd,
        },
    },
});

const { runAI } = await import("../src/ai/ai.service.js");

import { AIMessageChunk } from "@langchain/core/messages";

async function* createStream(chunks) {
    for (const content of chunks) {
        yield [
            new AIMessageChunk({ content }),
            { langgraph_node: "model_request" },
        ];
    }
}

test("runAI streams and saves a normal response", async () => {
    const conversationId = "conversation-123";
    const userId = "user-123";

    const chunks = [
        "Shutter Island ",
        "is a psychological thriller.",
    ];

    const expectedResponse = chunks.join("");

    // Configure our mocked dependencies.
    createConversation.mock.mockImplementation(async () => ({
        _id: conversationId,
    }));

    buildContext.mock.mockImplementation(async () => ({
        messages: [],
        needsCompaction: false,
    }));

    agentStream.mock.mockImplementation(async () =>
        createStream(chunks)
    );

    const streamedChunks = [];

    const result = await runAI(
        "Tell me about Shutter Island.",
        userId,
        undefined,
        {
            onChunk: (content) => {
                streamedChunks.push(content);
            },
        }
    );

    // Verify streaming.
    assert.equal(
        streamedChunks.join(""),
        expectedResponse
    );

    // Verify the final response.
    assert.equal(result.conversationId, conversationId);
    assert.deepEqual(result.message, {
        role: "assistant",
        content: expectedResponse,
    });

    // Verify that the user and assistant messages were saved.
    const savedMessages = addMessage.mock.calls.map(
        (call) => call.arguments[2]
    );

    assert.deepEqual(savedMessages, [
        {
            role: "user",
            content: "Tell me about Shutter Island.",
        },
        {
            role: "assistant",
            content: expectedResponse,
        },
    ]);

    // No summarization should be queued.
    assert.equal(queueAdd.mock.callCount(), 0);
});

test("runAI blocks credentials and does not save the assistant response", async () => {
    resetMocks();

    const conversationId = "conversation-456";
    const userId = "user-456";

    createConversation.mock.mockImplementation(async () => ({
        _id: conversationId,
    }));

    buildContext.mock.mockImplementation(async () => ({
        messages: [],
        needsCompaction: false,
    }));

    const credential =
        "Bearer abcdefghijklmnopqrstuvwxyz123456";

    agentStream.mock.mockImplementation(async () =>
        createStream([
            "Here is your credential: ",
            credential,
        ])
    );

    const streamedChunks = [];

    await assert.rejects(
        runAI(
            "Show me a credential.",
            userId,
            undefined,
            {
                onChunk: (content) => {
                    streamedChunks.push(content);
                },
            }
        ),
        (error) => {
            assert.equal(
                error.message,
                "Sensei couldn't safely complete this response. Please try again."
            );

            assert.equal(error.isOperational, true);

            return true;
        }
    );

    // The credential must never reach the frontend.
    assert.equal(
        streamedChunks.join("").includes(credential),
        false
    );

    // Only the user's message should have been saved.
    const savedMessages = addMessage.mock.calls.map(
        (call) => call.arguments[2]
    );

    assert.deepEqual(savedMessages, [
        {
            role: "user",
            content: "Show me a credential.",
        },
    ]);

    // No summarization should be queued.
    assert.equal(queueAdd.mock.callCount(), 0);
});

test("runAI releases harmless buffered text when the stream finishes", async () => {
    resetMocks();

    const conversationId = "conversation-789";
    const userId = "user-789";

    createConversation.mock.mockImplementation(async () => ({
        _id: conversationId,
    }));

    buildContext.mock.mockImplementation(async () => ({
        messages: [],
        needsCompaction: false,
    }));

    agentStream.mock.mockImplementation(async () =>
        createStream(["The word Bear"])
    );

    const streamedChunks = [];

    const result = await runAI(
        "Tell me something.",
        userId,
        undefined,
        {
            onChunk: (content) => {
                streamedChunks.push(content);
            },
        }
    );

    assert.equal(
        streamedChunks.join(""),
        "The word Bear"
    );

    assert.deepEqual(result.message, {
        role: "assistant",
        content: "The word Bear",
    });

    assert.equal(addMessage.mock.callCount(), 2);
});

test("runAI does not save an assistant response when the stream is aborted", async () => {
    resetMocks();

    const conversationId = "conversation-aborted";
    const userId = "user-aborted";

    const abortController = new AbortController();

    createConversation.mock.mockImplementation(async () => ({
        _id: conversationId,
    }));

    buildContext.mock.mockImplementation(async () => ({
        messages: [],
        needsCompaction: false,
    }));

    agentStream.mock.mockImplementation(async () => {
        async function* interruptedStream() {
            yield [
                new AIMessageChunk({ content: "A".repeat(100) }),
                { langgraph_node: "model_request" },
            ];

            // Simulate the client disconnecting.
            abortController.abort();

            yield [
                new AIMessageChunk({ content: "This should not be processed." }),
                { langgraph_node: "model_request" },
            ];
        }

        return interruptedStream();
    });

    const streamedChunks = [];

    const result = await runAI(
        "Tell me about a movie.",
        userId,
        undefined,
        {
            signal: abortController.signal,
            onChunk: (content) => {
                streamedChunks.push(content);
            },
        }
    );

    // The service should report an aborted response.
    assert.equal(result.aborted, true);
    assert.equal(result.message, null);
    assert.equal(result.conversationId, conversationId);

    // The second chunk must never reach the frontend.
    assert.equal(
        streamedChunks.join("").includes("This should not be processed."),
        false
    );

    // Only the user's message should be saved.
    const savedMessages = addMessage.mock.calls.map(
        (call) => call.arguments[2]
    );

    assert.deepEqual(savedMessages, [
        {
            role: "user",
            content: "Tell me about a movie.",
        },
    ]);

    assert.equal(queueAdd.mock.callCount(), 0);
});

test("runAI rejects an empty model response", async () => {
    resetMocks();

    const conversationId = "conversation-empty";
    const userId = "user-empty";

    createConversation.mock.mockImplementation(async () => ({
        _id: conversationId,
    }));

    buildContext.mock.mockImplementation(async () => ({
        messages: [],
        needsCompaction: false,
    }));

    agentStream.mock.mockImplementation(async () =>
        createStream([])
    );

    await assert.rejects(
        runAI(
            "Tell me about a movie.",
            userId,
            undefined
        ),
        (error) => {
            assert.equal(
                error.message,
                "Failed to generate response."
            );

            assert.equal(error.statusCode, 502);

            return true;
        }
    );

    // Only the user's message should have been saved.
    const savedMessages = addMessage.mock.calls.map(
        (call) => call.arguments[2]
    );

    assert.deepEqual(savedMessages, [
        {
            role: "user",
            content: "Tell me about a movie.",
        },
    ]);

    assert.equal(queueAdd.mock.callCount(), 0);
});

test("runAI uses an existing conversation owned by the user", async () => {
    resetMocks();

    const conversationId = "existing-conversation";
    const userId = "user-existing";

    getConversationById.mock.mockImplementation(async (id, requestedId) => {
        assert.equal(id, userId);
        assert.equal(requestedId, conversationId);

        return {
            _id: conversationId,
        };
    });

    buildContext.mock.mockImplementation(async () => ({
        messages: [],
        needsCompaction: false,
    }));

    agentStream.mock.mockImplementation(async () =>
        createStream(["A great psychological thriller."])
    );

    const result = await runAI(
        "Recommend a thriller.",
        userId,
        conversationId
    );

    assert.equal(result.conversationId, conversationId);

    assert.equal(getConversationById.mock.callCount(), 1);
    assert.equal(createConversation.mock.callCount(), 0);

    assert.equal(addMessage.mock.callCount(), 2);
});