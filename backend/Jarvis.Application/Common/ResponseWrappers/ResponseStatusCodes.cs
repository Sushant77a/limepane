namespace Jarvis.Application.Common.ResponseWrappers;

/// <summary>
/// Status-code rules for the envelope. Plain integers, so Application needs no ASP.NET reference.
/// </summary>
internal static class ResponseStatusCodes
{
    public const int NoContent = 204;

    public const int UnprocessableEntity = 422;

    public static void EnsureSuccessWithBody(int statusCode)
    {
        if (statusCode is < 200 or > 299)
        {
            throw new ArgumentOutOfRangeException(nameof(statusCode), statusCode, "A success response needs a 2xx status code.");
        }

        if (statusCode == NoContent)
        {
            throw new ArgumentOutOfRangeException(nameof(statusCode), statusCode, "204 No Content has no body, so it has no envelope.");
        }
    }

    public static void EnsureClientError(int statusCode)
    {
        if (statusCode is < 400 or > 499)
        {
            throw new ArgumentOutOfRangeException(nameof(statusCode), statusCode, "An expected failure needs a 4xx status code.");
        }
    }

    public static void EnsureFailure(int statusCode)
    {
        if (statusCode is < 400 or > 599)
        {
            throw new ArgumentOutOfRangeException(nameof(statusCode), statusCode, "A failure response needs a 4xx or 5xx status code.");
        }
    }
}
