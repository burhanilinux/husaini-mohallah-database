export function toISO(date: Date): string {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return date.getFullYear() + "-" + (month < 10 ? "0" : "") + month + "-" + (day < 10 ? "0" : "") + day;
}

export function today(): string {
  return toISO(new Date());
}

export function dateRange(start: string, end: string): string[] {
  const dates: string[] = [];
  const current = new Date(start + "T00:00:00");
  const last = new Date(end + "T00:00:00");

  while (current <= last) {
    dates.push(toISO(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}
