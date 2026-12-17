import { describe, expect, it } from "vitest";
import { formatDate, formatNZD, maskPassport, monthsBetween } from "@/lib/format";
import { timeAgo } from "@/lib/time";

describe("[TC-138 TC-139 TC-334] NZ formatting", () => {
  it("formats NZD with two decimals", () => {
    expect(formatNZD(3158)).toBe("$3,158.00");
    expect(formatNZD(0.1 + 0.2)).toBe("$0.30");
  });

  it("shows dates as dd/mm/yyyy in NZ time", () => {
    expect(formatDate("2027-07-03")).toBe("03/07/2027");
    // 11 pm UTC on 31 Dec is already 1 Jan in Auckland.
    expect(formatDate("2026-12-31T23:00:00Z")).toBe("01/01/2027");
  });

  it("masks all but the last four passport characters", () => {
    expect(maskPassport("TEST00112")).toBe("•••••0112");
    expect(maskPassport("123")).toBe("123");
  });

  it("counts whole months between dates", () => {
    expect(monthsBetween("2027-01-15", "2027-07-14")).toBe(5);
    expect(monthsBetween("2027-01-15", "2027-07-15")).toBe(6);
  });

  it("describes elapsed time", () => {
    const now = Date.parse("2027-01-01T12:00:00Z");
    expect(timeAgo("2027-01-01T11:59:30Z", now)).toMatch(/just now/i);
    expect(timeAgo("2027-01-01T10:00:00Z", now)).toBe("2 hours ago");
  });
});
