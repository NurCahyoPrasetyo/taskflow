const dueDateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Tenggat (YYYY-MM-DD, tanpa jam) yang mudah dibaca, misal "5 Des 2026". */
export function formatDueDate(date: string): string {
  return dueDateFormat.format(new Date(`${date}T00:00:00Z`));
}

export function DueDateText({ date }: { date: string }) {
  return <time dateTime={date}>{formatDueDate(date)}</time>;
}
