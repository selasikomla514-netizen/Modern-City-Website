import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Phone,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Calendar as CalendarIcon,
} from 'lucide-react';
import type {
  RoomCategory,
  RoomCategoryId,
  HotelSettings,
  BookingVerificationResult,
  Reservation,
} from '../types/hotel';
import {
  buildTelHref,
  buildWhatsAppUrl,
  createReservationFollowUpMessage,
  createRoomEnquiryMessage,
} from '../lib/whatsapp';
import {
  createLocalReservation,
  getLocalUnavailableDates,
  verifyLocalStay,
} from '../data/hotelData';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface BookingModalProps {
  isOpen: boolean;
  initialRoomId?: RoomCategoryId | null;
  rooms: RoomCategory[];
  settings: HotelSettings;
  onClose: () => void;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysToIso(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function formatReadableDate(iso: string): string {
  if (!iso) return '—';
  const dt = new Date(`${iso}T00:00:00Z`);
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function BookingModal({
  isOpen,
  initialRoomId,
  rooms,
  settings,
  onClose,
}: BookingModalProps) {
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const defaultCheckIn = useMemo(() => addDaysToIso(todayIso, 1), [todayIso]);
  const defaultCheckOut = useMemo(() => addDaysToIso(todayIso, 2), [todayIso]);

  const [selectedRoomId, setSelectedRoomId] = useState<RoomCategoryId>(
    initialRoomId || 'single'
  );
  const [checkIn, setCheckIn] = useState<string>(defaultCheckIn);
  const [checkOut, setCheckOut] = useState<string>(defaultCheckOut);
  const [selectingMode, setSelectingMode] = useState<'checkIn' | 'checkOut'>('checkIn');
  const [roomsCount, setRoomsCount] = useState<number>(1);
  const [guestsCount, setGuestsCount] = useState<number>(1);

  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);

  const [verification, setVerification] = useState<BookingVerificationResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [calendarFailed, setCalendarFailed] = useState(false);

  const [guestName, setGuestName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialRoomId) {
        setSelectedRoomId(initialRoomId);
      }
      setConfirmedReservation(null);
      setSubmitError(null);
    }
  }, [isOpen, initialRoomId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const monthKey = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = String(viewMonth.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }, [viewMonth]);

  // Resolve date-level availability from local hotel inventory and client reservations
  useEffect(() => {
    if (!isOpen) return;
    setCalendarLoading(false);
    setCalendarFailed(false);
    setUnavailableDates(
      getLocalUnavailableDates(rooms, selectedRoomId, monthKey, roomsCount)
    );
  }, [isOpen, rooms, selectedRoomId, monthKey, roomsCount, confirmedReservation]);

  // Automatic verification whenever selection changes
  useEffect(() => {
    if (!isOpen || !checkIn || !checkOut) return;
    setVerifying(false);
    setSubmitError(null);
    setCalendarFailed(false);
    setVerification(
      verifyLocalStay(rooms, selectedRoomId, checkIn, checkOut, roomsCount)
    );
  }, [isOpen, rooms, selectedRoomId, checkIn, checkOut, roomsCount]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) || rooms[0],
    [rooms, selectedRoomId]
  );

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ dateIso: string; day: number } | null> = [];
    for (let i = 0; i < firstDayWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(month + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      cells.push({ dateIso: `${year}-${m}-${dayStr}`, day: d });
    }
    return cells;
  }, [viewMonth]);

  const handleDateClick = (dateIso: string) => {
    if (dateIso < todayIso) return;
    if (selectingMode === 'checkIn' || dateIso <= checkIn) {
      setCheckIn(dateIso);
      const nextDay = addDaysToIso(dateIso, 1);
      if (checkOut <= dateIso) {
        setCheckOut(nextDay);
      }
      setSelectingMode('checkOut');
    } else {
      setCheckOut(dateIso);
      setSelectingMode('checkIn');
    }
  };

  const handleSubmitReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !phoneNumber.trim()) {
      setSubmitError('Please provide your full name and phone number.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = createLocalReservation(rooms, {
        roomCategoryId: selectedRoomId,
        checkIn,
        checkOut,
        roomsCount,
        guestsCount,
        guestName: guestName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim() || undefined,
        specialRequest: specialRequest.trim() || undefined,
      });

      if (result.error || !result.reservation) {
        setSubmitError(
          result.error ||
            'Unable to submit your reservation request right now. Please contact our reservations team.'
        );
        return;
      }

      setConfirmedReservation(result.reservation);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappRoomEnquiryHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    createRoomEnquiryMessage({
      roomName: selectedRoom?.name || 'Room',
      checkIn,
      checkOut,
      guestsCount,
    })
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="booking-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1A]/75 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <motion.div
            key="booking-panel"
            initial={{ opacity: 0, scale: 0.98, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
            className="relative w-full max-w-4xl bg-white border border-[#A67C2E] shadow-2xl my-auto max-h-[94vh] overflow-y-auto"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#1A1A1A] text-white border-b border-[#C9A45C]/50">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#C9A45C]">
                  Modern City Hotel · Tamale
                </p>
                <h2 id="booking-modal-title" className="font-serif text-xl sm:text-2xl text-white">
                  {confirmedReservation ? 'Reservation Request Received' : 'Book Your Stay'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-white hover:text-[#C9A45C] transition-colors duration-250"
                aria-label="Close booking window"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmedReservation ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                className="p-6 sm:p-10 space-y-8 bg-white"
              >
                <div className="text-center max-w-2xl mx-auto space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#F5E6C8] text-[#1A1A1A] flex items-center justify-center mx-auto border border-[#A67C2E]">
                    <CheckCircle2 className="w-6 h-6 text-[#A67C2E]" />
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#1A1A1A]">
                    THANK YOU FOR CHOOSING MODERN CITY HOTEL!
                  </h3>
                  <p className="text-sm sm:text-base text-[#555555]">
                    Your reservation request has been received successfully. Our reservations team
                    will contact you to confirm your booking.
                  </p>
                </div>

                <div className="bg-[#F5E6C8] border border-[#A67C2E]/50 p-6 max-w-2xl mx-auto">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[#A67C2E]/35">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-[#555555]">
                        Booking Reference
                      </span>
                      <p className="font-mono text-lg font-semibold text-[#1A1A1A] tabular-nums">
                        {confirmedReservation.reference}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs uppercase tracking-wider text-[#555555]">Status</span>
                      <p className="text-xs font-semibold tracking-wide text-[#1A1A1A]">
                        {confirmedReservation.status}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    <div>
                      <dt className="text-xs text-[#555555]">Guest Name</dt>
                      <dd className="font-medium text-[#1A1A1A]">{confirmedReservation.guestName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#555555]">Room Category</dt>
                      <dd className="font-medium text-[#1A1A1A]">
                        {confirmedReservation.roomCategoryName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#555555]">Check-in Date</dt>
                      <dd className="font-medium text-[#1A1A1A] tabular-nums">
                        {formatReadableDate(confirmedReservation.checkIn)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#555555]">Check-out Date</dt>
                      <dd className="font-medium text-[#1A1A1A] tabular-nums">
                        {formatReadableDate(confirmedReservation.checkOut)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#555555]">Stay Details</dt>
                      <dd className="font-medium text-[#1A1A1A] tabular-nums">
                        {confirmedReservation.nights}{' '}
                        {confirmedReservation.nights === 1 ? 'Night' : 'Nights'} ·{' '}
                        {confirmedReservation.roomsCount}{' '}
                        {confirmedReservation.roomsCount === 1 ? 'Room' : 'Rooms'} ·{' '}
                        {confirmedReservation.guestsCount}{' '}
                        {confirmedReservation.guestsCount === 1 ? 'Guest' : 'Guests'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#555555]">Estimated Total</dt>
                      <dd className="font-bold text-[#A67C2E] tabular-nums">
                        GH₵{confirmedReservation.estimatedTotal.toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                  <p className="text-xs text-[#555555] mt-4 pt-3 border-t border-[#A67C2E]/35">
                    Note: Submitted reservation requests are pending confirmation by our reservations
                    team. Displayed starting prices may be subject to confirmation.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={buildTelHref(settings.phonePrimary)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A2E4A] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#1A1A1A] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#C9A45C]" />
                    CALL HOTEL
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsappNumber,
                      createReservationFollowUpMessage({
                        reference: confirmedReservation.reference,
                        roomName: confirmedReservation.roomCategoryName,
                        checkIn: confirmedReservation.checkIn,
                        checkOut: confirmedReservation.checkOut,
                        roomsCount: confirmedReservation.roomsCount,
                        guestsCount: confirmedReservation.guestsCount,
                        guestName: confirmedReservation.guestName,
                      })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white text-xs font-semibold tracking-wider uppercase hover:opacity-90 transition-opacity"
                  >
                    <MessageCircle className="w-4 h-4 text-white" />
                    WHATSAPP RESERVATIONS
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-3 border border-[#A67C2E] text-xs font-medium uppercase tracking-wider text-[#1A1A1A] hover:bg-[#F5E6C8] transition-colors"
                  >
                    Return to Website
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="p-6 sm:p-8 space-y-8 bg-white">
                {/* Step 1: Room Selection */}
                <div>
                  <label
                    htmlFor="booking-room-select"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A1A] mb-2"
                  >
                    1. Select Room Category
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-8">
                      <select
                        id="booking-room-select"
                        value={selectedRoomId}
                        onChange={(e) => setSelectedRoomId(e.target.value as RoomCategoryId)}
                        className="w-full px-4 py-3 border border-[#A67C2E]/45 bg-white text-[#1A1A1A] text-sm font-medium focus:outline-none focus:border-[#C9A45C]"
                      >
                        {rooms.map((room) => (
                          <option key={room.id} value={room.id}>
                            {room.name} — From GH₵{room.startingPrice.toLocaleString()} / night
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-4 bg-[#F5E6C8] px-4 py-2.5 border border-[#A67C2E]/45">
                      <span className="text-[11px] uppercase tracking-wider text-[#555555] block">
                        Starting Rate
                      </span>
                      <span className="font-serif text-lg font-bold text-[#1A1A1A] tabular-nums">
                        <span className="text-[#A67C2E]">
                          GH₵{selectedRoom?.startingPrice.toLocaleString()}
                        </span>{' '}
                        / night
                      </span>
                    </div>
                  </div>
                </div>

                {/* Step 2: Calendar-Powered Date Selection & Rooms/Guests */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 border border-[#A67C2E]/45 p-4 sm:p-5 bg-white">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="w-4 h-4 text-[#C9A45C]" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]">
                          2. Select Stay Dates
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setViewMonth(
                              (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                            )
                          }
                          className="p-1.5 border border-[#A67C2E]/45 text-[#1A1A1A] hover:bg-[#F5E6C8] transition-colors"
                          aria-label="Previous month"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-medium text-[#1A1A1A] min-w-[120px] text-center">
                          {viewMonth.toLocaleDateString('en-US', {
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setViewMonth(
                              (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                            )
                          }
                          className="p-1.5 border border-[#A67C2E]/45 text-[#1A1A1A] hover:bg-[#F5E6C8] transition-colors"
                          aria-label="Next month"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#555555] pb-2 border-b border-[#E8C9A0]">
                      <span>Sun</span>
                      <span>Mon</span>
                      <span>Tue</span>
                      <span>Wed</span>
                      <span>Thu</span>
                      <span>Fri</span>
                      <span>Sat</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1 mt-2">
                      {calendarDays.map((cell, idx) => {
                        if (!cell) return <div key={`empty-${idx}`} className="h-9" />;
                        const isPast = cell.dateIso < todayIso;
                        const isUnavailable = unavailableDates.includes(cell.dateIso);
                        const isStart = cell.dateIso === checkIn;
                        const isEnd = cell.dateIso === checkOut;
                        const isInRange = cell.dateIso > checkIn && cell.dateIso < checkOut;
                        const disabled = isPast;

                        return (
                          <button
                            key={cell.dateIso}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleDateClick(cell.dateIso)}
                            className={`h-9 text-xs tabular-nums transition-colors relative ${
                              disabled
                                ? 'text-[#555555]/35 cursor-not-allowed'
                                : isStart || isEnd
                                  ? 'bg-[#C9A45C] text-[#1A1A1A] font-semibold border border-[#A67C2E]'
                                  : isInRange
                                    ? 'bg-[#F5E6C8] text-[#1A1A1A] font-medium'
                                    : isUnavailable
                                      ? 'bg-[#E8C9A0]/45 text-[#555555]/60 line-through hover:bg-[#E8C9A0]/70'
                                      : 'text-[#1A1A1A] hover:bg-[#F5E6C8]'
                            }`}
                          >
                            {cell.day}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-[#E8C9A0] text-[11px] text-[#555555]">
                      <span>
                        Selecting:{' '}
                        <strong className="text-[#1A1A1A]">
                          {selectingMode === 'checkIn' ? 'Check-in Date' : 'Check-out Date'}
                        </strong>
                      </span>
                      {calendarLoading && <span>Updating calendar...</span>}
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="checkin-input"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Check-in Date
                        </label>
                        <input
                          id="checkin-input"
                          type="date"
                          min={todayIso}
                          value={checkIn}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCheckIn(val);
                            if (val >= checkOut) setCheckOut(addDaysToIso(val, 1));
                          }}
                          className="w-full px-3 py-2.5 border border-[#A67C2E]/45 bg-white text-xs sm:text-sm text-[#1A1A1A] tabular-nums focus:outline-none focus:border-[#C9A45C]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-input"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Check-out Date
                        </label>
                        <input
                          id="checkout-input"
                          type="date"
                          min={addDaysToIso(checkIn, 1)}
                          value={checkOut}
                          onChange={(e) => setCheckOut(e.target.value)}
                          className="w-full px-3 py-2.5 border border-[#A67C2E]/45 bg-white text-xs sm:text-sm text-[#1A1A1A] tabular-nums focus:outline-none focus:border-[#C9A45C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="rooms-count"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Number of Rooms
                        </label>
                        <select
                          id="rooms-count"
                          value={roomsCount}
                          onChange={(e) => setRoomsCount(Number(e.target.value))}
                          className="w-full px-3 py-2.5 border border-[#A67C2E]/45 bg-white text-sm text-[#1A1A1A] tabular-nums focus:outline-none focus:border-[#C9A45C]"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'Room' : 'Rooms'}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="guests-count"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Number of Guests
                        </label>
                        <select
                          id="guests-count"
                          value={guestsCount}
                          onChange={(e) => setGuestsCount(Number(e.target.value))}
                          className="w-full px-3 py-2.5 border border-[#A67C2E]/45 bg-white text-sm text-[#1A1A1A] tabular-nums focus:outline-none focus:border-[#C9A45C]"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'Guest' : 'Guests'}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Live Summary Card */}
                    <div className="bg-[#F5E6C8] border border-[#A67C2E]/45 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#555555]">
                        <span>Room Category</span>
                        <span className="font-medium text-[#1A1A1A]">{selectedRoom?.name}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#555555]">
                        <span>Duration</span>
                        <span className="font-medium text-[#1A1A1A] tabular-nums">
                          {verification?.nights || 0}{' '}
                          {(verification?.nights || 0) === 1 ? 'Night' : 'Nights'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#555555]">
                        <span>Starting Rate</span>
                        <span className="font-medium text-[#1A1A1A] tabular-nums">
                          GH₵{(selectedRoom?.startingPrice || 0).toLocaleString()} / night
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#A67C2E]/35 flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]">
                          Estimated Total
                        </span>
                        <span className="font-serif text-xl font-bold text-[#A67C2E] tabular-nums">
                          GH₵{(verification?.estimatedTotal || 0).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#555555] leading-relaxed">
                        Displayed starting prices may be subject to confirmation by our reservations
                        team.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Automatic Verification Outcome */}
                {calendarFailed ? (
                  <div className="border border-[#A67C2E] bg-[#F5E6C8] p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-[#A67C2E] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-[#1A1A1A]">
                          We are currently unable to process online reservations. Please contact our
                          reservations team directly.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <a
                        href={buildTelHref(settings.phonePrimary)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1A2E4A] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#1A1A1A] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#C9A45C]" />
                        CALL HOTEL
                      </a>
                      <a
                        href={whatsappRoomEnquiryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#25D366] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-white" />
                        WHATSAPP RESERVATIONS
                      </a>
                    </div>
                  </div>
                ) : !verifying && verification && !verification.available ? (
                  <div className="border border-[#A67C2E] bg-[#F5E6C8] p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-[#A67C2E] shrink-0 mt-0.5" />
                      <p className="text-sm text-[#1A1A1A]">
                        {verification.message ||
                          'Sorry, this room category is not available for your selected dates. Please choose alternative dates or contact our reservations team.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectingMode('checkIn')}
                        className="px-5 py-2.5 bg-[#C9A45C] text-[#1A1A1A] text-xs font-semibold uppercase tracking-wider hover:bg-[#A67C2E] transition-colors"
                      >
                        CHANGE DATES
                      </button>
                      <a
                        href={whatsappRoomEnquiryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#25D366] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-white" />
                        WHATSAPP ENQUIRY
                      </a>
                      <a
                        href={buildTelHref(settings.phonePrimary)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1A2E4A] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#1A1A1A] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#C9A45C]" />
                        CALL HOTEL
                      </a>
                    </div>
                  </div>
                ) : (
                  /* Step 3: Guest Details Form */
                  <form
                    onSubmit={handleSubmitReservation}
                    className="space-y-5 pt-4 border-t border-[#E8C9A0]"
                  >
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]">
                      3. Guest Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="guest-full-name"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Full Name *
                        </label>
                        <input
                          id="guest-full-name"
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="e.g. Abdul-Rahim Yakubu"
                          className="w-full px-4 py-2.5 border border-[#A67C2E]/45 bg-white text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C9A45C]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="guest-phone"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Phone Number *
                        </label>
                        <input
                          id="guest-phone"
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="e.g. +233 24 000 0000"
                          className="w-full px-4 py-2.5 border border-[#A67C2E]/45 bg-white text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C9A45C]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="guest-email"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Email Address (Optional)
                        </label>
                        <input
                          id="guest-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="guest@example.com"
                          className="w-full px-4 py-2.5 border border-[#A67C2E]/45 bg-white text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C9A45C]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="guest-special-request"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Special Request (Optional)
                        </label>
                        <input
                          id="guest-special-request"
                          type="text"
                          value={specialRequest}
                          onChange={(e) => setSpecialRequest(e.target.value)}
                          placeholder="Arrival time or bed preference"
                          className="w-full px-4 py-2.5 border border-[#A67C2E]/45 bg-white text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C9A45C]"
                        />
                      </div>
                    </div>

                    {submitError && (
                      <p className="text-xs text-[#1A1A1A] bg-[#F5E6C8] border border-[#A67C2E] px-4 py-2.5">
                        {submitError}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
                      <p className="text-xs text-[#555555]">
                        No card payment required online. Reservations are confirmed directly by our
                        team.
                      </p>
                      <button
                        type="submit"
                        disabled={submitting || verifying}
                        className="px-7 py-3.5 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        {submitting ? 'SUBMITTING...' : 'SUBMIT RESERVATION'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
