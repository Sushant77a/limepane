using Jarvis.Application.Common.Exceptions;
using Jarvis.Domain.Todos;

namespace Jarvis.Application.Todos;

public sealed class TodoService(ITodoRepository repository)
{
    public Task<IReadOnlyList<TodoItem>> ListAsync(CancellationToken cancellationToken)
        => repository.ListAsync(cancellationToken);

    public async Task<TodoItem> GetAsync(Guid id, CancellationToken cancellationToken)
        => await repository.FindAsync(id, cancellationToken) ?? throw NotFoundException.For("Task");

    public async Task<TodoItem> CreateAsync(string title, DateOnly? dueDate, CancellationToken cancellationToken)
    {
        var item = new TodoItem(Guid.NewGuid(), title.Trim(), false, dueDate);
        await repository.AddAsync(item, cancellationToken);
        return item;
    }

    public async Task<TodoItem> UpdateDetailsAsync(Guid id, string title, DateOnly? dueDate, CancellationToken cancellationToken)
        => await repository.UpdateDetailsAsync(id, title.Trim(), dueDate, cancellationToken)
            ?? throw NotFoundException.For("Task");

    public async Task<TodoItem> SetCompletedAsync(Guid id, bool done, CancellationToken cancellationToken)
        => await repository.SetCompletedAsync(id, done, cancellationToken)
            ?? throw NotFoundException.For("Task");

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        if (!await repository.DeleteAsync(id, cancellationToken))
        {
            throw NotFoundException.For("Task");
        }
    }

    public Task<int> ImportAsync(IReadOnlyList<TodoItem> items, CancellationToken cancellationToken)
        => repository.ImportAsync(items, cancellationToken);
}
