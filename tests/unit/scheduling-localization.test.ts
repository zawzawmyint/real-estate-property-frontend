import { expect, it } from "vitest";
import {
  calendarPart,
  dayLabel,
  dubaiDate,
  endDayLabel,
  timeLabel,
  weekDays,
} from "@/features/viewings/data/calendar";
import { schedulingError as taskError } from "@/features/tasks/data/presentation-errors";
import { schedulingError as viewingError } from "@/features/viewings/data/presentation-errors";
import type { CrmCopy } from "@/i18n/crm-copy";

it("localizes Gregorian Dubai calendar presentation with Latin digits", () => {
  const instant = "2026-12-31T21:30:00Z";
  expect(dubaiDate(instant)).toBe("2027-01-01");
  expect(dayLabel("2027-01-01", true, "ar")).toContain("يناير");
  expect(dayLabel("2027-01-01", true, "ar")).toContain("1");
  expect(calendarPart("2027-01-01", "weekday", "ar")).toBe("الجمعة");
  expect(timeLabel(instant, "ar")).toMatch(/01:30/);
  expect(timeLabel(instant)).toBe("01:30");
  expect(endDayLabel("2026-12-31T19:00:00Z", instant, "ar")).toMatch(
    /^ينتهي .*2027-01-01/,
  );
});

it.each([
  ["en", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]],
  ["ar", ["ن", "ث", "ر", "خ", "ج", "س", "ح"]],
] as const)(
  "keeps %s mobile weekday labels compact and distinct",
  (locale, labels) => {
    const dates = weekDays("2026-11-05");
    expect(
      dates.map((date) =>
        calendarPart(
          date,
          "weekday",
          locale,
          locale === "ar" ? "narrow" : "short",
        ),
      ),
    ).toEqual(labels);
    expect(calendarPart(dates[0], "weekday", locale)).toBe(
      locale === "ar" ? "الاثنين" : "Monday",
    );
  },
);

it.each([taskError, viewingError])(
  "uses error codes and retains references without exposing backend prose",
  (message) => {
    const calls: string[] = [];
    const copy = Object.assign(
      (source: string, values?: Record<string, string | number | Date>) => {
        calls.push(source);
        return values ? `${values.message} (${values.requestId})` : source;
      },
      { locale: "ar" as const },
    ) as CrmCopy;
    expect(message(copy, { code: "UNKNOWN", requestId: "req-123" })).toContain(
      "req-123",
    );
    expect(calls[0]).toBe(
      "The request could not be completed. Please try again.",
    );
    expect(message(copy, { code: "CONFLICT" })).toBe(
      "This record changed. Load the latest details and review before saving.",
    );
  },
);
