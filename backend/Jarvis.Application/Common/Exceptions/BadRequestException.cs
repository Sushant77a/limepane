namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 400 Bad Request.</b>
/// The request cannot be interpreted at all, for example a cursor that was not issued by the server.
/// Field-level problems are <see cref="RequestValidationException"/>, not this.
/// </summary>
public sealed class BadRequestException(string message = "The request could not be understood.")
    : AppException(400, message);
