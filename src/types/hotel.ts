export type RoomCategoryId =
  | 'single'
  | 'deluxe_single'
  | 'double'
  | 'deluxe_double'
  | 'suite'
  | 'king';

export interface RoomCategory {
  id: RoomCategoryId;
  name: string;
  startingPrice: number;
  description: string;
  imageUrl: string;
  amenities: string[];
  inventoryCount: number;
  rateNote?: string;
}

export interface FacilityItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  category: 'leisure' | 'dining' | 'business' | 'service';
  operational: boolean;
  requiresConfirmation?: boolean;
}

export interface ConferenceHall {
  id: string;
  name: string;
  imageUrl: string;
  maxCapacity: string;
  seatingArrangements: string[];
  equipment: string[];
  confirmedByManagement: boolean;
  notes: string;
}

export type GalleryCategory =
  | 'Hotel Exterior'
  | 'Reception & Lobby'
  | 'Rooms & Suites'
  | 'Swimming Pool'
  | 'Restaurant & Dining'
  | 'Executive Bar'
  | 'Conference Halls'
  | 'Events & Celebrations'
  | 'Pool & Outdoor'
  | 'Exterior & Grounds'
  | 'Interior & Corridors';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  imageUrl: string;
  alt: string;
}

export type ReservationStatus = 'PENDING CONFIRMATION' | 'CONFIRMED' | 'CANCELLED';

export type CalendarSyncStatus =
  | 'SYNCED'
  | 'PENDING_ADMIN_SYNC'
  | 'FAILED'
  | 'CANCELLED_IN_CALENDAR';

export interface Reservation {
  id: string;
  reference: string;
  roomCategoryId: RoomCategoryId;
  roomCategoryName: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  roomsCount: number;
  guestsCount: number;
  pricePerNight: number;
  estimatedTotal: number;
  guestName: string;
  phoneNumber: string;
  email?: string;
  specialRequest?: string;
  status: ReservationStatus;
  calendarSyncStatus: CalendarSyncStatus;
  googleCalendarId?: string;
  googleCalendarEventId?: string;
  calendarSyncError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  id: string;
  type: 'General' | 'Conference & Events';
  guestName: string;
  phoneNumber: string;
  email?: string;
  subject: string;
  eventType?: string;
  preferredDate?: string;
  attendees?: string;
  message: string;
  status: 'New' | 'Contacted' | 'Resolved';
  createdAt: string;
}

export interface MaintenanceBlock {
  id: string;
  roomCategoryId: RoomCategoryId | 'conference';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (exclusive checkout date style)
  roomsBlocked: number;
  reason: string;
  googleCalendarEventId?: string;
  createdAt: string;
}

export interface CalendarConnection {
  key: RoomCategoryId | 'conference';
  label: string;
  calendarId: string;
  calendarName: string;
  connected: boolean;
  lastSyncedAt?: string;
  lastError?: string;
}

export interface HotelContent {
  heroIntro: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroDescription: string;
  welcomeHeading: string;
  welcomeBody: string;
  aboutHeroText: string;
  aboutStory: string;
  aboutPhilosophyHeading: string;
  aboutPhilosophyBody: string;
  restaurantHeading: string;
  restaurantSubheading: string;
  restaurantDescription: string;
  restaurantHoursNote: string;
  conferenceHeroHeadline: string;
  conferenceHeroText: string;
  conferenceOverview: string;
}

export interface HotelSettings {
  hotelName: string;
  tagline: string;
  address: string;
  postalAddress: string;
  plusCode: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappNumber: string;
  infoEmail: string;
  reservationsEmail: string;
  checkInTime: string;
  checkOutTime: string;
  facebookUrl: string;
  instagramUrl: string;
  simulateCalendarFailure: boolean;
  adminPasscode: string;
}

export interface HotelDatabase {
  rooms: RoomCategory[];
  facilities: FacilityItem[];
  conferenceHalls: ConferenceHall[];
  gallery: GalleryItem[];
  reservations: Reservation[];
  enquiries: Enquiry[];
  maintenanceBlocks: MaintenanceBlock[];
  calendarConnections: CalendarConnection[];
  content: HotelContent;
  settings: HotelSettings;
}

export interface BookingVerificationResult {
  available: boolean;
  remainingRooms: number;
  totalRooms: number;
  nights: number;
  pricePerNight: number;
  estimatedTotal: number;
  calendarError?: boolean;
  message?: string;
}
