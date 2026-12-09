function isBusinessDay(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

/**
 * Suma horas hábiles (RN-10, D-09). Si `diasHabilesLunVie` es true, las horas
 * que caen en sábado o domingo no consumen el plazo.
 */
export function addBusinessHours(start: Date, hours: number, diasHabilesLunVie: boolean): Date {
  const result = new Date(start.getTime());
  let remaining = Math.max(0, Math.floor(hours));
  while (remaining > 0) {
    result.setTime(result.getTime() + 3_600_000);
    if (!diasHabilesLunVie || isBusinessDay(result)) {
      remaining -= 1;
    }
  }
  return result;
}
