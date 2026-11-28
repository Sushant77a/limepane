using Jarvis.Application.Common.Exceptions;
using Jarvis.Application.Common.ResponseWrappers;

namespace Jarvis.Presentation.Errors;

/// <summary>
/// Turns an <see cref="AppException"/> into its envelope. The status code comes from the exception
/// itself (<see cref="AppException.StatusCode"/>, always 4xx). The exception middleware also uses
/// <see cref="Unexpected"/> for unexpected failures.
/// </summary>
internal static class AppExceptionMapping
{
    private const string _unexpectedErrorMessage = "An unexpected error occurred.";

    public static ApiResponse ToResponse(AppException exception) =>
        exception is RequestValidationException validation
            ? ApiResponse.ValidationFailure(validation.Errors.Errors, validation.Message)
            : ApiResponse.Failure(exception.Message, exception.StatusCode);

    /// <summary>
    /// The envelope for a request ASP.NET Core could not read (body over the size limit, a body shorter
    /// than its Content-Length, a client too slow to send it). The status comes from the exception; the
    /// message is fixed, because the framework's message describes server limits.
    /// </summary>
    public static ApiResponse ToResponse(BadHttpRequestException exception)
    {
        var statusCode = exception.StatusCode is >= 400 and < 500 and not StatusCodes.Status422UnprocessableEntity
            ? exception.StatusCode
            : StatusCodes.Status400BadRequest;

        var message = statusCode switch
        {
            StatusCodes.Status413PayloadTooLarge => "The request body is too large.",
            StatusCodes.Status408RequestTimeout => "The request was not received in time.",
            _ => "The request could not be read."
        };

        return ApiResponse.Failure(message, statusCode);
    }

    /// <summary>The 500 envelope for any other exception. Its details go to the log, never the body.</summary>
    public static ApiResponse Unexpected() =>
        ApiResponse.Failure(_unexpectedErrorMessage, StatusCodes.Status500InternalServerError);
}
