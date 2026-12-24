'use client'

import { memo, type ReactNode } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { holdPartial, type Vault } from '@/lib/redact'

type Node = { type: string; value?: string; tagName?: string; properties?: Record<string, unknown>; children?: Node[] }

/** Turns every [NAME_1] in the finished tree into a <mark>, also inside code. */
function markLabels() {
  const walk = (node: Node) => {
    if (!node.children) return
    node.children = node.children.flatMap((child): Node[] => {
      if (child.type !== 'text' || !child.value) {
        walk(child)
        return [child]
      }
      return child.value.split(/(\[[A-Z]+_\d+\])/).flatMap((part, i): Node[] => {
        if (!part) return []
        const text: Node = { type: 'text', value: part }
        return i % 2 === 1 ? [{ type: 'element', tagName: 'mark', properties: {}, children: [text] }] : [text]
      })
    })
  }
  return walk
}

/** Claude's answer, with the real values put back in by the browser. Yellow means put back. */
export const Answer = memo(function Answer({ text, streaming, vault }: { text: string; streaming: boolean; vault: Vault }) {
  const value = (children: ReactNode) => (typeof children === 'string' ? (vault.value(children) ?? children) : children)
  return (
    <div className="answer break-words">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[() => markLabels() as never]}
        components={{
          mark: ({ children }) => <mark title="Put back by your browser. Claude never saw it.">{value(children)}</mark>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer noopener nofollow">
              {children}
            </a>
          ),
          // A picture address in an answer could be used to leak what you wrote.
          img: ({ alt }) => <span>{alt}</span>,
        }}
      >
        {streaming ? holdPartial(text) : text}
      </Markdown>
    </div>
  )
})
