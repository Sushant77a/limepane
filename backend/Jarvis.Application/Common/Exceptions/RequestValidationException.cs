using Jarvis.Application.Common.ResponseWrappers;

namespace Jarvis.Application.Common.Exceptions;

/// <summary>
/// <b>HTTP 422 Unprocessable Entity.</b>
/// One or more fields broke a rule: a business rule checked in a service, or a boundary rule.
/// Carries the field errors the 422 response returns. Named to avoid clashing with
/// <c>System.ComponentModel.DataAnnotations.ValidationException</c>.
/// </summary>
public sealed class RequestValidationException(IReadOnlyDictionary<string, IReadOnlyList<string>> errors)
    : AppException(422, "One or more fields are invalid.")
{
    /// <summary>A single field error, the common case for a business rule.</summary>
    public RequestValidationException(string field, string message)
        : this(new Dictionary<string, IReadOnlyList<string>> { [field] = [message] })
    {
    }

    public ValidationErrors Errors { get; } = new(errors);
}
