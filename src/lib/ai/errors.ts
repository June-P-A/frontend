/** What to tell the user when a chat request failed: the backend's own words when it wrote some. */
export function describeChatError(error: Error): string {
  const message = error.message ?? "";
  try {
    // A refused request carries the backend's error envelope as text.
    const text = (JSON.parse(message) as { error?: { message?: unknown } }).error?.message;
    if (typeof text === "string") return text;
  } catch {
    // Plain text, handled below.
  }
  if (error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(message)) {
    return "Couldn’t reach the June backend. Check that it is running (uv run fastapi dev) and try again.";
  }
  return message || "Something went wrong. Try again.";
}
