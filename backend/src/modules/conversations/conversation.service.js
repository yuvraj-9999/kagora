import AppError from "../../shared/errors/AppError.js";
import * as conversationRepository from "./conversation.repository.js";

export const createConversation = async (userId, message) => {
    const title = message.trim().slice(0,100);

    return conversationRepository.create({
        userId,
        title,
    });
};

export const getConversationById = async (userId, conversationId) => {
    const conversation = await conversationRepository.findById(
        userId,
        conversationId,
    );

    if(!conversation){
        throw new AppError("Conversation not found", 404);
    }

    return conversation;
};

export const getConversations = async (userId) => {
    const conversations = await conversationRepository.findAllByUserId(userId);

    return conversations;
};

export const addMessage = async (conversationId, userId, message) => {
    const conversation = await conversationRepository.findById(userId, conversationId);

    if(!conversation){
        throw new AppError("Conversation not found", 404);
    }

    return conversationRepository.addMessage(
        conversationId,
        message,
    );
};

export const deleteConversation = async (userId, conversationId) => {
    const conversation = await conversationRepository.findById(userId, conversationId);

    if(!conversation){
        throw new AppError("Conversation not found", 404);
    }

    await conversationRepository.remove(conversationId);

    return {
        message: "Conversation deleted successfully",
    };
};

export const updateConversationSummary = async ( conversationId, userId, expectedSummaryUpToMessageId, summary, summaryUpToMessageId ) => {
    const conversation = await conversationRepository.findById( userId, conversationId );

    if(!conversation){
        throw new AppError("Conversation not found", 404);
    }

    return conversationRepository.updateSummary(
        conversationId,
        expectedSummaryUpToMessageId,
        summary,
        summaryUpToMessageId,
    );
};