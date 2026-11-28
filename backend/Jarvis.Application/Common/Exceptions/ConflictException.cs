namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 409 Conflict.</b>
/// The request is valid but clashes with the current state of the resource.
/// </summary>
public sealed class ConflictException(
    string message = "The request conflicts with the current state.",
    Exception? innerException = null)
    : AppException(409, message, innerException);
