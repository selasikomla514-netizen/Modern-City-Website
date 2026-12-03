import rawHotelData from './hotelData.json';
import type {
  BookingVerificationResult,
  ConferenceHall,
  Enquiry,
  FacilityItem,
  GalleryItem,
  HotelContent,
  HotelSettings,
  Reservation,
  RoomCategory,
  RoomCategoryId,
} from '../types/hotel';

export interface PublicHotelPayload {
  rooms: RoomCategory[];
  facilities: FacilityItem[];
  conferenceHalls: ConferenceHall[];
  gallery: GalleryItem[];
  content: HotelContent;
  settings: HotelSettings;
}

const LOCAL_RESERVATIONS_KEY = 'mch_local_reservations_v1';
const LOCAL_ENQUIRIES_KEY = 'mch_local_enquiries_v1';

const typedRaw = rawHotelData as {
  rooms: RoomCategory[];
  facilities: FacilityItem[];
  conferenceHalls: ConferenceHall[];
  gallery: GalleryItem[];
  content: HotelContent;
  settings: Omit<HotelSettings, 'simulateCalendarFailure' | 'adminPasscode'>;
};

export const PUBLIC_HOTEL_DATA: PublicHotelPayload = {
  rooms: typedRaw.rooms,
  facilities: typedRaw.facilities.filter((facility) => facility.operational),
  conferenceHalls: typedRaw.conferenceHalls,
  gallery: typedRaw.gallery,
  content: typedRaw.content,
  settings: {
    ...typedRaw.settings,
    simulateCalendarFailure: false,
    adminPasscode: '',
  },
};

export function getPublicHotelData(): PublicHotelPayload {
  return PUBLIC_HOTEL_DATA;
}

function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function computeStayNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

function addOneDay(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + 1);
  return dt.toISOString().slice(0, 10);
}

