namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 429 Too Many Requests.</b>
/// An application rule limits how often the caller may perform this operation.
/// </summary>
public sealed class TooManyRequestsException(string message = "Too many requests. Try again later.")
    : AppException(429, message);
