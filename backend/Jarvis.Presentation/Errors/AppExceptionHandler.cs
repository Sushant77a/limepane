using Microsoft.AspNetCore.Diagnostics;
using Jarvis.Application.Common.Exceptions;
using Jarvis.Application.Common.ResponseWrappers;
using Jarvis.Presentation.Logging;

namespace Jarvis.Presentation.Errors;

/// <summary>
/// Central handler for every exception that escapes a request. An
/// <see cref="AppException"/> becomes its own 4xx envelope, as does a <see cref="BadHttpRequestException"/>
/// (a request the server could not read); anything else is logged with its stack
/// trace and becomes a generic 500, so no internal detail reaches the client.
/// </summary>
internal sealed class AppExceptionHandler(ILogger<AppExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        // The client went away; there is nobody to answer and nothing went wrong on our side.
        if (exception is OperationCanceledException && httpContext.RequestAborted.IsCancellationRequested)
        {
            logger.LogDebug("Request {Method} {Route} was cancelled by the client", httpContext.Request.Method, RouteOf(httpContext));
            return true;
        }

        // The same id the client receives in the X-Trace-Id header.
        var traceId = RequestTrace.IdOf(httpContext);
        ApiResponse response;

        if (exception is AppException appException)
        {
            response = AppExceptionMapping.ToResponse(appException);

            // Log exception types for expected failures. Inner messages may contain private values.
            logger.LogWarning(
                "{Method} {Route} failed with {StatusCode} {ExceptionType} (inner {InnerExceptionType}, trace {TraceId})",
                httpContext.Request.Method, RouteOf(httpContext), response.StatusCode, appException.GetType().Name,
                appException.InnerException?.GetType().Name ?? "none", traceId);
        }
        else if (exception is BadHttpRequestException badRequest)
        {
            // The client sent a request the server could not read; not a bug on our side.
            response = AppExceptionMapping.ToResponse(badRequest);

            logger.LogWarning(
                "{Method} {Route} failed with {StatusCode}: the request could not be read (trace {TraceId})",
                httpContext.Request.Method, RouteOf(httpContext), response.StatusCode, traceId);
        }
        else
        {
            response = AppExceptionMapping.Unexpected();

            logger.LogError(
                exception,
                "{Method} {Route} failed with an unhandled exception (trace {TraceId})",
                httpContext.Request.Method, RouteOf(httpContext), traceId);
        }

        httpContext.Response.StatusCode = response.StatusCode;
        await httpContext.Response.WriteAsJsonAsync(response, cancellationToken);

        return true;
    }

    // The exception feature preserves the route template after the error middleware resets the endpoint.
    private static string RouteOf(HttpContext httpContext) =>
        (httpContext.Features.Get<IExceptionHandlerFeature>()?.Endpoint as RouteEndpoint)?.RoutePattern.RawText
        ?? "(no matched route)";
}
