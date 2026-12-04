export async function responseJson(response: Response) {
  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      response.status === 413
        ? "The upload is too large. Reports can be up to 20 MB; choose a smaller file or split the report."
        : "The server could not complete this request. Please try again.",
    );
  }
  if (!response.ok)
    throw new Error(data.error || "The request could not be completed.");
  return data;
}
