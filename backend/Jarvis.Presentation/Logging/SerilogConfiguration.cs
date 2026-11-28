using Serilog;
using Serilog.Formatting.Compact;

namespace Jarvis.Presentation.Logging;

internal static class SerilogConfiguration
{
    private const long FileSizeLimitBytes = 10 * 1024 * 1024;
    private const string TextOutputTemplate = "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj} {RequestTraceId}{NewLine}{Exception}";

    public static LoggerConfiguration ConfigureSinks(
        this LoggerConfiguration logger, IConfiguration settings, IHostEnvironment environment)
    {
        var directory = Path.GetFullPath(settings["Serilog:LogDirectory"] ?? "Logs", environment.ContentRootPath);

        if (environment.IsDevelopment())
        {
            return logger
                .WriteTo.Async(sinks => sinks.Console(outputTemplate: TextOutputTemplate))
                .WriteTo.Async(sinks => sinks.File(
                    Path.Combine(directory, "log-.txt"),
                    outputTemplate: TextOutputTemplate,
                    rollingInterval: RollingInterval.Day,
                    fileSizeLimitBytes: FileSizeLimitBytes,
                    rollOnFileSizeLimit: true,
                    retainedFileCountLimit: 5));
        }

        return logger
            .WriteTo.Async(sinks => sinks.Console(new CompactJsonFormatter()))
            .WriteTo.Async(sinks => sinks.File(
                new CompactJsonFormatter(),
                Path.Combine(directory, "log-.json"),
                rollingInterval: RollingInterval.Day,
                fileSizeLimitBytes: FileSizeLimitBytes,
                rollOnFileSizeLimit: true,
                retainedFileCountLimit: 14,
                retainedFileTimeLimit: TimeSpan.FromDays(7)));
    }
}
