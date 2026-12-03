import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  deleteConversationRequest,
  fetchConversationById,
  fetchConversations,
} from '@/features/companion/api/companion.api'
import {
  OBJECT_ID_REGEX,
  type CompanionConversation,
} from '@/features/companion/types/companion.types'
import { notify } from '@/lib/notifications'
import { queryKeys } from '@/lib/queryKeys'

function shouldRetryRequest(failureCount: number, error: unknown): boolean {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === 401 || status === 403 || status === 404) {
      return false
    }
  }
  return failureCount < 1
}

export function useConversationsList() {
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated')

  return useQuery({
    queryKey: queryKeys.companion.conversations,
    queryFn: fetchConversations,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    retry: shouldRetryRequest,
  })
}

export function useConversationDetail(conversationId: string | null) {
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated')
  const validId = Boolean(conversationId && OBJECT_ID_REGEX.test(conversationId))

  return useQuery({
    queryKey: queryKeys.companion.conversation(conversationId ?? ''),
    queryFn: () => fetchConversationById(conversationId!),
    enabled: isAuthenticated && validId,
    staleTime: 60 * 1000,
    retry: shouldRetryRequest,
  })
}

export function useDeleteConversationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (conversationId: string) =>
      deleteConversationRequest(conversationId),
    onSuccess: async (_message, conversationId) => {
      queryClient.setQueryData<CompanionConversation[]>(
        queryKeys.companion.conversations,
        (current) =>
          current ? current.filter((item) => item._id !== conversationId) : current,
      )
      queryClient.removeQueries({
        queryKey: queryKeys.companion.conversation(conversationId),
      })
      await queryClient.invalidateQueries({
        queryKey: queryKeys.companion.conversations,
      })
      notify.success('Conversation deleted.')
    },
    onError: () => {
      notify.error('Could not delete this conversation. Please try again.')
    },
  })
}
