export interface ParsedSSEEvent {
  event: string
  data: string
}

/**
 * Stateful incremental Server-Sent Events parser compliant with CRLF, LF,
 * multi-line data fields, and arbitrary network chunk boundaries.
 */
export function createSSEParser(onEvent: (event: ParsedSSEEvent) => void) {
  let buffer = ''
  let eventName = ''
  let dataLines: string[] = []

  const dispatchCurrentEvent = () => {
    if (dataLines.length === 0 && eventName === '') {
      return
    }

    onEvent({
      event: eventName || 'message',
      data: dataLines.join('\n'),
    })

    eventName = ''
    dataLines = []
  }

  const processLine = (line: string) => {
    if (line === '') {
      dispatchCurrentEvent()
      return
    }

    if (line.startsWith(':')) {
      return
    }

    const colonIndex = line.indexOf(':')
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex)
    let value = colonIndex === -1 ? '' : line.slice(colonIndex + 1)

    if (value.startsWith(' ')) {
      value = value.slice(1)
    }

    if (field === 'event') {
      eventName = value
    } else if (field === 'data') {
      dataLines.push(value)
    }
  }

  const drainBuffer = (isFinal: boolean) => {
    // Hold a trailing CR at chunk boundary until we see if the next chunk starts with LF.
    let processLimit = buffer.length
    if (!isFinal && buffer.endsWith('\r')) {
      processLimit = buffer.length - 1
    }

    let cursor = 0
    while (cursor < processLimit) {
      const ch = buffer[cursor]
      if (ch === '\r') {
        const line = buffer.slice(0, cursor)
        if (cursor + 1 < buffer.length && buffer[cursor + 1] === '\n') {
          buffer = buffer.slice(cursor + 2)
          processLimit -= cursor + 2
        } else {
          buffer = buffer.slice(cursor + 1)
          processLimit -= cursor + 1
        }
        processLine(line)
        cursor = 0
        continue
      }

      if (ch === '\n') {
        const line = buffer.slice(0, cursor)
        buffer = buffer.slice(cursor + 1)
        processLimit -= cursor + 1
        processLine(line)
        cursor = 0
        continue
      }

      cursor += 1
    }

    if (isFinal) {
      if (buffer.length > 0) {
        processLine(buffer)
        buffer = ''
      }
      dispatchCurrentEvent()
    }
  }

  return {
    feed(chunk: string) {
      if (!chunk) return
      buffer += chunk
      drainBuffer(false)
    },
    flush() {
      drainBuffer(true)
    },
  }
}
