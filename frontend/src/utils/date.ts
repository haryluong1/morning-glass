export function localDate(date = new Date()) {
  return new Date(date.getTime() + 7 * 3600000).toISOString();
}
export const dateLabel = (t: number) =>
  new Date(t * 1000).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
