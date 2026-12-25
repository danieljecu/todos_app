import { parseDueDateInput } from "./dueDate";

describe("parseDueDateInput", () => {
  it("accepts a calendar date and an intentional clear", () => {
    expect(parseDueDateInput("2026-12-27")).toEqual({ ok: true, value: "2026-12-27" });
    expect(parseDueDateInput("2026-12-27T00:00:00.000Z")).toEqual({
      ok: true,
      value: "2026-12-27",
    });
    expect(parseDueDateInput(null)).toEqual({ ok: true, value: null });
    expect(parseDueDateInput("")).toEqual({ ok: true, value: null });
  });

  it("rejects unparseable dates instead of treating them as a clear", () => {
    expect(parseDueDateInput("not a date")).toEqual({ ok: false });
    expect(parseDueDateInput("2026-13-40")).toEqual({ ok: false });
    expect(parseDueDateInput(27)).toEqual({ ok: false });
  });
});
