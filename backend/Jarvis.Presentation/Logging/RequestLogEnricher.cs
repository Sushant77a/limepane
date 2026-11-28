using Serilog;
using Serilog.Events;

namespace Jarvis.Presentation.Logging;

internal static class RequestLogEnricher
{
    public static void EnrichRequestSummary(IDiagnosticContext diagnosticContext, HttpContext context)
    {
        diagnosticContext.Set("RequestTraceId", RequestTrace.IdOf(context));
    }

    public static LogEventLevel GetLevel(HttpContext context, double _, Exception? exception)
    {
        if (exception is not null || context.Response.StatusCode >= StatusCodes.Status500InternalServerError)
        {
            return LogEventLevel.Error;
        }

        return context.Response.StatusCode < StatusCodes.Status400BadRequest
            && context.Request.Path is { Value: "/health/live" or "/metrics" }
            ? LogEventLevel.Verbose
            : LogEventLevel.Information;
    }
}
