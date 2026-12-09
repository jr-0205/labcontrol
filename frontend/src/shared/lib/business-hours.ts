function isBusinessDay(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

export function addBusinessHours(start: Date, hours: number, weekdaysOnly = true): Date {
  const result = new Date(start.getTime());
  let remaining = Math.max(0, Math.floor(hours));
  while (remaining > 0) {
    result.setTime(result.getTime() + 3_600_000);
    if (!weekdaysOnly || isBusinessDay(result)) {
      remaining -= 1;
    }
  }
  return result;
}

export interface DeadlineInfo {
  deadline: Date;
  hoursLeft: number;
  expired: boolean;
  urgent: boolean;
}

export function requestDeadline(createdAt: string, hours = 48): DeadlineInfo {
  const created = new Date(createdAt);
  const deadline = addBusinessHours(created, hours, true);
  const hoursLeft = (deadline.getTime() - Date.now()) / 3_600_000;
  return {
    deadline,
    hoursLeft,
    expired: hoursLeft <= 0,
    urgent: hoursLeft > 0 && hoursLeft <= 12,
  };
}
