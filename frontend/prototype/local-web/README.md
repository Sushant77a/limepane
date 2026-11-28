# Jarvis

Jarvis is a local web assistant for Linux. The Command Center has a frosted-glass interface, an animated orb, and an activity feed.

## Start Jarvis

Requires Node.js 22 or later and npm.

```sh
npm ci
npm start
```

Open [Jarvis](http://127.0.0.1:4173) while the server is running. If the port is in use, start it with `JARVIS_PORT=4174 npm start` and use the URL printed in the terminal.

## Try the first commands

- Type `Open VS Code` or use its shortcut to open a new VS Code window. The `code` command needs to be on the server's PATH.
- Type `Set a 5-minute timer` or use the timer shortcut. Timers count down while the page is open and accept seconds or minutes.
- Tune the background, orb, and accent with the swatches below the Command Center. The browser remembers these preferences.

The local server listens on `127.0.0.1` and handles the VS Code launch. Microphone input, AI replies, and calendar integration are future milestones.