function readLocalReservations(): Reservation[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_RESERVATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Reservation[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReservations(items: Reservation[]): void {
  try {
    window.localStorage.setItem(LOCAL_RESERVATIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function calculateLocalAvailableRooms(
  rooms: RoomCategory[],
  roomCategoryId: RoomCategoryId,
  checkIn: string,
  checkOut: string
): { availableRooms: number; totalRooms: number } {
  const room = rooms.find((r) => r.id === roomCategoryId);
  if (!room) return { availableRooms: 0, totalRooms: 0 };

  const existing = readLocalReservations().filter(
    (res) =>
      res.roomCategoryId === roomCategoryId &&
      res.status !== 'CANCELLED' &&
      datesOverlap(checkIn, checkOut, res.checkIn, res.checkOut)
  );
  const reservedCount = existing.reduce((sum, res) => sum + res.roomsCount, 0);
  return {
    availableRooms: Math.max(0, room.inventoryCount - reservedCount),
    totalRooms: room.inventoryCount,
  };
}

export function getLocalUnavailableDates(
  rooms: RoomCategory[],
  roomCategoryId: RoomCategoryId,
  month: string,
  roomsRequested: number
): string[] {
  const [yearStr, monthStr] = month.split('-');
  const year = Number(yearStr);
  const mon = Number(monthStr);
  if (!year || !mon || mon < 1 || mon > 12) return [];

  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const unavailable: string[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${yearStr}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const nextDateStr = addOneDay(dateStr);
    const { availableRooms } = calculateLocalAvailableRooms(
      rooms,
      roomCategoryId,
      dateStr,
      nextDateStr
    );
    if (availableRooms < roomsRequested) {
      unavailable.push(dateStr);
    }
  }
  return unavailable;
}

export function verifyLocalStay(
  rooms: RoomCategory[],
  roomCategoryId: RoomCategoryId,
  checkIn: string,
  checkOut: string,
  roomsCount: number
): BookingVerificationResult {
  const room = rooms.find((r) => r.id === roomCategoryId);
  if (!room) {
    return {
      available: false,
      remainingRooms: 0,
      totalRooms: 0,
      nights: 0,
      pricePerNight: 0,
      estimatedTotal: 0,
      message: 'Room category not found.',
    };
  }

  const nights = computeStayNights(checkIn, checkOut);
  if (nights <= 0) {
    return {
      available: false,
      remainingRooms: room.inventoryCount,
      totalRooms: room.inventoryCount,
      nights: 0,
      pricePerNight: room.startingPrice,
      estimatedTotal: 0,
      message: 'Check-out date must be after check-in date.',
    };
  }

  const requested = Math.max(1, Number(roomsCount || 1));
  const { availableRooms, totalRooms } = calculateLocalAvailableRooms(
    rooms,
    roomCategoryId,
    checkIn,
    checkOut
  );
  const available = availableRooms >= requested;

  return {
    available,
    remainingRooms: availableRooms,
    totalRooms,
    nights,
    pricePerNight: room.startingPrice,
    estimatedTotal: room.startingPrice * nights * requested,
    message: available
      ? undefined
      : 'Sorry, this room category is not available for your selected dates. Please choose alternative dates or contact our reservations team.',
  };
}

function generateLocalReference(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MCH-${year}-${suffix}`;
}

export function createLocalReservation(
  rooms: RoomCategory[],
  params: {
    roomCategoryId: RoomCategoryId;
    checkIn: string;
    checkOut: string;
    roomsCount: number;
    guestsCount: number;
    guestName: string;
    phoneNumber: string;
    email?: string;
    specialRequest?: string;
  }
): { reservation?: Reservation; error?: string } {
  const room = rooms.find((r) => r.id === params.roomCategoryId);
  if (!room) {
    return { error: 'Selected room category does not exist.' };
  }

  const nights = computeStayNights(params.checkIn, params.checkOut);
  if (nights <= 0) {
    return { error: 'Check-out date must be after check-in date.' };
  }

  const roomsCount = Math.max(1, Number(params.roomsCount || 1));
  const guestsCount = Math.max(1, Number(params.guestsCount || 1));
  const { availableRooms } = calculateLocalAvailableRooms(
    rooms,
    room.id,
    params.checkIn,
    params.checkOut
  );

  if (availableRooms < roomsCount) {
    return {
      error:
        'Sorry, this room category is not available for your selected dates. Please choose alternative dates or contact our reservations team.',
    };
  }

  const nowIso = new Date().toISOString();
  const reservation: Reservation = {
    id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    reference: generateLocalReference(),
    roomCategoryId: room.id,
    roomCategoryName: room.name,
    checkIn: params.checkIn,
    checkOut: params.checkOut,
    nights,
    roomsCount,
    guestsCount,
    pricePerNight: room.startingPrice,
    estimatedTotal: room.startingPrice * nights * roomsCount,
    guestName: params.guestName.trim(),
    phoneNumber: params.phoneNumber.trim(),
    email: params.email?.trim() || undefined,
    specialRequest: params.specialRequest?.trim() || undefined,
    status: 'PENDING CONFIRMATION',
    calendarSyncStatus: 'PENDING_ADMIN_SYNC',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const existing = readLocalReservations();
  writeLocalReservations([reservation, ...existing]);
  return { reservation };
}

export function saveLocalEnquiry(params: {
  type: 'General' | 'Conference & Events';
  guestName: string;
  phoneNumber: string;
  email?: string;
  subject: string;
  eventType?: string;
  preferredDate?: string;
  attendees?: string;
  message: string;
}): Enquiry {
  const entry: Enquiry = {
    id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: params.type,
    guestName: params.guestName.trim(),
    phoneNumber: params.phoneNumber.trim(),
    email: params.email?.trim() || undefined,
    subject: params.subject.trim(),
    eventType: params.eventType?.trim() || undefined,
    preferredDate: params.preferredDate?.trim() || undefined,
    attendees: params.attendees?.trim() || undefined,
    message: params.message.trim(),
    status: 'New',
    createdAt: new Date().toISOString(),
  };

  try {
    const raw = window.localStorage.getItem(LOCAL_ENQUIRIES_KEY);
    const existing = raw ? (JSON.parse(raw) as Enquiry[]) : [];
    const next = Array.isArray(existing) ? [entry, ...existing] : [entry];
    window.localStorage.setItem(LOCAL_ENQUIRIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in private browsing
  }

  return entry;
}
