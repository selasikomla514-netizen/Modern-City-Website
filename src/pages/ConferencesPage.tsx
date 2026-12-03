import { useState } from 'react';
import { Phone, MessageCircle, CheckCircle2 } from 'lucide-react';
import type { ConferenceHall, HotelContent, HotelSettings } from '../types/hotel';
import { ResilientImage } from '../components/ResilientImage';
import {
  HeroImageMotion,
  HeroReveal,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives';
import {
  buildTelHref,
  buildWhatsAppUrl,
  createConferenceEnquiryMessage,
} from '../lib/whatsapp';
import { saveLocalEnquiry } from '../data/hotelData';

interface ConferencesPageProps {
  halls: ConferenceHall[];
  content: HotelContent;
  settings: HotelSettings;
}

const EVENT_TYPES = [
  'Corporate Conferences',
  'Business Meetings',
  'Weddings',
  'Social Gatherings',
  'Special Occasions',
];

export function ConferencesPage({ halls, content, settings }: ConferencesPageProps) {
  const [guestName, setGuestName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [eventType, setEventType] = useState(EVENT_TYPES[0]);
  const [preferredDate, setPreferredDate] = useState('');
  const [attendees, setAttendees] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedHref, setSubmittedHref] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !phoneNumber.trim() || !message.trim()) {
      setError('Please enter your full name, phone number, and event details.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      saveLocalEnquiry({
        type: 'Conference & Events',
        guestName: guestName.trim(),
        phoneNumber: phoneNumber.trim(),
        subject: `${eventType} Enquiry`,
        eventType,
        preferredDate,
        attendees,
        message: message.trim(),
      });

      const waHref = buildWhatsAppUrl(
        settings.whatsappNumber,
        createConferenceEnquiryMessage({
          guestName: guestName.trim(),
          phoneNumber: phoneNumber.trim(),
          eventType,
          preferredDate,
          attendees,
          message: message.trim(),
        })
      );
      setSubmittedHref(waHref);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative py-20 sm:py-28 bg-[#1A1A1A] overflow-hidden">
        <HeroImageMotion className="absolute inset-0">
          <ResilientImage
            src="/src/assets/images/facility_conference_hall_1795039041759.jpg"
            alt="Conference hall at Modern City Hotel, Tamale"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#1A1A1A]/75" />
        </HeroImageMotion>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-4">
            <HeroReveal delay={0.04} duration={0.55}>
              <p className="text-xs uppercase tracking-[0.22em] text-[#C9A45C] font-semibold">
                Conferences & Events
              </p>
            </HeroReveal>
            <HeroReveal delay={0.12} duration={0.7}>
              <h1 className="font-serif text-4xl sm:text-5xl text-white">
                {content.conferenceHeroHeadline}
              </h1>
            </HeroReveal>
            <HeroReveal delay={0.2} duration={0.7}>
              <p className="text-base text-white/90 leading-relaxed">
                {content.conferenceHeroText}
              </p>
            </HeroReveal>
          </div>
        </div>
      </section>

      {/* Section 1: Conference Facilities */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <Reveal className="max-w-3xl space-y-3">
            <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
              Dedicated Event Venues
            </p>
            <div className="w-10 h-[2px] bg-[#C9A45C]" />
            <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A]">
              Conference Facilities
            </h2>
            <p className="text-base text-[#555555] leading-relaxed">
              {content.conferenceOverview}
            </p>
          </Reveal>

          <StaggerGroup
            stagger={0.09}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch"
          >
            {halls.map((hall) => (
              <StaggerItem key={hall.id} className="min-w-0 h-full">
                <article className="border border-[#E8C9A0] bg-white flex flex-col h-full min-w-0 overflow-hidden group transition-all duration-[450ms] hover:-translate-y-1 hover:border-[#A67C2E] hover:shadow-[0_14px_32px_-16px_rgba(26,26,26,0.16)]">
                  <div className="relative w-full aspect-[4/3] shrink-0 overflow-hidden bg-[#F5E6C8]">
                    <ResilientImage
                      src={hall.imageUrl}
                      alt={hall.name}
                      className="absolute inset-0 block w-full h-full object-cover object-center transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="p-6 flex flex-col flex-1 justify-between gap-4 min-w-0 bg-white relative z-10">
                    <div className="space-y-3">
                      <h3 className="font-serif text-2xl text-[#1A1A1A]">{hall.name}</h3>
                      <p className="text-xs text-[#555555]">
                        Capacity: <span className="text-[#1A1A1A] font-medium">{hall.maxCapacity}</span>
                      </p>
                      {hall.seatingArrangements.length > 0 && (
                        <p className="text-xs text-[#555555]">
                          Seating Layouts: {hall.seatingArrangements.join(' · ')}
                        </p>
                      )}
                      {hall.equipment.length > 0 && (
                        <p className="text-xs text-[#555555]">
                          Support: {hall.equipment.join(' · ')}
                        </p>
                      )}
                      {hall.notes && (
                        <p className="text-sm text-[#555555] leading-relaxed pt-1">{hall.notes}</p>
                      )}
                    </div>

                    <a
                      href={buildWhatsAppUrl(
                        settings.whatsappNumber,
                        `Hello Modern City Hotel, I would like to enquire about ${hall.name} for an upcoming event.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                    >
                      <MessageCircle className="w-4 h-4 text-white" />
                      ENQUIRE VIA WHATSAPP
                    </a>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Section 2: Events We Accommodate */}
      <section className="py-16 sm:py-20 bg-[#F5E6C8] border-y border-[#A67C2E]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl mb-10 space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
              Occasions
            </p>
            <div className="w-10 h-[2px] bg-[#C9A45C]" />
            <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A]">
              Events We Accommodate
            </h2>
          </Reveal>

          <StaggerGroup stagger={0.07} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {EVENT_TYPES.map((evt, index) => (
              <StaggerItem key={evt}>
                <div className="bg-white border border-[#E8C9A0] p-5 space-y-2 h-full transition-all duration-[400ms] hover:-translate-y-0.5 hover:border-[#A67C2E]">
                  <span className="font-mono text-xs text-[#A67C2E] font-semibold">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <h3 className="font-serif text-lg text-[#1A1A1A]">{evt}</h3>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Section 3: Event Enquiry Form */}
      <section className="py-16 sm:py-24 bg-white">
        <Reveal className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="space-y-3 mb-8">
            <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
              Direct Management Enquiry
            </p>
            <div className="w-10 h-[2px] bg-[#C9A45C]" />
            <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A]">Event Enquiry</h2>
            <p className="text-sm text-[#555555]">
              All event enquiries are handled directly by hotel management. Complete the form
              below to prepare a WhatsApp enquiry message or call our team directly.
            </p>
          </div>

          {submittedHref ? (
            <div className="bg-[#F5E6C8] border border-[#A67C2E]/40 p-8 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#A67C2E] shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <h3 className="font-serif text-xl text-[#1A1A1A]">
                    Your Event Enquiry Is Ready
                  </h3>
                  <p className="text-sm text-[#555555]">
                    Your enquiry has been recorded for hotel management and pre-filled for
                    WhatsApp. Click below to open WhatsApp and press Send to complete your
                    message.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={submittedHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  Open & Send in WhatsApp
                </a>
                <a
                  href={buildTelHref(settings.phonePrimary)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                >
                  <Phone className="w-4 h-4 text-[#C9A45C]" />
                  CALL HOTEL
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedHref(null)}
                  className="px-5 py-3 border border-[#A67C2E]/40 bg-white text-xs font-medium text-[#1A1A1A] hover:bg-[#E8C9A0]/40 transition-colors duration-250"
                >
                  Submit Another Enquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 border border-[#E8C9A0] p-6 sm:p-8 bg-white">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-name" className="block text-xs font-medium text-[#1A1A1A] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="ev-name"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                  />
                </div>
                <div>
                  <label htmlFor="ev-phone" className="block text-xs font-medium text-[#1A1A1A] mb-1">
                    Phone Number *
                  </label>
                  <input
                    id="ev-phone"
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                  />
                </div>
                <div>
                  <label htmlFor="ev-type" className="block text-xs font-medium text-[#1A1A1A] mb-1">
                    Event Type
                  </label>
                  <select
                    id="ev-type"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-date" className="block text-xs font-medium text-[#1A1A1A] mb-1">
                    Preferred Event Date
                  </label>
                  <input
                    id="ev-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] tabular-nums focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ev-attendees" className="block text-xs font-medium text-[#1A1A1A] mb-1">
                    Number of Attendees
                  </label>
                  <input
                    id="ev-attendees"
                    type="text"
                    value={attendees}
                    onChange={(e) => setAttendees(e.target.value)}
                    placeholder="e.g. 80 guests"
                    className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ev-message" className="block text-xs font-medium text-[#1A1A1A] mb-1">
                    Message *
                  </label>
                  <textarea
                    id="ev-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your preferred setup, catering requirements, or questions for management."
                    className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs text-[#1A1A1A] bg-[#F5E6C8] border border-[#A67C2E] px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  {submitting ? 'PREPARING...' : 'PREPARE WHATSAPP ENQUIRY'}
                </button>
                <a
                  href={buildTelHref(settings.phonePrimary)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                >
                  <Phone className="w-4 h-4 text-[#C9A45C]" />
                  CALL HOTEL
                </a>
              </div>
            </form>
          )}
        </Reveal>
      </section>
    </div>
  );
}
