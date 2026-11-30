# Limepane

Limepane is a local desktop assistant built with Electron, React, TypeScript, and Vite. The Command Center can send typed prompts through OpenCode CLI. The sample commands use scripted replies.

## Run it

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Run `npm run typecheck` to check TypeScript. Use `npm run build` and then `npm start` to open the built app.

Limepane opens full screen. Press `Esc` to return to a window or `F11` to toggle full screen. Click the live orb to try the listening demo and see a rising glow in one of seven colors.

The Command Center’s bottom row shows the next two open tasks, media playback, shortcuts to Terminal, DSA Understander, and Quick Notes, and live CPU and memory usage. Check off tasks and control playback from the row or open the full tools in Activity.

Use **Activity** in the title bar to show or hide the sidebar. Limepane remembers your choice.

## Chat through OpenCode

Select **Settings → OpenCode CLI** and type a prompt in the Command Center or **Quick summon**. Limepane uses your installed OpenCode V2 CLI and its configured model. Each prompt starts a fresh text-only session. **Stop** cancels an active request and **Retry** resends the last prompt. Use the OpenCode terminal to connect a provider or select another model if your current model reaches its usage limit.

OpenCode runs in the desktop app’s main process. Its model provider receives the prompt you submit. The voice demo, example buttons, Local Qwen, and simulated failover still use scripted replies.

## Activity tools

The Activity sidebar groups recent actions, system and media controls, workspace tools, and pinned actions.

Open **PC status** or **Media controls** in the Activity panel for live Linux desktop tools. PC status shows CPU, memory, home filesystem space, and battery when available. Media controls use WirePlumber (`wpctl`) for the default output and the session bus (`busctl`) for playback in apps that expose MPRIS.

Use **Find files** to search visible file and folder names in your home directory or a folder you choose. Open a result, show it in the file manager, or pin it. **Pinned actions** are saved in the Limepane app profile. Pin a file, folder, installed app, or Focus Time.

**Screenshot to text** can capture a screen region with KDE Spectacle or read an image from the clipboard or a PNG or JPEG file. The Linux bundle includes the English OCR model and reads images locally. Edit or copy the extracted text in the dialog.

Open **To-do list** under Activity to plan tasks by weekday and due date. New tasks default to today. Choose another date or leave the task undated, and filter the list by open or completed tasks. Limepane saves the list in the local app profile.

Open **Quick Notes** under Activity to jot down a note. New notes start with today’s date. Search saved notes by text or date, and press `Ctrl+Enter` in the editor to save. Limepane saves notes in the local app profile.

Open **DSA Understander** under Activity to use the full-window lesson workspace. **Back to Limepane** returns to the Command Center. Paste a question to match a lesson, or choose a concept and edit its example. Step through binary search, Two Sum, a fixed-size sliding window, bubble sort, merge sort, breadth-first search, or Dijkstra’s shortest paths. Playback highlights the current line of pseudocode and shows the values involved in each step. Questions and examples are processed locally.

Open **Terminal workspace** under Activity to launch a separate maximized window. The left sidebar organizes shell sessions in named groups. Create a group and pick its start folder, then select it before opening a terminal. Group names and folders are saved in the local app profile. Changing a group's folder applies to new shells. You can show shells from different groups in the two split panes. Use `Ctrl+Shift+T` to open a terminal, `Ctrl+Shift+W` to close the active terminal, and `Ctrl+Shift+C` or `Ctrl+Shift+V` to copy or paste. Closing the terminal window keeps its sessions running until you quit Limepane.

Use the arrow beside a group to expand or collapse its shell list. The sidebar follows titles published by running terminal apps and uses a numbered shell label when a title is absent or cleared. In Codex, use `/rename` to name the chat and `/title` to include the thread name in the terminal title. In Claude Code, use `claude --name "Fix login"` to set a session name.

## Sports card

Switch between **F1** and **Cricket** on the Command Center. F1 uses the [Jolpica schedule](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md) and shows times in your local time zone. **Scheduled now** refers to the published race start. Cricket shows an in-progress match or an upcoming fixture from [CricAPI](https://cricketdata.org/terms-of-use/) and includes the score when available.

On the Cricket tab, choose **Add key** and paste your own [CricAPI key](https://cricketdata.org/signup.aspx). Limepane uses the desktop credential store when available. If it stores the key for this session only, set `JARVIS_CRICAPI_KEY` in the desktop app’s environment to use it across restarts. Electron fetches and caches the data locally.

## Package for Linux

Run `npm run package:linux` on Linux to build a launchable bundle under `release/`. Open the `limepane` executable inside `Limepane-linux-<architecture>`. Keep the files in that directory together when moving or sharing the app. The bundle includes the project license in `LICENSE-LIMEPANE.md` and an index of upstream notices in `third-party-licenses/README.md`.

## Command Center design previews

![The Orb and Cards v2 design reference, with the Activity sidebar and four slim glass cards](design/command-center/orb-and-cards-v2.png)

Compare other versions and layouts in the [mockup gallery](design/command-center/README.md).

## Source layout

```text
src/
  main/                                Electron window and app lifecycle
  preload/                             Bridge for window and desktop controls
  renderer/
    index.html                         Renderer document
    src/
      main.tsx                         React entry point
      app/                             App root
      features/
        command-center/                Command Center screen, orb, and sample commands
        dsa/                           Interactive algorithm lessons and 3D board
        desktop/                       PC status and media controls
        terminal/                      Dedicated terminal window, shell sidebar, and split panes
        workspace/                     File finder, pinned actions, screenshot OCR, to-do list, and notes
      styles/                          Shared base styles
prototype/local-web/                   Earlier browser-first draft
```

Keep desktop access in the Electron main process. Put each React feature's components, styles, and state alongside its screen. The prototype has its own package manifest if you need to open it separately.
