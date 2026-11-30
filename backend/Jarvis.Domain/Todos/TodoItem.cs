namespace Jarvis.Domain.Todos;

public sealed record TodoItem(Guid Id, string Title, bool Done, DateOnly? DueDate);
