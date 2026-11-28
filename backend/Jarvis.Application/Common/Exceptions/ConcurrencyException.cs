namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 412 Precondition Failed.</b>
/// The caller's <c>If-Match</c> version no longer matches the resource: someone changed it since the caller
/// read it. Distinct from <see cref="ConflictException"/> because the fix is different: re-read and retry.
/// </summary>
public sealed class ConcurrencyException(
    string message = "The resource was changed by someone else. Reload it and try again.",
    Exception? innerException = null)
    : AppException(412, message, innerException);
