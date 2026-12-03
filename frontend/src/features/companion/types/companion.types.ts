export const MAX_COMPANION_MESSAGE_LENGTH = 500
export const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

export type CompanionMessageRole = 'user' | 'assistant'

export interface CompanionMessage {
  _id?: string
  role: CompanionMessageRole
  content: string
}

export interface CompanionConversation {
  _id: string
  userId?: string
  title: string
  summary?: string
  summaryUpToMessageId?: string | null
  messages: CompanionMessage[]
  createdAt?: string
  updatedAt?: string
}

export interface CompanionStreamDonePayload {
  conversationId: string
  message: CompanionMessage
}

export interface CompanionStreamErrorPayload {
  message?: string
}

export interface CompanionActiveStream {
  runId: number
  targetConversationKey: string
  userPrompt: string
  streamedContent: string
  phase: 'thinking' | 'streaming' | 'aborted' | 'error'
  errorMessage?: string
}
