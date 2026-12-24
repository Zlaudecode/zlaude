'use client'

import type { Overrides } from './redact'

/** Carries a message from the front page to the chat. In memory only, never in the address bar. */
let draft: { text: string; overrides: Overrides } | null = null

export function stashDraft(text: string, overrides: Overrides) {
  draft = { text, overrides }
}

export function peekDraft() {
  return draft
}

export function clearDraft() {
  draft = null
}
