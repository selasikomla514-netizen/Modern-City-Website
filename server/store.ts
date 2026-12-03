import fs from 'fs';
import path from 'path';
import type {
  HotelDatabase,
  RoomCategoryId,
  Reservation,
  CalendarConnection,
} from '../src/types/hotel.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'hotel-db.json');

const DEFAULT_DB: HotelDatabase = {
  rooms: [
    {
      id: 'single',
      name: 'Single Room',
      startingPrice: 690,
      description:
        'A comfortable and welcoming room designed for individual travellers seeking convenience and relaxation.',
      imageUrl: '/src/assets/images/room_single_1795039037151.jpg',
      amenities: ['Individual Accommodation', 'Complimentary Wi-Fi', '24-Hour Reception Access'],
      inventoryCount: 25,
      rateNote: 'Standard nightly starting rate, inclusive of complimentary Wi-Fi and 24-hour front desk support.',
    },
    {
      id: 'deluxe_single',
      name: 'Deluxe Single Room',
      startingPrice: 840,
      description:
        'An upgraded accommodation experience offering additional comfort and a refined atmosphere for individual guests.',
      imageUrl: '/src/assets/images/room_deluxe_single_1795039036310.jpg',
      amenities: ['Upgraded Individual Space', 'Complimentary Wi-Fi', 'Lounge Seating'],
      inventoryCount: 25,
      rateNote: 'Standard nightly starting rate with upgraded lounge seating and complimentary Wi-Fi.',
    },
    {
      id: 'double',
      name: 'Double Room',
      startingPrice: 940,
      description:
        'A welcoming accommodation option for couples or guests travelling together, with twin or double-bed arrangements available on request.',
      imageUrl: '/src/assets/images/regenerated_image_1795112453624.png',
      amenities: [
        'Twin or Double Bed (On Request)',
        'Complimentary Wi-Fi',
        '24-Hour Reception Access',
      ],
      inventoryCount: 25,
      rateNote: 'Standard nightly starting rate; twin or double-bed layout arranged upon request.',
    },
    {
      id: 'deluxe_double',
      name: 'Deluxe Double Room',
      startingPrice: 1100,
      description:
        'An enhanced accommodation experience featuring premium presentation, comfortable bedding and additional space.',
      imageUrl: '/src/assets/images/room_deluxe_double_1795039038158.jpg',
      amenities: ['Enhanced Spacious Layout', 'Premium Bedding', 'Complimentary Wi-Fi'],
      inventoryCount: 25,
      rateNote: 'Standard nightly starting rate for two guests with enhanced room proportions.',
    },
    {
      id: 'suite',
      name: 'Suite Room',
      startingPrice: 1450,
      description:
        'A spacious accommodation option designed for guests seeking a more elevated and relaxing stay.',
      imageUrl: '/src/assets/images/room_suite_1795039038567.jpg',
      amenities: ['Dedicated Lounge Area', 'Spacious Suite Layout', 'Complimentary Wi-Fi'],
      inventoryCount: 18,
      rateNote: 'Standard nightly starting rate including dedicated lounge seating.',
    },
    {
      id: 'king',
      name: 'King Room',
      startingPrice: 2200,
      description:
        "An elevated accommodation experience offering the hotel's premium room category.",
      imageUrl: '/src/assets/images/room_king_1795039039987.jpg',
      amenities: ['Flagship Category', 'Private Seating Lounge', 'Complimentary Wi-Fi'],
      inventoryCount: 12,
      rateNote: 'Flagship suite starting rate per night, including private seating lounge.',
    },
  ],
  facilities: [
    {
      id: 'swimming-pool',
      name: 'Swimming Pool',
      description:
        'Unwind beside our outdoor swimming pool and sunlit deck, designed for peaceful afternoon relaxation in Tamale.',
      imageUrl: '/src/assets/images/facility_swimming_pool_1795039039470.jpg',
      category: 'leisure',
      operational: true,
    },
    {
      id: 'fitness-centre',
      name: 'Fitness Centre',
      description:
        'Maintain your daily wellness routine in our bright, modern fitness space equipped for cardio and strength workouts.',
      imageUrl: '/src/assets/images/facility_fitness_centre_1795039042137.jpg',
      category: 'leisure',
      operational: true,
    },
    {
      id: 'savannah-restaurant',
      name: 'The Savannah Restaurant',
      description:
        'Enjoy Ghanaian favourites, breakfast, and international cuisine prepared with warmth and fresh hospitality.',
      imageUrl: '/src/assets/images/facility_savannah_restaurant_1795039040602.jpg',
      category: 'dining',
      operational: true,
    },
    {
      id: 'executive-bar',
      name: 'Executive Bar',
      description:
        'A refined evening lounge offering a calm setting for refreshments, informal meetings, and relaxing conversation.',
      imageUrl: '/src/assets/images/facility_executive_bar_1795039042365.jpg',
      category: 'dining',
      operational: true,
    },
    {
      id: 'conference-facilities',
      name: 'Conference & Meeting Facilities',
      description:
        'Dedicated event spaces accommodating corporate conferences, executive meetings, weddings, and social celebrations.',
      imageUrl: '/src/assets/images/facility_conference_hall_1795039041759.jpg',
      category: 'business',
      operational: true,
    },
    {
      id: 'complimentary-wifi',
      name: 'Complimentary Wi-Fi',
      description:
        'Stay connected throughout your visit with complimentary wireless internet access across guest rooms and public areas.',
      imageUrl: '/src/assets/images/reception_lobby_1795039035636.jpg',
      category: 'service',
      operational: true,
    },
    {
      id: 'free-parking',
      name: 'Free Parking',
      description:
        'Convenient on-site parking for resident guests, conference delegates, and restaurant visitors.',
      imageUrl: '/src/assets/images/hero_hotel_exterior_clean_1795039250022.jpg',
      category: 'service',
      operational: true,
    },
    {
      id: 'reception-24h',
      name: '24-Hour Reception',
      description:
        'Attentive front desk assistance available round-the-clock to welcome arrivals and support your stay.',
      imageUrl: '/src/assets/images/reception_lobby_1795039035636.jpg',
      category: 'service',
      operational: true,
    },
    {
      id: 'spa-wellness',
      name: 'Spa & Wellness',
      description:
        'Calm wellness treatments and restorative relaxation services available by management arrangement.',
      imageUrl: '/src/assets/images/facility_swimming_pool_1795039039470.jpg',
      category: 'leisure',
      operational: false,
      requiresConfirmation: true,
    },
    {
      id: 'room-service-laundry',
      name: 'Room Service & Laundry',
      description:
        'Attentive in-room dining and guest laundry care coordinated directly through our hospitality desk.',
      imageUrl: '/src/assets/images/room_suite_1795039038567.jpg',
      category: 'service',
      operational: false,
      requiresConfirmation: true,
    },
  ],
  conferenceHalls: [
    {
      id: 'hall-1',
      name: 'Grand Conference & Plenary Hall',
      imageUrl: '/src/assets/images/facility_conference_hall_1795039041759.jpg',
      maxCapacity: 'Flexible plenary & conference seating',
      seatingArrangements: ['Theatre', 'Classroom', 'Banquet', 'U-Shape'],
      equipment: ['Audio-Visual System', 'Microphone Support', 'On-Site Event Hospitality'],
      confirmedByManagement: true,
      notes:
        'Spacious main conference venue suited to institutional summits, workshops, conventions, and formal receptions across our nine property halls.',
    },
    {
      id: 'hall-2',
      name: 'Executive Boardroom & Meeting Suites',
      imageUrl: '/src/assets/images/regenerated_image_1795110430883.avif',
      maxCapacity: 'Dedicated corporate meeting configurations',
      seatingArrangements: ['Boardroom', 'Executive Roundtable', 'Classroom'],
      equipment: ['Presentation Display', 'Complimentary Wi-Fi', 'Refreshment Service'],
      confirmedByManagement: true,
      notes:
        'Private, climate-controlled meeting rooms tailored for executive briefings, partner negotiations, and leadership retreats.',
    },
    {
      id: 'hall-3',
      name: 'Savannah Banquet & Celebration Hall',
      imageUrl: '/src/assets/images/savannah_banquet_hall_1795086341405.jpg',
      maxCapacity: 'Custom banquet & dining arrangements',
      seatingArrangements: ['Banquet', 'Cocktail Reception', 'Celebration Dining'],
      equipment: ['Full Catering Service', 'Executive Bar Access', 'Hospitality Coordination'],
      confirmedByManagement: true,
      notes:
        'Elegant celebration space ideal for wedding receptions, gala dinners, thanksgiving gatherings, and private social occasions.',
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      title: 'Modern City Hotel Exterior',
      category: 'Hotel Exterior',
      imageUrl: '/src/assets/images/hero_hotel_exterior_clean_1795039250022.jpg',
      alt: 'Modern City Hotel exterior facade and entrance driveway in Tamale, Ghana',
    },
    {
      id: 'gal-2',
      title: 'Main Reception & Lobby',
      category: 'Reception & Lobby',
      imageUrl: '/src/assets/images/reception_lobby_1795039035636.jpg',
      alt: 'Contemporary reception desk and lounge seating inside Modern City Hotel',
    },
    {
      id: 'gal-3',
      title: 'Single Room',
      category: 'Rooms & Suites',
      imageUrl: '/src/assets/images/room_single_1795039037151.jpg',
      alt: 'Single Room accommodation at Modern City Hotel',
    },
    {
      id: 'gal-4',
      title: 'Deluxe Single Room',
      category: 'Rooms & Suites',
      imageUrl: '/src/assets/images/room_deluxe_single_1795039036310.jpg',
      alt: 'Deluxe Single Room with upholstered headboard and lounge chair',
    },
    {
      id: 'gal-5',
      title: 'Double Room',
      category: 'Rooms & Suites',
      imageUrl: '/src/assets/images/regenerated_image_1795110436443.png',
      alt: 'Double Room with warm daylight and crisp linens',
    },
    {
      id: 'gal-6',
      title: 'Deluxe Double Room',
      category: 'Rooms & Suites',
      imageUrl: '/src/assets/images/room_deluxe_double_1795039038158.jpg',
      alt: 'Spacious Deluxe Double Room interior',
    },
    {
      id: 'gal-7',
      title: 'Suite Room',
      category: 'Rooms & Suites',
      imageUrl: '/src/assets/images/room_suite_1795039038567.jpg',
      alt: 'Suite Room living lounge and bedroom',
    },
    {
      id: 'gal-8',
      title: 'King Room',
      category: 'Rooms & Suites',
      imageUrl: '/src/assets/images/room_king_1795039039987.jpg',
      alt: 'Flagship King Room suite interior',
    },
    {
      id: 'gal-9',
      title: 'Outdoor Swimming Pool',
      category: 'Swimming Pool',
      imageUrl: '/src/assets/images/facility_swimming_pool_1795039039470.jpg',
      alt: 'Outdoor swimming pool and sun loungers at Modern City Hotel',
    },
    {
      id: 'gal-10',
      title: 'The Savannah Restaurant',
      category: 'Restaurant & Dining',
      imageUrl: '/src/assets/images/facility_savannah_restaurant_1795039040602.jpg',
      alt: 'Dining room and plated dishes at The Savannah Restaurant',
    },
    {
      id: 'gal-11',
      title: 'Executive Bar & Lounge',
      category: 'Executive Bar',
      imageUrl: '/src/assets/images/facility_executive_bar_1795039042365.jpg',
      alt: 'Executive Bar counter and lounge seating',
    },
    {
      id: 'gal-12',
      title: 'Conference & Event Hall',
      category: 'Conference Halls',
      imageUrl: '/src/assets/images/regenerated_image_1795110430883.avif',
      alt: 'Conference hall arranged for corporate meetings and events',
    },
    {
      id: 'gal-13',
      title: 'Banquets & Special Celebrations',
      category: 'Events & Celebrations',
      imageUrl: '/src/assets/images/facility_conference_hall_1795039041759.jpg',
      alt: 'Banquet and wedding reception setup at Modern City Hotel, Tamale',
    },
    {
      id: 'gal-14',
      title: 'Night Pool & Courtyard Event Setup',
      category: 'Pool & Outdoor',
      imageUrl: '/assets/aistudio/WhatsApp_Image_10_54313afe.jpeg',
      alt: 'Illuminated swimming pool and courtyard event seating at Modern City Hotel by night',
    },
    {
      id: 'gal-15',
      title: 'Courtyard Pool & Balcony View',
      category: 'Pool & Outdoor',
      imageUrl: '/assets/aistudio/WhatsApp_Image_4_7d7377e4.jpeg',
      alt: 'Courtyard swimming pool and overlooking guest room balconies at Modern City Hotel',
    },
    {
      id: 'gal-16',
      title: 'Poolside Lounge & Covered Patio',
      category: 'Pool & Outdoor',
      imageUrl: '/assets/aistudio/Modern-City-Hotel-Tamale-Ghana-TortoisePathcom-2_0ae2b73f.jpeg',
      alt: 'Covered poolside lounge and patio seating overlooking the swimming pool at Modern City Hotel',
    },
    {
      id: 'gal-17',
      title: 'Curved Facade & Driveway Entrance',
      category: 'Exterior & Grounds',
      imageUrl: '/assets/aistudio/WhatsApp_Image_6_36b5b09e.jpeg',
      alt: 'Curved Modern City Hotel facade and terracotta-toned porte-cochere driveway entrance',
    },
    {
      id: 'gal-18',
      title: 'Garden Walkway & Lamp Post',
      category: 'Exterior & Grounds',
      imageUrl: '/assets/aistudio/WhatsApp_Image_7_e3550da4.jpeg',
      alt: 'Manicured garden lawn, flowering greenery, and classic lamp post along the Modern City Hotel facade',
    },
    {
      id: 'gal-19',
      title: 'Main Building & Parking Area',
      category: 'Exterior & Grounds',
      imageUrl: '/assets/aistudio/images__200__a62d96ad.jpg',
      alt: 'Panoramic view of the Modern City Hotel main building wings, landscaped hedges, and guest parking area',
    },
    {
      id: 'gal-20',
      title: 'Green Lawn & Hedge Grounds',
      category: 'Exterior & Grounds',
      imageUrl: '/assets/aistudio/WhatsApp_Image_5_2b55ed4d.jpeg',
      alt: 'Expansive green lawn and trimmed hedges alongside the hotel building grounds',
    },
    {
      id: 'gal-21',
      title: 'Evening Corridors & Balconies',
      category: 'Interior & Corridors',
      imageUrl: '/assets/aistudio/about_b96f2729.jpg',
      alt: 'Illuminated upper-floor corridors and open balconies at Modern City Hotel in the evening',
    },
  ],
  reservations: [],
  enquiries: [],
  maintenanceBlocks: [],
  calendarConnections: [
    {
      key: 'single',
      label: 'Single Room Calendar',
      calendarId: '',
      calendarName: 'Not Connected',
      connected: false,
    },
    {
      key: 'deluxe_single',
      label: 'Deluxe Single Room Calendar',
      calendarId: '',
      calendarName: 'Not Connected',
      connected: false,
    },
    {
      key: 'double',
      label: 'Double Room Calendar',
      calendarId: '',
      calendarName: 'Not Connected',
      connected: false,
    },
    {
      key: 'deluxe_double',
      label: 'Deluxe Double Room Calendar',
      calendarId: '',
      calendarName: 'Not Connected',
      connected: false,
    },
    {
      key: 'suite',
      label: 'Suite Room Calendar',
      calendarId: '',
      calendarName: 'Not Connected',
      connected: false,
    },
    {
      key: 'king',
      label: 'King Room Calendar',
      calendarId: '',
      calendarName: 'Not Connected',
      connected: false,
    },
    {
      key: 'conference',
      label: 'Conference Halls Calendar',
      calendarId: '',
      calendarName: 'Not Connected',
      connected: false,
    },
  ],
  content: {
    heroIntro: 'MODERN CITY HOTEL · TAMALE, GHANA',
    heroHeadline: 'WHERE LIFE IS BEAUTIFUL.',
    heroSubheadline: 'Experience Comfort. Discover Hospitality. Enjoy Every Moment.',
    heroDescription:
      'Welcome to Modern City Hotel, where contemporary comfort meets warm Ghanaian hospitality. Discover exceptional accommodation, memorable dining, relaxation and professional hospitality services in the heart of Tamale.',
    welcomeHeading: 'A PLACE TO RELAX, CONNECT AND EXPERIENCE MORE.',
    welcomeBody:
      'Situated along Bolga Road at Nobisco Junction in Tamale, Modern City Hotel brings together calm contemporary accommodation, welcoming Ghanaian hospitality, dining at The Savannah Restaurant, outdoor leisure, and dedicated spaces for business and celebrations.',
    aboutHeroText:
      'Discover a hospitality destination where comfort, contemporary accommodation and Ghanaian hospitality come together.',
    aboutStory:
      'Located on Bolga Road at Nobisco Junction in Tamale, Northern Region, Modern City Hotel serves business travellers, families, conference delegates, and leisure visitors seeking dependable comfort and warm service in Northern Ghana. From restful guest rooms and suites to dining, poolside relaxation, and event hosting, every stay is shaped around attentive hospitality.',
    aboutPhilosophyHeading: 'WHERE LIFE IS BEAUTIFUL.',
    aboutPhilosophyBody:
      'Our hospitality philosophy rests on five everyday commitments: comfortable accommodation across six room categories, genuine welcoming service, memorable guest experiences, fresh Ghanaian and international dining, and attentive support for both leisure and corporate stays.',
    restaurantHeading: 'A TASTE OF GREAT HOSPITALITY.',
    restaurantSubheading: 'THE SAVANNAH RESTAURANT',
    restaurantDescription:
      'Enjoy a welcoming dining experience featuring Ghanaian favourites and international cuisine, prepared to bring together flavour, freshness and memorable hospitality.',
    restaurantHoursNote:
      'Dining schedules, menus, and private group catering enquiries are available directly with our hospitality team.',
    conferenceHeroHeadline: 'MEET. CONNECT. CELEBRATE.',
    conferenceHeroText:
      'Host your meetings, conferences and special occasions at Modern City Hotel, where professional hospitality meets welcoming event spaces.',
    conferenceOverview:
      'Modern City Hotel offers nine dedicated conference halls across the property accommodating corporate conferences, executive board meetings, weddings, and social celebrations with attentive hospitality support.',
  },
  settings: {
    hotelName: 'Modern City Hotel',
    tagline: 'Where Life Is Beautiful',
    address: 'Bolga Road, Nobisco Junction, Tamale, Northern Region, Ghana',
    postalAddress: 'P.O. Box TL 118, Tamale, Ghana',
    plusCode: 'C5Q3+P9Q, Tamale, Ghana',
    phonePrimary: '+233 24 661 7028',
    phoneSecondary: '+233 55 250 5425',
    whatsappNumber: '+233246617028',
    infoEmail: 'info@moderncityhotel.com',
    reservationsEmail: 'reservations@moderncityhotel.com',
    checkInTime: '2:00 PM',
    checkOutTime: '12:00 PM',
    facebookUrl: 'https://www.facebook.com/ModernCityHotelTamale',
    instagramUrl: 'https://www.instagram.com/moderncityhoteltamale',
    simulateCalendarFailure: false,
    adminPasscode: '2026',
  },
};

