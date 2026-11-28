using System.ComponentModel.DataAnnotations;

namespace Jarvis.Application.Common.Validation;

/// <summary>
/// A text with a control character (a tab, a line break) is never typed on purpose and prints badly. Null and empty pass; <c>[Required]</c> decides
/// whether a value must be present.
/// </summary>
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class NoControlCharactersAttribute : ValidationAttribute
{
    public NoControlCharactersAttribute() : base("Must not contain control characters.")
    {
    }

    public override bool IsValid(object? value) => value is not string text || !text.Any(char.IsControl);
}
