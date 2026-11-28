namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 404 Not Found.</b>
/// The resource does not exist, or exists but the caller may not see it. Both cases look the same
/// to the client, so a missing id and someone else's id cannot be told apart.
/// </summary>
public sealed class NotFoundException(string message = "The resource was not found.") : AppException(404, message)
{
    /// <summary>For example <c>NotFoundException.For("Resource")</c> → "Resource was not found."</summary>
    public static NotFoundException For(string resource) => new($"{resource} was not found.");
}
