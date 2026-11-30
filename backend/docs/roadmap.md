# Jarvis backend roadmap

Jarvis runs as an Electron desktop app with a local .NET backend. Electron handles typed chat through the installed OpenCode CLI. The next backend milestone is a real typed reply using Qwen on the other PC over Tailscale, with model status visible in the Command Center.

## Current API and desktop behavior

| Capability | Current behavior |
| --- | --- |
| Backend host | ASP.NET Core listens on `http://127.0.0.1:5189` by default. [Run the backend](../README.md#run-locally). |
| Liveness | `GET /health/live` returns HTTP 200, an `X-Trace-Id` header, and the response below. [Controller](../Jarvis.Presentation/Controllers/HealthController.cs). |
| API errors | Presentation has shared handlers for exceptions and invalid request bodies. The response envelope contains `message`, `status`, `statusCode`, and `data`. [Error handlers](../Jarvis.Presentation/Errors). |
| Startup and diagnostics | Serilog logs startup and correlated requests. Development hosts expose Swagger and OpenAPI, and local clients can scrape Prometheus metrics. The host validates CORS origins, trusted proxy networks, metrics networks, and rate limits at startup. [Configuration](../README.md#startup-and-diagnostics). |
| Model settings | The desktop app saves the primary and secondary model choices. Selecting **OpenCode CLI** as the primary provider enables typed chat. **Simulate primary outage** previews failover. |
| OpenCode typed chat | The Command Center and Quick summon send typed prompts to OpenCode V2 through Electron IPC. Jarvis starts a private, text-only session each time and displays the reply or provider error. **Stop** cancels the request and **Retry** resubmits it. [Desktop implementation](../../frontend/src/main/desktop/openCode.ts). |
| Desktop feature previews | Quick summon works with **Ctrl+K** inside Jarvis. Focus mode, file questions, and editable memory have interactive UI previews. Memory notes are saved in local frontend storage. |
| Clock and weather | Electron displays the desktop’s local time. The renderer fetches weather directly from Open-Meteo for the selected city. |
| PC status and media | The Linux desktop app shows live CPU, memory, home filesystem, and battery readings under **Activity**. It controls the default audio output and playback in MPRIS-compatible apps. Both features run locally in Electron. |
| File finder and pinned actions | Search visible names in the home directory or a selected folder. Open, reveal, or pin a result. Jarvis saves app, file, and folder pins and the optional focus preview pin in the Electron app profile. |
| Screenshot to text | Capture a region with KDE Spectacle, paste a screenshot from the clipboard, or choose an image. Electron reads English text locally using the bundled OCR model and lets users edit or copy the result. |
| To-do list | The desktop planner under **Activity** groups tasks by weekday and due date. It currently saves tasks in Electron's local renderer profile. The .NET API provides SQLite-backed task creation, updates, completion, deletion, and repeatable import by ID. Wiring the planner to this API is still pending. [To-do API and database path](../README.md#sqlite-and-to-do-tasks). |
| Terminal workspace | Electron opens a separate maximized window with collapsible, persistent groups and live terminal titles in the sidebar. Each group sets the start folder for its new shells, and shells from different groups can share a split view. Shells stay active when the terminal window closes and end when Jarvis quits. |

```json
{
  "message": "Jarvis is running.",
  "status": true,
  "statusCode": 200,
  "data": null
}
```

## Proposed implementation order

| Feature | Status | First working result |
| --- | --- | --- |
| Typed chat with Qwen over Tailscale | Next | A typed message in the Command Center reaches the .NET backend and returns a real Qwen reply. An unreachable host or missing model produces an error the desktop app can display. |
| Model status and response controls | Next | The Command Center shows the model handling the request and whether it is connecting, ready, or unavailable. **Stop** cancels a live reply and **Retry** resubmits a failed message. |
| OpenCode CLI provider | Implemented | Electron runs the installed OpenCode V2 CLI using its configured model. The desktop flow handles replies, missing executables, provider errors, and cancellation. |
| Secondary model failover | Planned | Choose a primary and secondary model in Settings. If the primary becomes unavailable, Jarvis switches automatically and labels replies with the active model. See [Model failover](#model-failover). |
| Quick summon | Planned | A global keyboard shortcut opens a compact command box while another app has focus. Submit a prompt through the same command flow as the main window. Verify the shortcut on Fedora KDE. |
| Desktop commands | Planned | Typing “Open VS Code” launches it on the Jarvis PC. The Activity panel records whether it succeeded. Add a focus timer with a visible countdown. |
| One-click routines | Planned | A **Start focus mode** button runs a saved sequence such as opening VS Code and starting a timer. Activity shows the outcome of each step. |
| Push-to-talk | Planned | Clicking the orb records a short prompt, transcribes it, and submits it through the typed command flow. Jarvis displays the transcript and plays the reply. |
| Ask about a file | Planned | Drop a PDF or text note into Jarvis and ask a question about it. The reply identifies the source file and cites page numbers when available. |
| Saved activity | Planned | Real command results reappear after restart. Save the timestamp, command or summary, and outcome in a local SQLite database. |
| Editable memory | Planned | Say “Remember this” to save a note or preference. Review, edit, and delete saved memories in Settings. |
| Reminders and calendar | Planned | A reminder survives restart. Adding a calendar event shows the calendar and event details for confirmation before writing. Choose the calendar source before implementing the daily briefing. |

## First milestone

1. Confirm the Qwen server’s Tailscale address, model name, and inference API. Use its actual provider protocol when implementing the adapter. Keep the endpoint in backend configuration.
2. Add a typed command endpoint in Presentation and a use case in Application. Pass the selected provider, message, and cancellation through the command flow. Handle provider timeouts with the existing response envelope and trace ID.
3. Send typed input from Electron to the loopback backend. Display the real reply and model status in the Command Center and record the outcome in Activity. Verify a successful reply, an unreachable Qwen host, and cancellation through **Stop**.

OpenCode already runs through Electron’s local CLI adapter. Keep the backend Qwen adapter independent of that process. [OpenCode CLI documentation](https://opencode.ai/docs/cli/).

## Model failover

When the primary is unreachable or times out before sending a reply, try the same message once on the configured secondary. Show that switch in the Command Center and record which model answered in Activity. If both models are unavailable, show the failure and offer **Retry**.

If the primary drops mid-reply, mark the partial reply as interrupted and route the next request to the secondary. Keep any completed desktop actions in Activity and carry their outcomes forward. Cancellation ends the active request. When the primary becomes healthy again, use it for the next new request.

## Backend boundaries

- **Presentation** owns HTTP routes, input validation, and response formatting.
- **Application** coordinates commands, chooses the selected model provider, and defines interfaces for provider calls and local actions.
- **Infrastructure** owns SQLite persistence for the to-do API and will implement the Qwen adapter. [SQLite uses for local applications](https://www.sqlite.org/whentouse.html).
- **Domain** owns rules that have meaning across requests, such as reminder timing and command outcomes.

Treat a provider reply as text or a request for a named action. Validate the action and its arguments before Jarvis launches an app or changes calendar data. The desktop OpenCode adapter sends prompts over stdin, accepts text replies, and disables tools for these sessions.

## Updating the roadmap

Add new features to the implementation table with a concrete result to verify. As work ships, record its actual API route or behavior and link to the implementation or contract. Move the first milestone section to the next feature when the current one passes its checks.
