import { formatDueDate, toDateInput } from "./dates";

test("keeps the stored calendar day for UTC midnight due dates", () => {
  expect(toDateInput("2026-12-27T00:00:00.000Z")).toBe("2026-12-27");
  expect(formatDueDate("2026-12-27T00:00:00.000Z")).toMatch(/27/);
  expect(formatDueDate(null)).toBe("No due date");
});
