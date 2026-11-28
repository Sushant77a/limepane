namespace Jarvis.Application.Common.ResponseWrappers;

/// <summary>
/// The <c>data</c> of a 422 response: field name to every message for that field.
/// Field names are serialized as given (dictionary keys are not camel-cased by the serializer),
/// so callers pass the request's JSON property names, for example <c>firstName</c>.
/// </summary>
public sealed record ValidationErrors
{
    public ValidationErrors(IReadOnlyDictionary<string, IReadOnlyList<string>> errors)
    {
        ArgumentNullException.ThrowIfNull(errors);

        if (errors.Count == 0)
        {
            throw new ArgumentException("A validation failure needs at least one field error.", nameof(errors));
        }

        if (errors.Any(e => string.IsNullOrWhiteSpace(e.Key) || e.Value is null || e.Value.Count == 0
                || e.Value.Any(string.IsNullOrWhiteSpace)))
        {
            throw new ArgumentException("Every field needs a name and at least one non-empty message.", nameof(errors));
        }

        // "email" and "Email" would reach the client as two fields; that is a caller bug, not two errors.
        if (errors.Keys.Distinct(StringComparer.OrdinalIgnoreCase).Count() != errors.Count)
        {
            throw new ArgumentException("Field names must not differ only by case.", nameof(errors));
        }

        // Copy so the caller cannot change the errors after the response is built.
        Errors = errors.ToDictionary(e => e.Key, e => (IReadOnlyList<string>)[.. e.Value]);
    }

    public IReadOnlyDictionary<string, IReadOnlyList<string>> Errors { get; }
}
