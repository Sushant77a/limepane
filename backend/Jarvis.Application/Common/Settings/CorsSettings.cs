using System.ComponentModel.DataAnnotations;

namespace Jarvis.Application.Common.Settings;

public sealed class CorsSettings : IValidatableObject
{
    [Required]
    public string[] AllowedOrigins { get; init; } = [];

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        foreach (var origin in AllowedOrigins)
        {
            var valid = Uri.TryCreate(origin, UriKind.Absolute, out var uri)
                && (uri.Scheme == "https" || (uri.Scheme == "http" && uri.IsLoopback))
                && uri.UserInfo.Length == 0
                && uri.PathAndQuery == "/"
                && uri.Fragment.Length == 0
                && !origin.EndsWith('/');

            if (!valid)
            {
                yield return new ValidationResult(
                    "Cors:AllowedOrigins entries must be explicit HTTPS or loopback HTTP origins without a path.",
                    [nameof(AllowedOrigins)]);
            }
        }
    }
}
