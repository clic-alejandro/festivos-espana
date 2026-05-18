export const HOLIDAY_KINDS = ['national', 'regional', 'provincial', 'local'];

export function isoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildMonthGrid(year, monthIndex) {
  const first = new Date(year, monthIndex, 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - mondayOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return {
      date,
      iso: isoDate(date),
      currentMonth: date.getMonth() === monthIndex,
      weekend: [0, 6].includes(date.getDay()),
    };
  });
}

export function indexHolidaysByDate(calendar) {
  const byDate = new Map();

  HOLIDAY_KINDS.forEach((kind) => {
    for (const holiday of calendar?.[kind] ?? []) {
      const entry = {
        ...holiday,
        kind,
      };
      const existing = byDate.get(holiday.date) ?? [];
      existing.push(entry);
      byDate.set(holiday.date, existing);
    }
  });

  return byDate;
}

export function uniqueHolidayKinds(holidays = []) {
  return [...new Set(holidays.map((holiday) => holiday.kind))];
}
