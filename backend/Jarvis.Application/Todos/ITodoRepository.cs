using Jarvis.Domain.Todos;

namespace Jarvis.Application.Todos;

public interface ITodoRepository
{
    Task<IReadOnlyList<TodoItem>> ListAsync(CancellationToken cancellationToken);

    Task<TodoItem?> FindAsync(Guid id, CancellationToken cancellationToken);

    Task AddAsync(TodoItem item, CancellationToken cancellationToken);

    Task<TodoItem?> UpdateDetailsAsync(Guid id, string title, DateOnly? dueDate, CancellationToken cancellationToken);

    Task<TodoItem?> SetCompletedAsync(Guid id, bool done, CancellationToken cancellationToken);

    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken);

    Task<int> ImportAsync(IReadOnlyList<TodoItem> items, CancellationToken cancellationToken);
}
