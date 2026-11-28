namespace Jarvis.Application.Common.ResponseWrappers;

/// <summary>
/// One slice of a cursor-paged list (rows arriving at the head, or ranked boards). No total and no
/// page number. <see cref="NextCursor"/> is opaque to the client and <c>null</c> on the last slice.
/// </summary>
public sealed record CursorResult<T>
{
    public CursorResult(IReadOnlyList<T> items, string? nextCursor)
    {
        ArgumentNullException.ThrowIfNull(items);

        if (nextCursor is not null && string.IsNullOrWhiteSpace(nextCursor))
        {
            throw new ArgumentException("A cursor is either null (last slice) or non-empty.", nameof(nextCursor));
        }

        Items = items;
        NextCursor = nextCursor;
    }

    public IReadOnlyList<T> Items { get; }

    public string? NextCursor { get; }

    public bool HasMore => NextCursor is not null;
}
