export const modelNames = {
  'local-qwen': 'Local Qwen',
  'opencode-cli': 'OpenCode CLI',
}

export type ModelProvider = keyof typeof modelNames

export type ModelPreferences = {
  primary: ModelProvider
  secondary: ModelProvider | null
}

const primaryKey = 'jarvis.model-provider'
const secondaryKey = 'jarvis.secondary-model-provider'

export function isModelProvider(value: string | null): value is ModelProvider {
  return value === 'local-qwen' || value === 'opencode-cli'
}

export function readModelPreferences(): ModelPreferences {
  try {
    const primary = localStorage.getItem(primaryKey)
    const secondary = localStorage.getItem(secondaryKey)
    const selected = isModelProvider(primary) ? primary : 'local-qwen'
    return {
      primary: selected,
      secondary: isModelProvider(secondary) && secondary !== selected ? secondary : null,
    }
  } catch {
    return { primary: 'local-qwen', secondary: null }
  }
}

export function saveModelPreferences(preferences: ModelPreferences) {
  try {
    localStorage.setItem(primaryKey, preferences.primary)
    if (preferences.secondary) {
      localStorage.setItem(secondaryKey, preferences.secondary)
    } else {
      localStorage.removeItem(secondaryKey)
    }
  } catch {
    // Preferences remain available in the current session.
  }
}
