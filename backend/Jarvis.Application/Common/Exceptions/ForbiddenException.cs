namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 403 Forbidden.</b>
/// The caller is signed in but may not do this. When revealing that the resource exists would leak
/// information, throw <see cref="NotFoundException"/> instead.
/// </summary>
public sealed class ForbiddenException(string message = "You do not have permission to do this.")
    : AppException(403, message);
