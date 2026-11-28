using System.ComponentModel.DataAnnotations;
using System.Net;

namespace Jarvis.Application.Common.Settings;

/// <summary>
/// Bound from the "ForwardedHeaders" section. Empty trusts no proxy, so X-Forwarded-* headers are ignored
/// and the caller address is the socket peer, which is correct when nothing sits in front of the API.
/// </summary>
public sealed class ForwardedHeadersSettings : IValidatableObject
{
    /// <summary>CIDR ranges of the reverse proxies allowed to set X-Forwarded-*, e.g. the nginx Docker network.</summary>
    [Required]
    public string[] TrustedProxyNetworks { get; init; } = [];

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        foreach (var network in TrustedProxyNetworks)
        {
            if (!IPNetwork.TryParse(network, out _))
            {
                yield return new ValidationResult(
                    $"ForwardedHeaders:TrustedProxyNetworks entry '{network}' is not a CIDR range such as 172.18.0.0/16.",
                    [nameof(TrustedProxyNetworks)]);
            }
        }
    }
}
