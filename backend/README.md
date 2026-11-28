# Jarvis backend

This solution follows SprintLearning’s four project boundaries and shared build conventions.

See the [backend roadmap](docs/roadmap.md) for the current API, implementation order, and acceptance checks for upcoming features.

| Project | Owns |
| --- | --- |
| `Jarvis.Domain` | Business entities, value types, and rules |
| `Jarvis.Application` | Use cases, contracts, and shared validation |
| `Jarvis.Infrastructure` | Implementations of Application interfaces and external adapters |
| `Jarvis.Presentation` | ASP.NET Core host, controllers, error responses, and request tracing |

Domain has no project dependencies. Application references Domain. Infrastructure references Application and Domain. Presentation starts the host and references Infrastructure.

The shared build props enable nullable reference types and treat warnings as errors. Put NuGet package versions in `Directory.Packages.props`. Keep future backend test projects under `tests/`.

## Run locally

Use the .NET 11 SDK. From this directory:

```sh
dotnet build Jarvis.Solution.sln
dotnet run --project Jarvis.Presentation
```

`GET http://127.0.0.1:5189/health/live` checks the host and returns an `X-Trace-Id` header. Its response uses the same envelope as the shared error handler.

## Startup and diagnostics

Set `ASPNETCORE_ENVIRONMENT=Development` when starting the host to enable Swagger UI at `/swagger` and the OpenAPI document at `/openapi/v1.json`. OpenTelemetry exposes ASP.NET Core, HTTP client, and .NET runtime metrics at `/metrics` for loopback callers and the networks listed in `Metrics:AllowedNetworks`.

Serilog writes console messages and rolling files. Development uses text and other environments use compact JSON. `Serilog:LogDirectory` controls the file location and defaults to `Logs` under the API content root. Request summaries include the `X-Trace-Id` value for correlation.

The defaults in [appsettings.json](Jarvis.Presentation/appsettings.json) allow explicit CORS origins and trusted proxy networks to be configured. `RateLimit:RequestsPerMinute` controls the per-IP request limit, and liveness is exempt. Kestrel accepts request bodies up to 1 MiB. HTTPS redirection activates when `ASPNETCORE_HTTPS_PORT` is configured.
