using System.ComponentModel.DataAnnotations;
using System.Net;

namespace Jarvis.Application.Common.Settings;

/// <summary>
/// Bound from the "Metrics" section. Who may scrape <c>/metrics</c>. Loopback is always allowed; empty (the
/// default) allows nothing else. Add the network Prometheus scrapes from, e.g. the Docker bridge network.
/// </summary>
public sealed class MetricsSettings : IValidatableObject
{
    public const string SectionName = "Metrics";

    /// <summary>CIDR ranges allowed to scrape metrics in addition to loopback, e.g. 172.16.0.0/12.</summary>
    [Required]
    public string[] AllowedNetworks { get; init; } = [];

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        foreach (var network in AllowedNetworks)
        {
            if (!IPNetwork.TryParse(network, out _))
            {
                yield return new ValidationResult(
                    $"Metrics:AllowedNetworks entry '{network}' is not a CIDR range such as 172.16.0.0/12.",
                    [nameof(AllowedNetworks)]);
            }
        }
    }
}
