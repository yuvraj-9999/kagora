import ReactMarkdown from 'react-markdown'
import { Link } from 'react-router'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/cn'

interface CompanionMarkdownProps {
  content: string
  className?: string
}

function resolveSafeHref(rawHref: string | undefined): {
  type: 'internal' | 'external' | 'unsafe'
  href: string
} {
  if (!rawHref) return { type: 'unsafe', href: '' }
  const trimmed = rawHref.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return { type: 'internal', href: trimmed }
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { type: 'external', href: parsed.toString() }
    }
  } catch {
    // Reject malformed or dangerous schemes (e.g. javascript:, data:).
  }
  return { type: 'unsafe', href: '' }
}

export function CompanionMarkdown({ content, className }: CompanionMarkdownProps) {
  return (
    <div
      className={cn(
        'text-[15px] leading-[1.75] text-moonstone-secondary break-words',
        '[&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-5 mb-2 font-display text-2xl leading-snug text-moonstone">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="mt-5 mb-2 font-display text-xl leading-snug text-moonstone">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="mt-4 mb-1.5 font-sans text-base font-semibold text-moonstone">
              {children}
            </h4>
          ),
          h4: ({ children }) => (
            <h5 className="mt-3 mb-1 font-sans text-sm font-semibold text-moonstone">
              {children}
            </h5>
          ),
          p: ({ children }) => <p className="my-3">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-semibold text-moonstone">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-moonstone/90">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-1.5 pl-5 marker:text-verdant-soft">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-3 list-decimal space-y-2 pl-5 marker:text-copper">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-1">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-2 border-verdant-muted pl-4 text-moonstone-muted italic">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-5 border-hairline" />,
          a: ({ href, children }) => {
            const safe = resolveSafeHref(href)
            if (safe.type === 'internal') {
              return (
                <Link
                  to={safe.href}
                  className="font-medium text-verdant-soft underline decoration-hairline-verdant underline-offset-4 transition-colors hover:text-moonstone"
                >
                  {children}
                </Link>
              )
            }
            if (safe.type === 'external') {
              return (
                <a
                  href={safe.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-verdant-soft underline decoration-hairline-verdant underline-offset-4 transition-colors hover:text-moonstone"
                >
                  {children}
                </a>
              )
            }
            return <span className="text-moonstone">{children}</span>
          },
          pre: ({ children }) => (
            <pre className="my-4 overflow-x-auto rounded-[4px] border border-hairline bg-nocturne-surface p-3.5 text-xs leading-relaxed text-moonstone">
              {children}
            </pre>
          ),
          code: ({ className: codeClassName, children }) => {
            const isBlock = Boolean(codeClassName?.includes('language-'))
            if (isBlock) {
              return <code className={cn('font-mono', codeClassName)}>{children}</code>
            }
            return (
              <code className="rounded-[3px] border border-hairline bg-nocturne-surface px-1.5 py-0.5 font-mono text-[13px] text-moonstone">
                {children}
              </code>
            )
          },
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-[4px] border border-hairline">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-hairline bg-nocturne-surface text-moonstone">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 font-medium text-moonstone">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-hairline/70 px-3.5 py-2.5 text-moonstone-secondary">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
