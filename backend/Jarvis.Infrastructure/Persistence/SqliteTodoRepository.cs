using System.Globalization;
using Jarvis.Application.Todos;
using Jarvis.Domain.Todos;
using Microsoft.Data.Sqlite;

namespace Jarvis.Infrastructure.Persistence;

internal sealed class SqliteTodoRepository(SqliteDatabase database) : ITodoRepository
{
    private const string _insert = """
        INSERT INTO todos (id, title, done, due_date)
        VALUES ($id, $title, $done, $dueDate)
        """;

    public async Task<IReadOnlyList<TodoItem>> ListAsync(CancellationToken cancellationToken)
    {
        await using var connection = await database.OpenAsync(cancellationToken);
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT id, title, done, due_date FROM todos ORDER BY sort_order DESC;";

        var todos = new List<TodoItem>();
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            todos.Add(ReadItem(reader));
        }

        return todos;
    }

    public Task<TodoItem?> FindAsync(Guid id, CancellationToken cancellationToken)
        => ReadOneAsync("SELECT id, title, done, due_date FROM todos WHERE id = $id;", id, null, cancellationToken);

    public async Task AddAsync(TodoItem item, CancellationToken cancellationToken)
    {
        await using var connection = await database.OpenAsync(cancellationToken);
        using var command = connection.CreateCommand();
        command.CommandText = _insert;
        AddItemParameters(command);
        BindItem(command, item);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    public Task<TodoItem?> UpdateDetailsAsync(Guid id, string title, DateOnly? dueDate, CancellationToken cancellationToken)
        => ReadOneAsync("""
            UPDATE todos SET title = $title, due_date = $dueDate
            WHERE id = $id
            RETURNING id, title, done, due_date;
            """, id, command =>
            {
                command.Parameters.AddWithValue("$title", title);
                command.Parameters.AddWithValue("$dueDate", FormatDate(dueDate));
            }, cancellationToken);

    public Task<TodoItem?> SetCompletedAsync(Guid id, bool done, CancellationToken cancellationToken)
        => ReadOneAsync("""
            UPDATE todos SET done = $done
            WHERE id = $id
            RETURNING id, title, done, due_date;
            """, id, command => command.Parameters.AddWithValue("$done", done), cancellationToken);

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        await using var connection = await database.OpenAsync(cancellationToken);
        using var command = connection.CreateCommand();
        command.CommandText = "DELETE FROM todos WHERE id = $id;";
        command.Parameters.AddWithValue("$id", FormatId(id));
        return await command.ExecuteNonQueryAsync(cancellationToken) > 0;
    }

    public async Task<int> ImportAsync(IReadOnlyList<TodoItem> items, CancellationToken cancellationToken)
    {
        await using var connection = await database.OpenAsync(cancellationToken);
        await using var transaction = connection.BeginTransaction();

        using var markImported = connection.CreateCommand();
        markImported.Transaction = transaction;
        markImported.CommandText = "INSERT INTO todo_imports (id) VALUES ($id) ON CONFLICT (id) DO NOTHING;";
        var importId = markImported.Parameters.Add("$id", SqliteType.Text);

        using var insert = connection.CreateCommand();
        insert.Transaction = transaction;
        insert.CommandText = _insert + " ON CONFLICT (id) DO NOTHING;";
        AddItemParameters(insert);

        var inserted = 0;
        // The desktop stores newest first. Insert in reverse so the list keeps that order.
        for (var index = items.Count - 1; index >= 0; index--)
        {
            var item = items[index];
            importId.Value = FormatId(item.Id);
            if (await markImported.ExecuteNonQueryAsync(cancellationToken) == 0)
            {
                continue;
            }

            BindItem(insert, item);
            inserted += await insert.ExecuteNonQueryAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return inserted;
    }

    private async Task<TodoItem?> ReadOneAsync(
        string sql,
        Guid id,
        Action<SqliteCommand>? bind,
        CancellationToken cancellationToken)
    {
        await using var connection = await database.OpenAsync(cancellationToken);
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        command.Parameters.AddWithValue("$id", FormatId(id));
        bind?.Invoke(command);

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? ReadItem(reader) : null;
    }

    private static void AddItemParameters(SqliteCommand command)
    {
        command.Parameters.Add("$id", SqliteType.Text);
        command.Parameters.Add("$title", SqliteType.Text);
        command.Parameters.Add("$done", SqliteType.Integer);
        command.Parameters.Add("$dueDate", SqliteType.Text);
    }

    private static void BindItem(SqliteCommand command, TodoItem item)
    {
        command.Parameters["$id"].Value = FormatId(item.Id);
        command.Parameters["$title"].Value = item.Title;
        command.Parameters["$done"].Value = item.Done;
        command.Parameters["$dueDate"].Value = FormatDate(item.DueDate);
    }

    private static TodoItem ReadItem(SqliteDataReader reader) => new(
        Guid.ParseExact(reader.GetString(0), "D"),
        reader.GetString(1),
        reader.GetBoolean(2),
        reader.IsDBNull(3) ? null : DateOnly.ParseExact(reader.GetString(3), "yyyy-MM-dd", CultureInfo.InvariantCulture));

    private static string FormatId(Guid id) => id.ToString("D");

    private static object FormatDate(DateOnly? date) => date is { } dueDate
        ? dueDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
        : DBNull.Value;
}
