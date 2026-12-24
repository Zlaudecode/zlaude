export type Settings = {
  /** 'text' for messages people write (default). 'code' for source files. */
  mode?: 'text' | 'code'
  /** Words that are always hidden, like a project name. */
  hide?: string[]
  /** Words or kinds (like "AMOUNT") that are never hidden. */
  show?: string[]
}

/** Hides on the machine it runs on. Make one for each conversation. */
export declare function zlaude(settings?: Settings): {
  /** Give this to the Anthropic or OpenAI package as `fetch`. */
  fetch: typeof fetch
  /** Swaps private values for labels. */
  hide(text: string): string
  /** Puts the real values back. */
  show(text: string): string
  /** How many different values were hidden, by kind. */
  readonly hidden: Record<string, number>
}
