using Jarvis.Application.Todos;
using Jarvis.Infrastructure.Persistence;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Jarvis.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton(_ => new SqliteDatabase(configuration["Sqlite:DatabasePath"]));
        services.AddScoped<ITodoRepository, SqliteTodoRepository>();
        return services;
    }
}
