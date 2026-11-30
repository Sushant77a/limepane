export const openCodeChannels = {
  ask: 'jarvis:opencode-ask',
  stop: 'jarvis:opencode-stop',
} as const

export const maxOpenCodePromptLength = 4000

export type OpenCodeReply =
  | { status: 'success'; text: string }
  | { status: 'error'; message: string }
  | { status: 'cancelled' }

export type OpenCodeApi = {
  ask: (prompt: string) => Promise<OpenCodeReply>
  stop: () => Promise<void>
}
