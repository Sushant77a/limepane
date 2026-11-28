namespace Jarvis.Application.Common.Constants;

public static class PagingLimits
{
    /// <summary>Keeps (page - 1) * limit inside an int, so an absurd page number is rejected rather than overflowing.</summary>
    public const int MaxPage = 1_000_000;

    public const int MaxLimit = 100;

    /// <summary>Maximum search query length.</summary>
    public const int MaxSearchLength = 255;
}
