using System.Globalization;
using Jarvis.Application.Common.Exceptions;
using Jarvis.Application.Common.ResponseWrappers;
using Jarvis.Application.Todos;
using Jarvis.Domain.Todos;
using Jarvis.Presentation.Contracts.Todos;
using Microsoft.AspNetCore.Mvc;

namespace Jarvis.Presentation.Controllers;

[Route("api/todos")]
public sealed class TodoController(TodoService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<TodoItem>>>> List(CancellationToken cancellationToken)
        => Ok(ApiResponse<IReadOnlyList<TodoItem>>.Success(await service.ListAsync(cancellationToken), "Tasks loaded."));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<TodoItem>>> Get(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<TodoItem>.Success(await service.GetAsync(id, cancellationToken), "Task loaded."));

    [HttpPost]
    public async Task<ActionResult<ApiResponse<TodoItem>>> Create(TodoDetailsRequest request, CancellationToken cancellationToken)
    {
        var item = await service.CreateAsync(request.Title, request.DueDate, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = item.Id },
            ApiResponse<TodoItem>.Success(item, "Task created.", StatusCodes.Status201Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<TodoItem>>> Update(Guid id, TodoDetailsRequest request, CancellationToken cancellationToken)
        => Ok(ApiResponse<TodoItem>.Success(
            await service.UpdateDetailsAsync(id, request.Title, request.DueDate, cancellationToken), "Task updated."));

    [HttpPut("{id:guid}/completion")]
    public async Task<ActionResult<ApiResponse<TodoItem>>> Complete(Guid id, TodoCompletionRequest request, CancellationToken cancellationToken)
        => Ok(ApiResponse<TodoItem>.Success(
            await service.SetCompletedAsync(id, request.Done, cancellationToken), "Task updated."));

    [HttpDelete("{id:guid}")]
    public async Task<ActionResult<ApiResponse>> Delete(Guid id, CancellationToken cancellationToken)
    {
        await service.DeleteAsync(id, cancellationToken);
        return Ok(ApiResponse.Success("Task deleted."));
    }

    [HttpPost("import")]
    public async Task<ActionResult<ApiResponse<ImportTodosResult>>> Import(ImportTodosRequest request, CancellationToken cancellationToken)
    {
        var items = request.Tasks.Select(ToTodoItem).ToArray();
        var count = await service.ImportAsync(items, cancellationToken);
        return Ok(ApiResponse<ImportTodosResult>.Success(new ImportTodosResult(count), "Import complete."));
    }

    private static TodoItem ToTodoItem(ImportedTodoRequest? item, int index)
    {
        if (item is null)
        {
            throw new RequestValidationException($"tasks[{index}]", "A task is required.");
        }

        if (item.Id == Guid.Empty)
        {
            throw new RequestValidationException($"tasks[{index}].id", "A task ID is required.");
        }

        DateOnly? date = null;
        if (!string.IsNullOrWhiteSpace(item.DueDate))
        {
            if (!DateOnly.TryParseExact(item.DueDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed))
            {
                throw new RequestValidationException($"tasks[{index}].dueDate", "Use a date in YYYY-MM-DD format.");
            }

            date = parsed;
        }

        return new TodoItem(item.Id, item.Title.Trim(), item.Done, date);
    }
}
