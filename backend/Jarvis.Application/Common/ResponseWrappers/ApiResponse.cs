namespace Jarvis.Application.Common.ResponseWrappers;

/// <summary>
/// Successful response envelope with a payload: <c>{ message, status, statusCode, data }</c>.
/// Presentation builds the envelope through <see cref="Success"/>.
/// </summary>
public sealed record ApiResponse<T>
{
    private ApiResponse(string message, int statusCode, T data)
    {
        Message = message;
        StatusCode = statusCode;
        Data = data;
    }

    public string Message { get; }

    public bool Status => true;

    public int StatusCode { get; }

    public T Data { get; }

    /// <summary>A 2xx response carrying <paramref name="data"/>. 204 is rejected: it has no body.</summary>
    public static ApiResponse<T> Success(T data, string message, int statusCode = 200)
    {
        ArgumentNullException.ThrowIfNull(data);
        ArgumentException.ThrowIfNullOrWhiteSpace(message);
        ResponseStatusCodes.EnsureSuccessWithBody(statusCode);

        return new ApiResponse<T>(message, statusCode, data);
    }
}

/// <summary>
/// Response envelope without a payload: a message-only success (for example 202), a failure, or a
/// validation failure. <c>data</c> is always serialized; it is <c>null</c> except for validation failures.
/// </summary>
public sealed record ApiResponse
{
    private ApiResponse(string message, bool status, int statusCode, ValidationErrors? data)
    {
        Message = message;
        Status = status;
        StatusCode = statusCode;
        Data = data;
    }

    public string Message { get; }

    public bool Status { get; }

    public int StatusCode { get; }

    public ValidationErrors? Data { get; }

    /// <summary>A 2xx response with no payload, such as 202 for accepted async work.</summary>
    public static ApiResponse Success(string message, int statusCode = 200)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(message);
        ResponseStatusCodes.EnsureSuccessWithBody(statusCode);

        return new ApiResponse(message, status: true, statusCode, data: null);
    }

    /// <summary>A 4xx/5xx response without field errors. Use <see cref="ValidationFailure"/> for responses with field errors.</summary>
    public static ApiResponse Failure(string message, int statusCode)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(message);
        ResponseStatusCodes.EnsureFailure(statusCode);

        return new ApiResponse(message, status: false, statusCode, data: null);
    }

    /// <summary>
    /// A failure response with field errors in <c>data: { errors: { field: [messages] } }</c>.
    /// Defaults to 422; pass <paramref name="statusCode"/> to use 400 (DataAnnotations via model binding).
    /// </summary>
    public static ApiResponse ValidationFailure(
        IReadOnlyDictionary<string, IReadOnlyList<string>> errors,
        string message = "One or more fields are invalid.",
        int statusCode = ResponseStatusCodes.UnprocessableEntity)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(message);
        ResponseStatusCodes.EnsureClientError(statusCode);

        return new ApiResponse(message, status: false, statusCode, new ValidationErrors(errors));
    }
}
