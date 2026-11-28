using System.ComponentModel.DataAnnotations;

namespace Jarvis.Application.Common.Settings;

public sealed class RateLimitSettings
{
    public const string SectionName = "RateLimit";

    [Range(1, 10_000)]
    public int RequestsPerMinute { get; init; } = 1_000;
}
