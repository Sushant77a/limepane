using System.Diagnostics;

namespace Jarvis.Presentation.Logging;

/// <summary>
/// The id that ties a response to its log lines. Sent to every client in the <see cref="HeaderName"/>
/// header and included in exception logs so a reported failure can be traced.
/// </summary>
public static class RequestTrace
{
    public const string HeaderName = "X-Trace-Id";

    /// <summary>The W3C trace id (32 hex characters), or ASP.NET Core's request id when there is no activity.</summary>
    public static string IdOf(HttpContext context) =>
        Activity.Current?.TraceId.ToHexString() ?? context.TraceIdentifier;

    /// <summary>
    /// Adds the header when the response starts. A callback rather than setting the header now, because
    /// the exception handler clears the response's headers before writing its error body.
    /// </summary>
    public static Task AddHeader(HttpContext context, RequestDelegate next)
    {
        var traceId = IdOf(context);

        context.Response.OnStarting(() =>
        {
            context.Response.Headers[HeaderName] = traceId;
            return Task.CompletedTask;
        });

        return next(context);
    }
}
