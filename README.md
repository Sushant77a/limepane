# Jarvis

Jarvis has an Electron and React [frontend](frontend/README.md) and a .NET 11 [backend](backend/README.md). Each can run independently.

From `frontend/`, run `npm ci` then `npm run dev` to open the desktop Command Center. From `backend/`, run `dotnet run --project Jarvis.Presentation` to start the API on `http://127.0.0.1:5189`. The Command Center currently runs its demo actions in React.

The earlier browser draft is under `frontend/prototype/local-web/`.
