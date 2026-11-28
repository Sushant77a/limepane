using Jarvis.Application.Common.ResponseWrappers;

namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// Base for expected, client-facing failures thrown by Application and Infrastructure code.
/// Each subclass fixes its own <see cref="StatusCode"/>; Presentation uses it to build the response.
/// Only 4xx codes are allowed:
/// anything unexpected is not an <see cref="AppException"/> and becomes a generic 500.
/// <see cref="Exception.Message"/> is sent to the client, so it must be safe to show: no ids of other
/// users' data, no SQL, no stack details.
/// </summary>
public abstract class AppException : Exception
{
    protected AppException(int statusCode, string message, Exception? innerException = null)
        : base(message, innerException)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(message);
        ResponseStatusCodes.EnsureClientError(statusCode);

        if (statusCode == ResponseStatusCodes.UnprocessableEntity && this is not RequestValidationException)
        {
            throw new ArgumentException(
                $"422 carries field errors; throw {nameof(RequestValidationException)} instead.", nameof(statusCode));
        }

        StatusCode = statusCode;
    }

    /// <summary>The HTTP status code this failure is sent with.</summary>
    public int StatusCode { get; }
}
