export interface BookingInfo {
  checkIn?: string | null;
  checkOut?: string | null;
  guests?: number | null;
}

export type MissingBookingField = "check_in" | "check_out" | "guests" | null;

export function isReservationExpired(
  createdAtIso: string,
  now: Date = new Date(),
  ttlHours = 24,
): boolean {
  const createdAt = new Date(createdAtIso);
  if (Number.isNaN(createdAt.getTime())) return false;

  const ageMs = now.getTime() - createdAt.getTime();
  return ageMs >= ttlHours * 60 * 60 * 1000;
}

export function getMissingBookingField(info: BookingInfo): MissingBookingField {
  const hasCheckIn = Boolean(info.checkIn);
  const hasCheckOut = Boolean(info.checkOut);
  const hasGuests = typeof info.guests === "number" && info.guests > 0;

  if (!hasCheckIn) return "check_in";
  if (!hasCheckOut) return "check_out";
  if (!hasGuests) return "guests";
  return null;
}

export function shouldAutoOpenAssistant(options: {
  hasShownInSession: boolean;
  viewportWidth: number;
  desktopMinWidth?: number;
}): boolean {
  const desktopMinWidth = options.desktopMinWidth ?? 1024;
  if (options.hasShownInSession) return false;
  return options.viewportWidth >= desktopMinWidth;
}
