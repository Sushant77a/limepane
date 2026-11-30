using System.Net;
using Jarvis.Application;
using Jarvis.Application.Common.Settings;
using Jarvis.Infrastructure;
using Jarvis.Presentation.Errors;
using Jarvis.Presentation.Logging;
using Jarvis.Presentation.RateLimiting;
using Microsoft.AspNetCore.Cors.Infrastructure;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.Extensions.Options;
using OpenTelemetry.Metrics;
using Serilog;

[assembly: ApiController]

Serilog.Debugging.SelfLog.Enable(Console.Error);

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Starting Jarvis API");

    var builder = WebApplication.CreateBuilder(args);

    if (string.IsNullOrWhiteSpace(builder.Configuration[WebHostDefaults.ServerUrlsKey]))
    {
        builder.WebHost.UseUrls("http://127.0.0.1:5189");
    }

    builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 1_048_576);

    builder.Host.UseSerilog((context, services, configuration) =>
        configuration
            .ReadFrom.Configuration(context.Configuration)
            .ReadFrom.Services(services)
            .Enrich.FromLogContext()
            .Enrich.With<TraceIdEnricher>()
            .ConfigureSinks(context.Configuration, context.HostingEnvironment));

    builder.Services
        .AddControllers(options =>
        {
            options.ModelMetadataDetailsProviders.Add(new SystemTextJsonValidationMetadataProvider());
            options.Filters.Add(new ProducesAttribute("application/json"));
        })
        .ConfigureApiBehaviorOptions(options =>
            options.InvalidModelStateResponseFactory = InvalidModelStateResponse.Create);

    builder.Services.AddExceptionHandler<AppExceptionHandler>();
    builder.Services.AddOpenApi();

    builder.Services.AddOpenTelemetry()
        .WithMetrics(metrics => metrics
            .AddAspNetCoreInstrumentation()
            .AddHttpClientInstrumentation()
            .AddRuntimeInstrumentation()
            .AddPrometheusExporter());

    builder.Services.AddApplication(builder.Configuration);
    builder.Services.AddInfrastructure(builder.Configuration);
    builder.Services.AddAuthorization();

    builder.Services.AddCors();
    builder.Services.AddOptions<CorsOptions>().Configure<IOptions<CorsSettings>>((options, settings) =>
    {
        var origins = settings.Value.AllowedOrigins;
        options.AddDefaultPolicy(policy =>
        {
            if (origins.Length > 0)
            {
                policy.WithOrigins(origins)
                    .WithHeaders("Authorization", "Content-Type")
                    .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
                    .WithExposedHeaders(RequestTrace.HeaderName);
            }
        });
    });

    builder.Services.AddRateLimitingPolicies();

    var app = builder.Build();

    var forwardedHeaders = app.Services.GetRequiredService<IOptions<ForwardedHeadersSettings>>().Value;
    if (forwardedHeaders.TrustedProxyNetworks.Length > 0)
    {
        var options = new ForwardedHeadersOptions
        {
            ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
        };
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
        foreach (var network in forwardedHeaders.TrustedProxyNetworks)
        {
            options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(network));
        }

        app.UseForwardedHeaders(options);
    }

    app.Use(RequestTrace.AddHeader);
    app.UseSerilogRequestLogging(options =>
    {
        options.EnrichDiagnosticContext = RequestLogEnricher.EnrichRequestSummary;
        options.GetLevel = RequestLogEnricher.GetLevel;
    });

    var metrics = app.Services.GetRequiredService<IOptions<MetricsSettings>>().Value;
    var metricsNetworks = metrics.AllowedNetworks.Select(System.Net.IPNetwork.Parse).ToArray();
    app.UseOpenTelemetryPrometheusScrapingEndpoint(context =>
    {
        if (context.Request.Path != "/metrics" || context.Connection.RemoteIpAddress is not { } address)
        {
            return false;
        }

        if (address.IsIPv4MappedToIPv6)
        {
            address = address.MapToIPv4();
        }

        return IPAddress.IsLoopback(address) || metricsNetworks.Any(network => network.Contains(address));
    });

    app.UseExceptionHandler(_ => { });

    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi().AllowAnonymous();
        app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "Jarvis API v1"));
    }

    if (app.Configuration.GetValue<int?>("HTTPS_PORT").HasValue)
    {
        app.UseHttpsRedirection();
    }

    app.UseRouting();
    app.UseCors();
    app.UseRateLimiter();
    app.UseAuthorization();
    app.MapControllers();

    app.Run();
}
catch (Exception exception) when (exception is not HostAbortedException)
{
    Log.Fatal(exception, "Jarvis API terminated unexpectedly");
    Environment.ExitCode = 1;
}
finally
{
    Log.CloseAndFlush();
}

public partial class Program;
