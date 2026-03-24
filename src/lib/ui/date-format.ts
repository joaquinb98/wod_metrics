export function formatDateDdMmYyyy(value: string): string {
  const isoDate = value.includes("T") ? value.slice(0, 10) : value;
  const [year, month, day] = isoDate.split("-");

  if (!year || !month || !day) {
    return value;
  }

  return `${day}/${month}/${year}`;
}
