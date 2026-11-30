import { useId, useRef } from 'react'
import { Network, Settings, SquareTerminal, X } from 'lucide-react'
import { isModelProvider, modelNames, type ModelPreferences } from './modelPreferences'
import './model-settings.css'

const providers = [
  {
    value: 'local-qwen',
    description: 'Preview a Qwen connection over Tailscale.',
    Icon: Network,
  },
  {
    value: 'opencode-cli',
    description: 'Preview a connection to the OpenCode CLI.',
    Icon: SquareTerminal,
  },
] as const

type ModelSettingsProps = {
  preferences: ModelPreferences
  primaryOffline: boolean
  onPreferencesChange: (preferences: ModelPreferences) => void
  onPrimaryOfflineChange: (offline: boolean) => void
}

export function ModelSettings({ preferences, primaryOffline, onPreferencesChange, onPrimaryOfflineChange }: ModelSettingsProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  return (
    <>
      <button
        type="button"
        className="jr-settings-trigger"
        aria-label="Settings"
        aria-haspopup="dialog"
        title="Settings"
        onClick={() => dialog.current?.showModal()}
      >
        <Settings aria-hidden="true" />
        <span>Settings</span>
      </button>
      <dialog ref={dialog} className="jr-dialog" data-tone="violet" aria-labelledby={titleId}>
        <header className="jr-dialog-header">
          <h2 id={titleId}>Settings</h2>
          <button
            type="button"
            className="jr-dialog-close"
            aria-label="Close settings"
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <fieldset className="jr-model-options">
          <legend>Model</legend>
          {providers.map(({ value, description, Icon }) => (
            <label key={value} className="jr-model-option">
              <span className="jr-model-icon"><Icon aria-hidden="true" /></span>
              <span className="jr-model-copy">
                <strong>{modelNames[value]}</strong>
                <small id={`${titleId}-${value}-description`}>{description}</small>
              </span>
              <input
                type="radio"
                name="model-provider"
                value={value}
                aria-label={modelNames[value]}
                aria-describedby={`${titleId}-${value}-description`}
                checked={preferences.primary === value}
                onChange={() => onPreferencesChange({
                  primary: value,
                  secondary: preferences.secondary === value ? null : preferences.secondary,
                })}
              />
            </label>
          ))}
        </fieldset>
        <div className="jr-model-failover">
          <label className="jr-preview-field">
            Secondary model
            <select
              value={preferences.secondary ?? ''}
              onChange={(event) => {
                const value = event.target.value
                onPreferencesChange({ ...preferences, secondary: isModelProvider(value) ? value : null })
              }}
            >
              <option value="">None</option>
              {providers.filter(({ value }) => value !== preferences.primary).map(({ value }) => (
                <option key={value} value={value}>{modelNames[value]}</option>
              ))}
            </select>
          </label>
          <label className="jr-model-simulate">
            <input
              type="checkbox"
              checked={primaryOffline}
              onChange={(event) => onPrimaryOfflineChange(event.target.checked)}
            />
            Simulate primary outage
          </label>
        </div>
        <p className="jr-dialog-note">This build uses scripted replies. Model selection and failover are previews. Your choices are saved on this device.</p>
      </dialog>
    </>
  )
}
