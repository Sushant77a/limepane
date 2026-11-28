using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Jarvis.Application.Common.ResponseWrappers;

namespace Jarvis.Presentation.Errors;

/// <summary>
/// Replaces <c>[ApiController]</c>'s automatic <c>400 ValidationProblemDetails</c> with the envelope:
/// failed field rules (DataAnnotations) and unreadable bodies both become a 400 with field errors
/// where available. Registered as <see cref="ApiBehaviorOptions.InvalidModelStateResponseFactory"/>
/// in Program.cs.
/// </summary>
internal static class InvalidModelStateResponse
{
    /// <summary>The field name for an error about the request body as a whole.</summary>
    private const string BodyField = "body";

    public static IActionResult Create(ActionContext context)
    {
        // Past MaxModelValidationErrors (200) MVC adds one marker error under "": filter it out.
        var errors = context.ModelState
            .Select(e => (e.Key, Errors: e.Value!.Errors.Where(x => x.Exception is not TooManyModelErrorsException).ToList()))
            .Where(e => e.Errors.Count > 0)
            .ToList();

        // A value the JSON reader could not convert (a date that is not a date, text where a number belongs) is reported under its
        // JSON path ("$.startDate"), and the body parameter is then also reported as "required" because nothing was bound to it.
        // The second error is noise, so it is dropped.
        if (errors.Any(e => IsJsonPath(e.Key)))
        {
            var bodyParameters = context.ActionDescriptor.Parameters
                .Where(p => p.BindingInfo?.BindingSource == BindingSource.Body)
                .Select(p => p.Name)
                .ToHashSet(StringComparer.Ordinal);
            errors = errors.Where(e => !bodyParameters.Contains(e.Key)).ToList();
        }

        // An error about the body as a whole (an empty body: "A non-empty request body is required.") is stored under the empty key, and
        // a field error needs a name, so it is reported as "body". Names are merged, so a "body" field and the empty key cannot collide.
        var fields = errors
            .GroupBy(e => FieldName(e.Key), StringComparer.Ordinal)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<string>)g
                    .SelectMany(e => e.Errors.Select(x => IsJsonPath(e.Key) ? JsonValueMessage(g.Key) : GetErrorMessage(x, g.Key)))
                    .Distinct()
                    .ToList());

        var response = ApiResponse.ValidationFailure(fields, statusCode: StatusCodes.Status400BadRequest);

        return new ObjectResult(response) { StatusCode = response.StatusCode };
    }

    // The JSON reader names a bad value by its path from the document root: "$" is the whole body, "$.startDate" a property.
    private static bool IsJsonPath(string key) => key == "$" || key.StartsWith("$.", StringComparison.Ordinal) || key.StartsWith("$[", StringComparison.Ordinal);

    // The field name a client sent: the JSON path without its "$." root, or "body" for the whole body.
    private static string FieldName(string key)
    {
        if (IsJsonPath(key))
        {
            var path = key.StartsWith("$.", StringComparison.Ordinal) ? key[2..] : key[1..];
            return path.Length == 0 ? BodyField : path;
        }

        return string.IsNullOrWhiteSpace(key) ? BodyField : key;
    }

    // The reader's own text names .NET types, a line number and a byte position, none of which belong in a response.
    private static string JsonValueMessage(string fieldName) => fieldName == BodyField
        ? "The request body is not valid."
        : $"The value provided for '{fieldName}' is not in a valid format.";

    /// <summary>Returns a human-readable error message, falling back to context-aware defaults.</summary>
    private static string GetErrorMessage(ModelError error, string fieldName)
    {
        if (error.ErrorMessage.Length > 0)
        {
            return error.ErrorMessage;
        }

        // When ErrorMessage is empty (e.g., model binding failed for a type conversion),
        // provide a more specific message based on the field name.
        return error.Exception switch
        {
            FormatException => $"The value provided for '{fieldName}' is not in a valid format.",
            OverflowException => $"The value provided for '{fieldName}' is out of range.",
            _ => $"The value provided for '{fieldName}' is invalid."
        };
    }
}
