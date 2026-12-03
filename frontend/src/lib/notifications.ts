import toast, { type ToastOptions } from 'react-hot-toast'

type NotifyKind = 'success' | 'error' | 'loading'

interface NotifyOptions {
  id?: string
  duration?: number
}

interface PromiseMessages<T> {
  loading: string
  success: string | ((data: T) => string)
  error: string | ((error: unknown) => string)
}

const DEFAULT_DURATIONS: Record<NotifyKind, number> = {
  success: 4000,
  error: 5500,
  loading: Infinity,
}

function sanitizeMessage(raw: string, fallback: string): string {
  const firstLine = raw.split(/\r?\n/)[0]?.trim() ?? ''
  if (!firstLine) {
    return fallback
  }

  // Never leak Bearer tokens or JWT segments through user-facing notifications.
  if (/\bBearer\s+[A-Za-z0-9\-._~+/]+=*/i.test(firstLine) || /\beyJ[A-Za-z0-9_-]{8,}\./.test(firstLine)) {
    return fallback
  }

  return firstLine.length > 180 ? `${firstLine.slice(0, 177)}...` : firstLine
}

function buildDedupId(kind: NotifyKind, message: string): string {
  const normalized = message.trim().toLowerCase().replace(/\s+/g, ' ')
  return `kagora:${kind}:${normalized}`
}

function toToastOptions(kind: NotifyKind, message: string, options?: NotifyOptions): ToastOptions {
  return {
    id: options?.id ?? buildDedupId(kind, message),
    duration: options?.duration ?? DEFAULT_DURATIONS[kind],
  }
}

export const notify = {
  success(message: string, options?: NotifyOptions): string {
    const safe = sanitizeMessage(message, 'Completed.')
    return toast.success(safe, toToastOptions('success', safe, options))
  },

  error(message: string, options?: NotifyOptions): string {
    const safe = sanitizeMessage(message, 'Something went wrong. Please try again.')
    return toast.error(safe, toToastOptions('error', safe, options))
  },

  loading(message: string, options?: NotifyOptions): string {
    const safe = sanitizeMessage(message, 'Working...')
    return toast.loading(safe, toToastOptions('loading', safe, options))
  },

  promise<T>(
    promise: Promise<T>,
    messages: PromiseMessages<T>,
    options?: NotifyOptions,
  ): Promise<T> {
    return toast.promise(
      promise,
      {
        loading: sanitizeMessage(messages.loading, 'Working...'),
        success: (data) => {
          const text =
            typeof messages.success === 'function' ? messages.success(data) : messages.success
          return sanitizeMessage(text, 'Completed.')
        },
        error: (err) => {
          const text =
            typeof messages.error === 'function' ? messages.error(err) : messages.error
          return sanitizeMessage(text, 'Something went wrong. Please try again.')
        },
      },
      options?.id ? { id: options.id } : undefined,
    )
  },

  dismiss(id?: string): void {
    toast.dismiss(id)
  },
}
