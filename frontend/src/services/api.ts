export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch("/api/v1" + path, options);
  if (!response.ok)
    throw Error(
      "Không thể hoàn tất yêu cầu (" + response.status + "). Vui lòng thử lại.",
    );
  return response.json();
}
