export type ProgressPoint = {
  series: string;
  exercise_id: number | null;
  exercise_name: string | null;
  day: string;
  value: number;
  unit: string;
};

export function formatProgressValue(value: number, unit: string) {
  return unit === "kg" ? `${value.toFixed(1)} kg` : `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function formatChartDay(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/Madrid" }).format(new Date(Date.UTC(year, month - 1, date, 12)));
}
