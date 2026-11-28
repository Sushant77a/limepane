namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 401 Unauthorized.</b>
/// The caller's identity could not be established: bad credentials, or an expired or revoked refresh
/// token. Not to be confused with <see cref="UnauthorizedAccessException"/> (a file-system error).
/// The default message does not say which part was wrong, so it cannot be used to enumerate accounts.
/// </summary>
public sealed class UnauthenticatedException(string message = "Invalid credentials.") : AppException(401, message);
