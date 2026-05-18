import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthGrid, indexHolidaysByDate, uniqueHolidayKinds } from '../src/calendar.js';

test('buildMonthGrid starts on Monday and renders 42 cells', () => {
  const cells = buildMonthGrid(2026, 4);
  assert.equal(cells.length, 42);
  assert.equal(cells[0].date.getDay(), 1);
  assert.equal(cells.filter((cell) => cell.currentMonth).length, 31);
});

test('indexHolidaysByDate keeps overlapping holidays by category', () => {
  const indexed = indexHolidaysByDate({
    national: [{ date: '2026-05-01', name: 'Fiesta del Trabajo' }],
    regional: [{ date: '2026-05-01', name: 'Sustitución autonómica' }],
    provincial: [],
    local: [],
  });

  const holidays = indexed.get('2026-05-01');
  assert.equal(holidays.length, 2);
  assert.deepEqual(uniqueHolidayKinds(holidays), ['national', 'regional']);
});
