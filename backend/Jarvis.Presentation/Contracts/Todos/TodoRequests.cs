using System.ComponentModel.DataAnnotations;

namespace Jarvis.Presentation.Contracts.Todos;

public sealed class TodoDetailsRequest
{
    [Required, StringLength(200)]
    public required string Title { get; init; }

    public DateOnly? DueDate { get; init; }
}

public sealed class TodoCompletionRequest
{
    public required bool Done { get; init; }
}

public sealed class ImportTodosRequest
{
    [Required]
    public required IReadOnlyList<ImportedTodoRequest?> Tasks { get; init; }
}

public sealed class ImportedTodoRequest
{
    public required Guid Id { get; init; }

    [Required, StringLength(200)]
    public required string Title { get; init; }

    public required bool Done { get; init; }

    public string? DueDate { get; init; }
}

public sealed record ImportTodosResult(int ImportedCount);
