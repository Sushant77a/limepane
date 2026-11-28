using Jarvis.Application.Common.Constants;
using Jarvis.Application.Common.Exceptions;

namespace Jarvis.Application.Common.ResponseWrappers;

/// <summary>
/// One page of a page-numbered list. A payload, not an envelope: services return it and
/// controllers wrap it as <c>ApiResponse&lt;PagedResult&lt;T&gt;&gt;</c>.
/// Paging values originate from query string parameters the user can edit, so bounds checks
/// throw <c>BadRequestException</c> (400) — even when called from a service — because the
/// root cause is client input, not a programming error. The API boundary validates first;
/// these checks are a safety net if that validation is missing.
/// </summary>
public sealed record PagedResult<T>
{
    public PagedResult(IReadOnlyList<T> items, int page, int pageSize, int totalCount)
    {
        ArgumentNullException.ThrowIfNull(items);

        if (page < 1)
            throw new BadRequestException($"Paging page must be at least 1, got {page}.");

        if (page > PagingLimits.MaxPage)
            throw new BadRequestException($"Paging page exceeds maximum ({PagingLimits.MaxPage}), got {page}.");

        if (pageSize < 1)
            throw new BadRequestException($"Paging pageSize must be at least 1, got {pageSize}.");

        if (pageSize > PagingLimits.MaxLimit)
            throw new BadRequestException($"Paging pageSize exceeds maximum ({PagingLimits.MaxLimit}), got {pageSize}.");

        if (totalCount < 0)
            throw new ArgumentOutOfRangeException(nameof(totalCount), $"Total count must not be negative, got {totalCount}.");

        if (items.Count > pageSize)
            throw new ArgumentException($"Items count ({items.Count}) exceeds pageSize ({pageSize}).", nameof(items));

        Items = items;
        Page = page;
        PageSize = pageSize;
        TotalCount = totalCount;
    }

    public IReadOnlyList<T> Items { get; }

    public int Page { get; }

    public int PageSize { get; }

    public int TotalCount { get; }

    // long arithmetic: TotalCount + PageSize can overflow int near int.MaxValue.
    public int TotalPages => (int)((TotalCount + (long)PageSize - 1) / PageSize);
}