let mutex: Promise<void> = Promise.resolve();

export async function withLock<T>(fn: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = mutex;
  mutex = previous.then(() => next);
  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

export function readDb(): HotelDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as HotelDatabase;
    return parsed;
  } catch {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return structuredClone(DEFAULT_DB);
  }
}

export function writeDb(db: HotelDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  // Dates in YYYY-MM-DD format; end date is check-out (exclusive)
  return aStart < bEnd && bStart < aEnd;
}

export function computeNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function calculateAvailableRooms(
  db: HotelDatabase,
  roomCategoryId: RoomCategoryId,
  checkIn: string,
  checkOut: string
): { availableRooms: number; totalRooms: number } {
  const room = db.rooms.find((r) => r.id === roomCategoryId);
  if (!room) return { availableRooms: 0, totalRooms: 0 };

  const activeReservations = db.reservations.filter(
    (res: Reservation) =>
      res.roomCategoryId === roomCategoryId &&
      res.status !== 'CANCELLED' &&
      datesOverlap(checkIn, checkOut, res.checkIn, res.checkOut)
  );

  const reservedCount = activeReservations.reduce(
    (sum, res) => sum + res.roomsCount,
    0
  );

  const activeBlocks = db.maintenanceBlocks.filter(
    (blk) =>
      blk.roomCategoryId === roomCategoryId &&
      datesOverlap(checkIn, checkOut, blk.startDate, blk.endDate)
  );
  const blockedCount = activeBlocks.reduce((sum, blk) => sum + blk.roomsBlocked, 0);

  const availableRooms = Math.max(0, room.inventoryCount - reservedCount - blockedCount);
  return { availableRooms, totalRooms: room.inventoryCount };
}

export function getCalendarConnection(
  db: HotelDatabase,
  key: RoomCategoryId | 'conference'
): CalendarConnection | undefined {
  return db.calendarConnections.find((c) => c.key === key);
}
