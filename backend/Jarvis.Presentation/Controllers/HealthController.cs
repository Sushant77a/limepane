using Jarvis.Application.Common.ResponseWrappers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Jarvis.Presentation.Controllers;

[Route("health")]
[DisableRateLimiting]
public sealed class HealthController : ControllerBase
{
    /// <summary>Reports whether the API process can answer requests.</summary>
    [HttpGet("live")]
    public ActionResult<ApiResponse> Live() => Ok(ApiResponse.Success("Jarvis is running."));
}
