export function normalizeWhatsAppDigits(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = normalizeWhatsAppDigits(phoneNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildTelHref(phoneNumber: string): string {
  const cleaned = phoneNumber.replace(/[^+0-9]/g, '');
  return `tel:${cleaned}`;
}

export function createRoomEnquiryMessage(params: {
  roomName: string;
  checkIn?: string;
  checkOut?: string;
  guestsCount?: number;
}): string {
  return [
    'Hello Modern City Hotel, I would like to enquire about your accommodation.',
    '',
    `Room Type: ${params.roomName}`,
    `Check-in: ${params.checkIn || 'To be confirmed'}`,
    `Check-out: ${params.checkOut || 'To be confirmed'}`,
    `Number of Guests: ${params.guestsCount || 1}`,
    '',
    'Please provide further information about availability and rates.',
    '',
    'Thank you.',
  ].join('\n');
}

export function createReservationFollowUpMessage(params: {
  reference: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  roomsCount: number;
  guestsCount: number;
  guestName: string;
}): string {
  return [
    'Hello Modern City Hotel Reservations Team,',
    '',
    `I have submitted a reservation request (${params.reference}) and would like to follow up on confirmation.`,
    `Guest Name: ${params.guestName}`,
    `Room Category: ${params.roomName}`,
    `Check-in: ${params.checkIn}`,
    `Check-out: ${params.checkOut}`,
    `Rooms: ${params.roomsCount} | Guests: ${params.guestsCount}`,
    '',
    'Thank you.',
  ].join('\n');
}

export function createDiningEnquiryMessage(): string {
  return [
    'Hello Modern City Hotel,',
    '',
    'I would like to enquire about dining at The Savannah Restaurant (tables, menu options, or group dining).',
    '',
    'Thank you.',
  ].join('\n');
}

export function createConferenceEnquiryMessage(params?: {
  guestName?: string;
  phoneNumber?: string;
  eventType?: string;
  preferredDate?: string;
  attendees?: string;
  message?: string;
}): string {
  if (!params || !params.guestName) {
    return [
      'Hello Modern City Hotel,',
      '',
      'I would like to enquire about your Conference & Event facilities in Tamale.',
      '',
      'Please share information on hall availability and arrangements. Thank you.',
    ].join('\n');
  }
  return [
    'Hello Modern City Hotel Events Team,',
    '',
    'I would like to make an enquiry for an upcoming event:',
    `Name: ${params.guestName}`,
    `Phone: ${params.phoneNumber || ''}`,
    `Event Type: ${params.eventType || 'Corporate / Social Event'}`,
    `Preferred Date: ${params.preferredDate || 'Flexible'}`,
    `Estimated Attendees: ${params.attendees || 'To be confirmed'}`,
    `Details: ${params.message || ''}`,
    '',
    'Thank you.',
  ].join('\n');
}
