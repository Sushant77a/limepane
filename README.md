# Limepane (Preview)

Limepane is a personal desktop assistant for Linux, built with Electron, React, and TypeScript. Its Command Center brings everyday tools into one app.

Limepane is currently in preview. Features and setup may change as development continues.

- Organize real shell sessions in saved terminal groups and work across split panes.
- Manage local tasks, notes, and pinned apps, files, and folders.
- Search for files, extract text from screenshots, and step through interactive DSA lessons.
- Check system usage, control media, and follow Formula 1 and cricket from the dashboard.
- Send typed prompts through a configured OpenCode CLI.

The separate ASP.NET Core backend provides a SQLite-backed to-do API. The desktop app can run on its own. [Desktop guide](frontend/README.md) · [API guide](backend/README.md)

## Install and run on Linux

Install Git and Node.js 22.12 or later with npm. Clone the repository and install the desktop dependencies.

```sh
git clone https://github.com/Sushant77a/jarvis.git limepane
cd limepane/frontend
npm ci
```

Use `npm run dev` to open the development app. These commands build and launch the standalone Linux bundle.

```sh
npm run package:linux
./release/Limepane-linux-$(node -p 'process.arch')/limepane
```

Keep the entire bundle directory together when you move it. For typed AI chat, install and configure OpenCode, then select **OpenCode CLI** in Limepane Settings.

## Run the optional API

Install the .NET 11 SDK. From the repository root, run:

```sh
cd backend
dotnet run --project Jarvis.Presentation
```

The API listens locally at `http://127.0.0.1:5189`. Check it with `curl http://127.0.0.1:5189/health/live`.

## License

Anyone may use, fork, and modify Limepane for free, including for commercial purposes. You may share original or modified copies for free if you include the license and copyright notices. Selling copies or distributing them as part of a paid product, bundle, or subscription requires separate permission. [Limepane Software License 1.0](LICENSE.md)

Third-party components retain their upstream licenses. External data services have their own terms.

- Weather data comes from Open-Meteo under CC BY 4.0. Limepane rounds temperatures and uses GeoNames location data via Open-Meteo. The free Open-Meteo API is for noncommercial use. [Weather data license](https://open-meteo.com/en/licence) · [API terms](https://open-meteo.com/en/terms) · [GeoNames](https://www.geonames.org/)
- Formula 1 schedule data comes from Jolpica-F1 under CC BY-NC-SA 4.0. Cricket data comes from CricAPI, which requires your own API key. [Jolpica-F1 terms](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md) · [CricAPI terms](https://cricketdata.org/terms-of-use/)

## Contact

For questions about Limepane or its license, email Sushant at [sushant.77a@gmail.com](mailto:sushant.77a@gmail.com).
