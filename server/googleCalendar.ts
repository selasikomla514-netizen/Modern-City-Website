import type { Reservation, RoomCategoryId } from '../src/types/hotel.ts';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

export interface GoogleCalendarListItem {
  id: string;
  summary: string;
  description?: string;
  primary?: boolean;
  accessRole?: string;
}

export interface GoogleCalendarEventItem {
  id: string;
  summary?: string;
  description?: string;
  status?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
}

export async function listUserCalendars(
  accessToken: string
): Promise<GoogleCalendarListItem[]> {
  const res = await fetch(`${CALENDAR_API_BASE}/users/me/calendarList`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar list failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { items?: GoogleCalendarListItem[] };
  return data.items || [];
}

export async function createSecondaryCalendar(
  accessToken: string,
  summary: string,
  description: string
): Promise<GoogleCalendarListItem> {
  const res = await fetch(`${CALENDAR_API_BASE}/calendars`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary,
      description,
      timeZone: 'Africa/Accra',
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create calendar "${summary}" (${res.status}): ${errText}`);
  }
  return (await res.json()) as GoogleCalendarListItem;
}

export async function listCalendarEvents(
  accessToken: string,
  calendarId: string,
  timeMinIso: string,
  timeMaxIso: string
): Promise<GoogleCalendarEventItem[]> {
  const params = new URLSearchParams({
    timeMin: timeMinIso,
    timeMax: timeMaxIso,
    singleEvents: 'true',
    orderBy: 'startTime',
  });
  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to fetch calendar events (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { items?: GoogleCalendarEventItem[] };
  return data.items || [];
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  reservation: Reservation
): Promise<string> {
  const summary = `[${reservation.status}] ${reservation.reference} · ${reservation.roomCategoryName} (${reservation.roomsCount} room${reservation.roomsCount > 1 ? 's' : ''})`;
  const descriptionLines = [
    `Booking Reference: ${reservation.reference}`,
    `Room Category: ${reservation.roomCategoryName}`,
    `Rooms Reserved: ${reservation.roomsCount}`,
    `Guests: ${reservation.guestsCount}`,
    `Guest Name: ${reservation.guestName}`,
    `Phone: ${reservation.phoneNumber}`,
    reservation.email ? `Email: ${reservation.email}` : null,
    reservation.specialRequest ? `Special Request: ${reservation.specialRequest}` : null,
    `Estimated Total: GH₵${reservation.estimatedTotal.toLocaleString()}`,
    `Status: ${reservation.status}`,
  ].filter(Boolean);

  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary,
        description: descriptionLines.join('\n'),
        start: { date: reservation.checkIn },
        end: { date: reservation.checkOut },
        extendedProperties: {
          private: {
            mchBookingReference: reservation.reference,
            mchRoomCategoryId: reservation.roomCategoryId,
            mchRoomsCount: String(reservation.roomsCount),
            mchStatus: reservation.status,
          },
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create Google Calendar event (${res.status}): ${errText}`);
  }

  const created = (await res.json()) as { id: string };
  return created.id;
}

export async function updateGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
  reservation: Reservation
): Promise<void> {
  const summary = `[${reservation.status}] ${reservation.reference} · ${reservation.roomCategoryName} (${reservation.roomsCount} room${reservation.roomsCount > 1 ? 's' : ''})`;
  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary,
        extendedProperties: {
          private: {
            mchBookingReference: reservation.reference,
            mchRoomCategoryId: reservation.roomCategoryId,
            mchRoomsCount: String(reservation.roomsCount),
            mchStatus: reservation.status,
          },
        },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to update Google Calendar event (${res.status}): ${errText}`);
  }
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string
): Promise<void> {
  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const errText = await res.text();
    throw new Error(`Failed to delete Google Calendar event (${res.status}): ${errText}`);
  }
}

export async function createMaintenanceCalendarEvent(
  accessToken: string,
  calendarId: string,
  block: {
    roomCategoryId: RoomCategoryId | 'conference';
    startDate: string;
    endDate: string;
    roomsBlocked: number;
    reason: string;
  }
): Promise<string> {
  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `[MAINTENANCE BLOCK] ${block.roomsBlocked} room(s) · ${block.reason}`,
        description: `Modern City Hotel maintenance block (${block.roomCategoryId})`,
        start: { date: block.startDate },
        end: { date: block.endDate },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create maintenance block event (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { id: string };
  return data.id;
}
