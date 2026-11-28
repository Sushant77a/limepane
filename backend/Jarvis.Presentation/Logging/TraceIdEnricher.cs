using Serilog.Core;
using Serilog.Events;

namespace Jarvis.Presentation.Logging;

internal sealed class TraceIdEnricher : ILogEventEnricher
{
    public void Enrich(LogEvent logEvent, ILogEventPropertyFactory propertyFactory)
    {
        if (logEvent.TraceId is { } traceId)
        {
            logEvent.AddPropertyIfAbsent(propertyFactory.CreateProperty("RequestTraceId", traceId.ToHexString()));
        }
    }
}
