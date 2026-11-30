using Jarvis.Application.Common.Extensions;
using Jarvis.Application.Common.Settings;
using Jarvis.Application.Todos;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Jarvis.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services, IConfiguration configuration)
    {
        services.RegisterSettings<ForwardedHeadersSettings>(configuration, "ForwardedHeaders");
        services.RegisterSettings<CorsSettings>(configuration, "Cors");
        services.RegisterSettings<MetricsSettings>(configuration, MetricsSettings.SectionName);
        services.RegisterSettings<RateLimitSettings>(configuration, RateLimitSettings.SectionName);
        services.AddScoped<TodoService>();

        return services;
    }
}
