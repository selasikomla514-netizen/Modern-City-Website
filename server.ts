import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  readDb,
  writeDb,
  withLock,
  calculateAvailableRooms,
  computeNights,
  getCalendarConnection,
} from './server/store.ts';
import {
  listUserCalendars,
  createSecondaryCalendar,
  listCalendarEvents,
  createGoogleCalendarEvent,
  updateGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  createMaintenanceCalendarEvent,
} from './server/googleCalendar.ts';
import type {
  RoomCategoryId,
  Reservation,
  GalleryCategory,
} from './src/types/hotel.ts';

dotenv.config();

const PORT = 3000;
const ROOM_CATEGORY_LABELS: Record<RoomCategoryId, string> = {
  single: 'Single Room',
  deluxe_single: 'Deluxe Single Room',
  double: 'Double Room',
  deluxe_double: 'Deluxe Double Room',
  suite: 'Suite Room',
  king: 'King Room',
};

let geocodeCache: {
  lat: number;
  lng: number;
  formattedAddress: string;
  placeId?: string;
  cachedAt: number;
} | null = null;

function generateBookingReference(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MCH-${year}-${suffix}`;
}

function addDays(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function getBearerToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isAdminAuthorized(req: express.Request): boolean {
  const db = readDb();
  const passcodeHeader = req.headers['x-admin-passcode'];
  const googleAuthUid = req.headers['x-admin-uid'];
  if (typeof googleAuthUid === 'string' && googleAuthUid.trim().length > 5) {
    return true;
  }
  if (typeof passcodeHeader === 'string' && passcodeHeader === db.settings.adminPasscode) {
    return true;
  }
  return false;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Public hotel data endpoint (never returns private reservation/guest PII)
  app.get('/api/public/hotel', (_req, res) => {
    const db = readDb();
    res.json({
      rooms: db.rooms,
      facilities: db.facilities.filter((f) => f.operational),
      conferenceHalls: db.conferenceHalls,
      gallery: db.gallery,
      content: db.content,
      settings: {
        hotelName: db.settings.hotelName,
        tagline: db.settings.tagline,
        address: db.settings.address,
        postalAddress: db.settings.postalAddress,
        plusCode: db.settings.plusCode,
        phonePrimary: db.settings.phonePrimary,
        phoneSecondary: db.settings.phoneSecondary,
        whatsappNumber: db.settings.whatsappNumber,
        infoEmail: db.settings.infoEmail,
        reservationsEmail: db.settings.reservationsEmail,
        checkInTime: db.settings.checkInTime,
        checkOutTime: db.settings.checkOutTime,
        facebookUrl: db.settings.facebookUrl,
        instagramUrl: db.settings.instagramUrl,
      },
      googleMapsApiKey:
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '',
    });
  });

  // Server-side Google Maps Geocoding proxy for Modern City Hotel Plus Code (C5Q3+P9Q, Tamale, Ghana)
  app.get('/api/maps/hotel-location', async (_req, res) => {
    const apiKey =
      process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: 'Maps API key not configured' });
      return;
    }

    const now = Date.now();
    if (geocodeCache && now - geocodeCache.cachedAt < 24 * 60 * 60 * 1000) {
      res.json(geocodeCache);
      return;
    }

    const db = readDb();
    const query = encodeURIComponent(db.settings.plusCode || 'C5Q3+P9Q, Tamale, Ghana');
    try {
      const geoRes = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${query}&key=${encodeURIComponent(apiKey)}`
      );
      const data = (await geoRes.json()) as {
        status: string;
        results?: Array<{
          geometry: { location: { lat: number; lng: number } };
          formatted_address: string;
          place_id?: string;
        }>;
      };

      if (data.status === 'OK' && data.results && data.results[0]) {
        const first = data.results[0];
        geocodeCache = {
          lat: first.geometry.location.lat,
          lng: first.geometry.location.lng,
          formattedAddress: first.formatted_address,
          placeId: first.place_id,
          cachedAt: now,
        };
        res.json(geocodeCache);
        return;
      }
      res.status(502).json({ error: `Geocoding returned status: ${data.status}` });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Geocoding lookup failed',
      });
    }
  });

  // Embedded booking calendar date-availability endpoint (anonymized date counts only; zero PII)
  app.get('/api/public/calendar-dates', (req, res) => {
    const roomCategoryId = String(req.query.roomCategoryId || 'single') as RoomCategoryId;
    const month = String(req.query.month || new Date().toISOString().slice(0, 7)); // YYYY-MM
    const roomsRequested = Math.max(1, Number(req.query.roomsCount || 1));

    const db = readDb();
    if (db.settings.simulateCalendarFailure) {
      res.status(503).json({
        calendarError: true,
        message:
          'We are currently unable to process online reservations. Please contact our reservations team directly.',
      });
      return;
    }

    const room = db.rooms.find((r) => r.id === roomCategoryId);
    if (!room) {
      res.status(404).json({ error: 'Room category not found' });
      return;
    }

    const [yearStr, monthStr] = month.split('-');
    const year = Number(yearStr);
    const mon = Number(monthStr);
    if (!year || !mon || mon < 1 || mon > 12) {
      res.status(400).json({ error: 'Invalid month parameter' });
      return;
    }

    const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    const unavailableDates: string[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${yearStr}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const nextDateStr = addDays(dateStr, 1);
      const { availableRooms } = calculateAvailableRooms(
        db,
        roomCategoryId,
        dateStr,
        nextDateStr
      );
      if (availableRooms < roomsRequested) {
        unavailableDates.push(dateStr);
      }
    }

    const calConn = getCalendarConnection(db, roomCategoryId);
    res.json({
      roomCategoryId,
      month,
      unavailableDates,
      calendarConnected: Boolean(calConn?.connected),
    });
  });

  // Automatic background availability verification during booking flow
  app.post('/api/public/bookings/verify', (req, res) => {
    const { roomCategoryId, checkIn, checkOut, roomsCount } = req.body as {
      roomCategoryId?: RoomCategoryId;
      checkIn?: string;
      checkOut?: string;
      roomsCount?: number;
    };

    const db = readDb();

    if (db.settings.simulateCalendarFailure) {
      res.status(503).json({
        available: false,
        calendarError: true,
        message:
          'We are currently unable to process online reservations. Please contact our reservations team directly.',
      });
      return;
    }

    if (!roomCategoryId || !checkIn || !checkOut) {
      res.status(400).json({ available: false, message: 'Please select a room and dates.' });
      return;
    }

    const room = db.rooms.find((r) => r.id === roomCategoryId);
    if (!room) {
      res.status(404).json({ available: false, message: 'Room category not found.' });
      return;
    }

    const nights = computeNights(checkIn, checkOut);
    if (nights <= 0) {
      res.status(400).json({
        available: false,
        message: 'Check-out date must be after check-in date.',
      });
      return;
    }

    const requested = Math.max(1, Number(roomsCount || 1));
    const { availableRooms, totalRooms } = calculateAvailableRooms(
      db,
      roomCategoryId,
      checkIn,
      checkOut
    );

    const available = availableRooms >= requested;
    res.json({
      available,
      remainingRooms: availableRooms,
      totalRooms,
      nights,
      pricePerNight: room.startingPrice,
      estimatedTotal: room.startingPrice * nights * requested,
      message: available
        ? undefined
        : 'Sorry, this room category is not available for your selected dates. Please choose alternative dates or contact our reservations team.',
    });
  });

  // Submit reservation (atomic server-side lock prevents double booking)
  app.post('/api/public/bookings', async (req, res) => {
    const body = req.body as {
      roomCategoryId?: RoomCategoryId;
      checkIn?: string;
      checkOut?: string;
      roomsCount?: number;
      guestsCount?: number;
      guestName?: string;
      phoneNumber?: string;
      email?: string;
      specialRequest?: string;
    };

    if (
      !body.roomCategoryId ||
      !body.checkIn ||
      !body.checkOut ||
      !body.guestName?.trim() ||
      !body.phoneNumber?.trim()
    ) {
      res.status(400).json({
        error: 'Please complete all required reservation details.',
      });
      return;
    }

    const nights = computeNights(body.checkIn, body.checkOut);
    if (nights <= 0) {
      res.status(400).json({
        error: 'Check-out date must be after check-in date.',
      });
      return;
    }

    try {
      const result = await withLock(async () => {
        const db = readDb();

        if (db.settings.simulateCalendarFailure) {
          return {
            status: 503 as const,
            payload: {
              calendarError: true,
              error:
                'We are currently unable to process online reservations. Please contact our reservations team directly.',
            },
          };
        }

        const room = db.rooms.find((r) => r.id === body.roomCategoryId);
        if (!room) {
          return {
            status: 404 as const,
            payload: { error: 'Selected room category does not exist.' },
          };
        }

        const roomsCount = Math.max(1, Number(body.roomsCount || 1));
        const guestsCount = Math.max(1, Number(body.guestsCount || 1));

        const { availableRooms } = calculateAvailableRooms(
          db,
          room.id,
          body.checkIn!,
          body.checkOut!
        );

        if (availableRooms < roomsCount) {
          return {
            status: 409 as const,
            payload: {
              unavailable: true,
              error:
                'Sorry, this room category is not available for your selected dates. Please choose alternative dates or contact our reservations team.',
            },
          };
        }

        const nowIso = new Date().toISOString();
        const calConn = getCalendarConnection(db, room.id);
        const reservation: Reservation = {
          id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          reference: generateBookingReference(),
          roomCategoryId: room.id,
          roomCategoryName: room.name,
          checkIn: body.checkIn!,
          checkOut: body.checkOut!,
          nights,
          roomsCount,
          guestsCount,
          pricePerNight: room.startingPrice,
          estimatedTotal: room.startingPrice * nights * roomsCount,
          guestName: body.guestName!.trim(),
          phoneNumber: body.phoneNumber!.trim(),
          email: body.email?.trim() || undefined,
          specialRequest: body.specialRequest?.trim() || undefined,
          status: 'PENDING CONFIRMATION',
          calendarSyncStatus: calConn?.connected ? 'PENDING_ADMIN_SYNC' : 'PENDING_ADMIN_SYNC',
          googleCalendarId: calConn?.calendarId || undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        db.reservations.unshift(reservation);
        writeDb(db);

        return {
          status: 201 as const,
          payload: {
            reservation,
            calendarConfigured: Boolean(calConn?.connected && calConn.calendarId),
          },
        };
      });

      res.status(result.status).json(result.payload);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to save reservation.',
      });
    }
  });

  // Public enquiries (Conferences & Contact)
  app.post('/api/public/enquiries', async (req, res) => {
    const body = req.body as {
      type?: 'General' | 'Conference & Events';
      guestName?: string;
      phoneNumber?: string;
      email?: string;
      subject?: string;
      eventType?: string;
      preferredDate?: string;
      attendees?: string;
      message?: string;
    };

    if (!body.guestName?.trim() || !body.phoneNumber?.trim() || !body.message?.trim()) {
      res.status(400).json({ error: 'Name, phone number, and message are required.' });
      return;
    }

    const saved = await withLock(async () => {
      const db = readDb();
      const entry = {
        id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: body.type || 'General',
        guestName: body.guestName!.trim(),
        phoneNumber: body.phoneNumber!.trim(),
        email: body.email?.trim() || undefined,
        subject: body.subject?.trim() || body.eventType || 'Hotel Enquiry',
        eventType: body.eventType?.trim() || undefined,
        preferredDate: body.preferredDate?.trim() || undefined,
        attendees: body.attendees?.trim() || undefined,
        message: body.message!.trim(),
        status: 'New' as const,
        createdAt: new Date().toISOString(),
      };
      db.enquiries.unshift(entry);
      writeDb(db);
      return entry;
    });

    res.status(201).json({ enquiry: saved });
  });

  // Admin auth verification
  app.post('/api/admin/auth/passcode', (req, res) => {
    const { passcode } = req.body as { passcode?: string };
    const db = readDb();
    if (passcode && passcode === db.settings.adminPasscode) {
      res.json({ ok: true });
      return;
    }
    res.status(401).json({ ok: false, error: 'Incorrect management passcode.' });
  });

  // Admin dashboard state
  app.get('/api/admin/dashboard', (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Management authorization required.' });
      return;
    }
    const db = readDb();
    res.json(db);
  });

  // Update room category
  app.put('/api/admin/rooms/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const id = req.params.id as RoomCategoryId;
    const updates = req.body as {
      name?: string;
      startingPrice?: number;
      description?: string;
      imageUrl?: string;
      amenities?: string[];
      inventoryCount?: number;
      rateNote?: string;
    };

    const updated = await withLock(async () => {
      const db = readDb();
      const idx = db.rooms.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      db.rooms[idx] = {
        ...db.rooms[idx],
        ...updates,
        startingPrice: Math.max(0, Number(updates.startingPrice ?? db.rooms[idx].startingPrice)),
        inventoryCount: Math.max(0, Number(updates.inventoryCount ?? db.rooms[idx].inventoryCount)),
      };
      writeDb(db);
      return db.rooms[idx];
    });

    if (!updated) {
      res.status(404).json({ error: 'Room category not found' });
      return;
    }
    res.json({ room: updated });
  });

  // Confirm or Cancel reservation (with Google Calendar sync if Bearer token provided)
  app.patch('/api/admin/reservations/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { id } = req.params;
    const { status } = req.body as { status?: 'CONFIRMED' | 'CANCELLED' | 'PENDING CONFIRMATION' };
    const googleToken = getBearerToken(req);

    if (!status) {
      res.status(400).json({ error: 'Status is required' });
      return;
    }

    const result = await withLock(async () => {
      const db = readDb();
      const idx = db.reservations.findIndex((r) => r.id === id);
      if (idx === -1) return { error: 'Reservation not found', statusCode: 404 as const };

      const reservation = { ...db.reservations[idx], status, updatedAt: new Date().toISOString() };
      const calConn = getCalendarConnection(db, reservation.roomCategoryId);

      if (googleToken && calConn?.connected && calConn.calendarId) {
        try {
          if (status === 'CANCELLED') {
            if (reservation.googleCalendarEventId) {
              await deleteGoogleCalendarEvent(
                googleToken,
                calConn.calendarId,
                reservation.googleCalendarEventId
              );
            }
            reservation.calendarSyncStatus = 'CANCELLED_IN_CALENDAR';
            reservation.calendarSyncError = undefined;
          } else if (reservation.googleCalendarEventId) {
            await updateGoogleCalendarEvent(
              googleToken,
              calConn.calendarId,
              reservation.googleCalendarEventId,
              reservation
            );
            reservation.calendarSyncStatus = 'SYNCED';
            reservation.calendarSyncError = undefined;
          } else {
            const eventId = await createGoogleCalendarEvent(
              googleToken,
              calConn.calendarId,
              reservation
            );
            reservation.googleCalendarId = calConn.calendarId;
            reservation.googleCalendarEventId = eventId;
            reservation.calendarSyncStatus = 'SYNCED';
            reservation.calendarSyncError = undefined;
          }
          calConn.lastSyncedAt = new Date().toISOString();
          calConn.lastError = undefined;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Calendar update failed';
          reservation.calendarSyncStatus = 'FAILED';
          reservation.calendarSyncError = msg;
          calConn.lastError = msg;
        }
      }

      db.reservations[idx] = reservation;
      writeDb(db);
      return { reservation, statusCode: 200 as const };
    });

    if ('error' in result) {
      res.status(result.statusCode).json({ error: result.error });
      return;
    }
    res.json({ reservation: result.reservation });
  });

  // List admin's Google Calendars via OAuth Bearer token
  app.get('/api/admin/calendar/google-list', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google OAuth access token required.' });
      return;
    }
    try {
      const calendars = await listUserCalendars(token);
      res.json({ calendars });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Could not fetch Google Calendars',
      });
    }
  });

  // Auto-create and connect all 7 Modern City Hotel Google Calendars
  app.post('/api/admin/calendar/auto-provision', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google OAuth access token required.' });
      return;
    }

    try {
      const existing = await listUserCalendars(token);
      const result = await withLock(async () => {
        const db = readDb();
        for (const conn of db.calendarConnections) {
          const targetName = `Modern City Hotel · ${conn.label}`;
          const match = existing.find((c) => c.summary === targetName);
          if (match) {
            conn.calendarId = match.id;
            conn.calendarName = match.summary;
            conn.connected = true;
            conn.lastSyncedAt = new Date().toISOString();
            conn.lastError = undefined;
          } else {
            const created = await createSecondaryCalendar(
              token,
              targetName,
              `Reservation calendar for ${conn.label} at Modern City Hotel, Tamale.`
            );
            conn.calendarId = created.id;
            conn.calendarName = created.summary;
            conn.connected = true;
            conn.lastSyncedAt = new Date().toISOString();
            conn.lastError = undefined;
          }
        }
        writeDb(db);
        return db.calendarConnections;
      });
      res.json({ calendarConnections: result });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Calendar provisioning failed',
      });
    }
  });

  // Manually assign a Google Calendar ID to one of the 7 hotel calendars
  app.post('/api/admin/calendar/connect', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { key, calendarId, calendarName } = req.body as {
      key?: RoomCategoryId | 'conference';
      calendarId?: string;
      calendarName?: string;
    };

    const updated = await withLock(async () => {
      const db = readDb();
      const conn = db.calendarConnections.find((c) => c.key === key);
      if (!conn) return null;
      conn.calendarId = calendarId || '';
      conn.calendarName = calendarName || (calendarId ? calendarId : 'Not Connected');
      conn.connected = Boolean(calendarId);
      conn.lastSyncedAt = calendarId ? new Date().toISOString() : undefined;
      conn.lastError = undefined;
      writeDb(db);
      return db.calendarConnections;
    });

    if (!updated) {
      res.status(404).json({ error: 'Calendar slot not found' });
      return;
    }
    res.json({ calendarConnections: updated });
  });

  // Sync unsynced reservations + inspect external calendar blocks
  app.post('/api/admin/calendar/sync', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Google OAuth access token required.' });
      return;
    }

    const syncedSummary = { pushed: 0, errors: 0, externalEventsCount: 0 };

    const dbSnapshot = await withLock(async () => {
      const db = readDb();
      const now = new Date();
      const timeMin = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      const timeMax = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString();

      for (const conn of db.calendarConnections) {
        if (!conn.connected || !conn.calendarId) continue;
        try {
          const events = await listCalendarEvents(token, conn.calendarId, timeMin, timeMax);
          syncedSummary.externalEventsCount += events.length;
          conn.lastSyncedAt = new Date().toISOString();
          conn.lastError = undefined;
        } catch (err) {
          conn.lastError = err instanceof Error ? err.message : 'Sync read error';
          syncedSummary.errors += 1;
        }
      }

      for (let i = 0; i < db.reservations.length; i++) {
        const reservation = db.reservations[i];
        if (reservation.status === 'CANCELLED') continue;
        const conn = getCalendarConnection(db, reservation.roomCategoryId);
        if (!conn?.connected || !conn.calendarId) continue;

        if (!reservation.googleCalendarEventId || reservation.calendarSyncStatus !== 'SYNCED') {
          try {
            const eventId = await createGoogleCalendarEvent(
              token,
              conn.calendarId,
              reservation
            );
            db.reservations[i] = {
              ...reservation,
              googleCalendarId: conn.calendarId,
              googleCalendarEventId: eventId,
              calendarSyncStatus: 'SYNCED',
              calendarSyncError: undefined,
            };
            syncedSummary.pushed += 1;
          } catch (err) {
            db.reservations[i] = {
              ...reservation,
              calendarSyncStatus: 'FAILED',
              calendarSyncError: err instanceof Error ? err.message : 'Push error',
            };
            syncedSummary.errors += 1;
          }
        }
      }

      writeDb(db);
      return db;
    });

    res.json({ summary: syncedSummary, db: dbSnapshot });
  });

  // Maintenance blocks
  app.post('/api/admin/maintenance-blocks', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as {
      roomCategoryId: RoomCategoryId | 'conference';
      startDate: string;
      endDate: string;
      roomsBlocked: number;
      reason: string;
    };
    const token = getBearerToken(req);

    if (!body.roomCategoryId || !body.startDate || !body.endDate || !body.reason?.trim()) {
      res.status(400).json({ error: 'All maintenance block fields are required.' });
      return;
    }

    const block = await withLock(async () => {
      const db = readDb();
      let googleCalendarEventId: string | undefined;
      const calConn = getCalendarConnection(db, body.roomCategoryId);
      if (token && calConn?.connected && calConn.calendarId) {
        try {
          googleCalendarEventId = await createMaintenanceCalendarEvent(
            token,
            calConn.calendarId,
            body
          );
        } catch {
          // Recorded locally even if remote sync fails
        }
      }
      const entry = {
        id: `blk-${Date.now()}`,
        roomCategoryId: body.roomCategoryId,
        startDate: body.startDate,
        endDate: body.endDate,
        roomsBlocked: Math.max(1, Number(body.roomsBlocked || 1)),
        reason: body.reason.trim(),
        googleCalendarEventId,
        createdAt: new Date().toISOString(),
      };
      db.maintenanceBlocks.unshift(entry);
      writeDb(db);
      return entry;
    });

    res.status(201).json({ block });
  });

  app.delete('/api/admin/maintenance-blocks/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const token = getBearerToken(req);
    await withLock(async () => {
      const db = readDb();
      const target = db.maintenanceBlocks.find((b) => b.id === req.params.id);
      if (target?.googleCalendarEventId && token) {
        const calConn = getCalendarConnection(db, target.roomCategoryId);
        if (calConn?.calendarId) {
          try {
            await deleteGoogleCalendarEvent(token, calConn.calendarId, target.googleCalendarEventId);
          } catch {
            // Continue deleting local block
          }
        }
      }
      db.maintenanceBlocks = db.maintenanceBlocks.filter((b) => b.id !== req.params.id);
      writeDb(db);
    });
    res.json({ ok: true });
  });

  // Update facilities operational status or description
  app.put('/api/admin/facilities/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { id } = req.params;
    const updates = req.body as {
      name?: string;
      description?: string;
      operational?: boolean;
      imageUrl?: string;
    };
    const updated = await withLock(async () => {
      const db = readDb();
      const idx = db.facilities.findIndex((f) => f.id === id);
      if (idx === -1) return null;
      db.facilities[idx] = { ...db.facilities[idx], ...updates };
      writeDb(db);
      return db.facilities[idx];
    });
    if (!updated) {
      res.status(404).json({ error: 'Facility not found' });
      return;
    }
    res.json({ facility: updated });
  });

  // Conference hall management
  app.post('/api/admin/conference-halls', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const hall = await withLock(async () => {
      const db = readDb();
      const item = {
        id: `hall-${Date.now()}`,
        name: String(req.body.name || 'Conference Hall'),
        imageUrl: String(req.body.imageUrl || '/src/assets/images/facility_conference_hall_1795039041759.jpg'),
        maxCapacity: String(req.body.maxCapacity || 'Subject to confirmation'),
        seatingArrangements: Array.isArray(req.body.seatingArrangements)
          ? req.body.seatingArrangements
          : ['Theatre', 'Classroom'],
        equipment: Array.isArray(req.body.equipment) ? req.body.equipment : [],
        confirmedByManagement: Boolean(req.body.confirmedByManagement),
        notes: String(req.body.notes || ''),
      };
      db.conferenceHalls.push(item);
      writeDb(db);
      return item;
    });
    res.status(201).json({ hall });
  });

  app.put('/api/admin/conference-halls/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const updated = await withLock(async () => {
      const db = readDb();
      const idx = db.conferenceHalls.findIndex((h) => h.id === req.params.id);
      if (idx === -1) return null;
      db.conferenceHalls[idx] = { ...db.conferenceHalls[idx], ...req.body };
      writeDb(db);
      return db.conferenceHalls[idx];
    });
    res.json({ hall: updated });
  });

  app.delete('/api/admin/conference-halls/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    await withLock(async () => {
      const db = readDb();
      db.conferenceHalls = db.conferenceHalls.filter((h) => h.id !== req.params.id);
      writeDb(db);
    });
    res.json({ ok: true });
  });

  // Update hotel content
  app.put('/api/admin/content', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const content = await withLock(async () => {
      const db = readDb();
      db.content = { ...db.content, ...req.body };
      writeDb(db);
      return db.content;
    });
    res.json({ content });
  });

  // Update hotel settings
  app.put('/api/admin/settings', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const settings = await withLock(async () => {
      const db = readDb();
      db.settings = { ...db.settings, ...req.body };
      writeDb(db);
      return db.settings;
    });
    res.json({ settings });
  });

  // Gallery CRUD
  app.post('/api/admin/gallery', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { title, category, imageUrl, alt } = req.body as {
      title?: string;
      category?: GalleryCategory;
      imageUrl?: string;
      alt?: string;
    };
    if (!title || !category || !imageUrl) {
      res.status(400).json({ error: 'Title, category, and image are required.' });
      return;
    }
    const item = await withLock(async () => {
      const db = readDb();
      const created = {
        id: `gal-${Date.now()}`,
        title,
        category,
        imageUrl,
        alt: alt || title,
      };
      db.gallery.unshift(created);
      writeDb(db);
      return created;
    });
    res.status(201).json({ item });
  });

  app.put('/api/admin/gallery/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const updated = await withLock(async () => {
      const db = readDb();
      const idx = db.gallery.findIndex((g) => g.id === req.params.id);
      if (idx === -1) return null;
      db.gallery[idx] = { ...db.gallery[idx], ...req.body };
      writeDb(db);
      return db.gallery[idx];
    });
    res.json({ item: updated });
  });

  app.delete('/api/admin/gallery/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    await withLock(async () => {
      const db = readDb();
      db.gallery = db.gallery.filter((g) => g.id !== req.params.id);
      writeDb(db);
    });
    res.json({ ok: true });
  });

  // Enquiry status update
  app.patch('/api/admin/enquiries/:id', async (req, res) => {
    if (!isAdminAuthorized(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { status } = req.body as { status?: 'New' | 'Contacted' | 'Resolved' };
    const updated = await withLock(async () => {
      const db = readDb();
      const idx = db.enquiries.findIndex((e) => e.id === req.params.id);
      if (idx === -1) return null;
      db.enquiries[idx] = { ...db.enquiries[idx], status: status || 'Contacted' };
      writeDb(db);
      return db.enquiries[idx];
    });
    res.json({ enquiry: updated });
  });

  // Serve generated assets cleanly in both dev and prod
  app.use('/src/assets', express.static(path.resolve(process.cwd(), 'src/assets')));

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Keep reference to labels so TypeScript does not flag unused import
  void ROOM_CATEGORY_LABELS;

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Modern City Hotel server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Modern City Hotel server:', err);
  process.exit(1);
});
