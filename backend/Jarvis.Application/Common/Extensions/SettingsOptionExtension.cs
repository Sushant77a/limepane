using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Jarvis.Application.Common.Extensions;

public static class SettingsOptionExtension
{
    /// <summary>Binds a section to a settings class and validates its data annotations at startup.</summary>
    public static IServiceCollection RegisterSettings<TSettings>(
        this IServiceCollection services, IConfiguration configuration, string sectionName)
        where TSettings : class
    {
        services.AddOptions<TSettings>()
            .Bind(configuration.GetSection(sectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        return services;
    }
}
