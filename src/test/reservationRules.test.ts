import { describe, expect, it } from "vitest";
import {
  getMissingBookingField,
  isReservationExpired,
  shouldAutoOpenAssistant,
} from "@/lib/reservationRules";

describe("reservationRules", () => {
  it("marks reservation as expired after 24h", () => {
    const now = new Date("2026-03-02T12:00:00.000Z");
    expect(isReservationExpired("2026-03-01T11:59:59.000Z", now, 24)).toBe(true);
    expect(isReservationExpired("2026-03-01T12:00:01.000Z", now, 24)).toBe(false);
  });

  it("respects booking collection order check-in -> check-out -> guests", () => {
    expect(getMissingBookingField({})).toBe("check_in");
    expect(getMissingBookingField({ guests: 2 })).toBe("check_in");
    expect(getMissingBookingField({ checkIn: "2026-04-10" })).toBe("check_out");
    expect(getMissingBookingField({ checkIn: "2026-04-10", checkOut: "2026-04-12" })).toBe("guests");
    expect(
      getMissingBookingField({ checkIn: "2026-04-10", checkOut: "2026-04-12", guests: 2 }),
    ).toBeNull();
  });

  it("only auto-opens assistant once per session and on desktop", () => {
    expect(shouldAutoOpenAssistant({ hasShownInSession: true, viewportWidth: 1440 })).toBe(false);
    expect(shouldAutoOpenAssistant({ hasShownInSession: false, viewportWidth: 390 })).toBe(false);
    expect(shouldAutoOpenAssistant({ hasShownInSession: false, viewportWidth: 1280 })).toBe(true);
  });
});
