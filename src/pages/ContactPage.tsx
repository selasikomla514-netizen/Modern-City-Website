import { useState } from 'react';
import { Phone, MessageCircle, Mail, MapPin, CheckCircle2 } from 'lucide-react';
import type { HotelSettings } from '../types/hotel';
import { HotelMap } from '../components/HotelMap';
import { HeroReveal, Reveal } from '../components/MotionPrimitives';
import { buildTelHref, buildWhatsAppUrl } from '../lib/whatsapp';
import { saveLocalEnquiry } from '../data/hotelData';

interface ContactPageProps {
  settings: HotelSettings;
  googleMapsApiKey: string;
}

export function ContactPage({ settings, googleMapsApiKey }: ContactPageProps) {
  const [guestName, setGuestName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [prepared, setPrepared] = useState<{
    waHref: string;
    mailtoHref: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultWaHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Modern City Hotel, I would like to make an enquiry.'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !phoneNumber.trim() || !subject.trim() || !message.trim()) {
      setError('Please complete your full name, phone number, subject, and message.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      saveLocalEnquiry({
        type: 'General',
        guestName: guestName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });

      const bodyText = [
        `Hello Modern City Hotel,`,
        '',
        `Name: ${guestName.trim()}`,
        `Phone: ${phoneNumber.trim()}`,
        email.trim() ? `Email: ${email.trim()}` : null,
        `Subject: ${subject.trim()}`,
        '',
        message.trim(),
      ]
        .filter(Boolean)
        .join('\n');

      setPrepared({
        waHref: buildWhatsAppUrl(settings.whatsappNumber, bodyText),
        mailtoHref: `mailto:${settings.infoEmail}?subject=${encodeURIComponent(
          subject.trim()
        )}&body=${encodeURIComponent(bodyText)}`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <section className="py-16 sm:py-20 bg-[#1A1A1A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <HeroReveal delay={0.04} duration={0.55}>
            <p className="text-xs uppercase tracking-[0.22em] text-[#C9A45C] font-semibold">
              Get in Touch
            </p>
          </HeroReveal>
          <HeroReveal delay={0.12} duration={0.7}>
            <h1 className="font-serif text-4xl sm:text-5xl text-white">CONTACT US</h1>
          </HeroReveal>
          <HeroReveal delay={0.2} duration={0.7}>
            <p className="text-base text-white/85 max-w-2xl">
              Reach Modern City Hotel in Tamale directly by telephone, WhatsApp, or email for
              accommodation reservations, dining, and event enquiries.
            </p>
          </HeroReveal>
        </div>
      </section>

      {/* Contact Details & Quick Actions */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Details Column */}
            <Reveal className="lg:col-span-5 space-y-8">
              <div className="border border-[#A67C2E]/40 bg-[#F5E6C8] p-7 space-y-6">
                <div>
                  <h2 className="font-serif text-2xl text-[#1A1A1A]">
                    {settings.hotelName.toUpperCase()}
                  </h2>
                  <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold mt-1">
                    {settings.tagline}
                  </p>
                </div>

                <div className="space-y-4 text-sm text-[#555555]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A1A1A]">
                      Address
                    </p>
                    <p className="mt-1">{settings.address}</p>
                    <p className="text-xs mt-0.5">Plus Code: {settings.plusCode}</p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A1A1A]">
                      Telephone
                    </p>
                    <div className="mt-1 flex flex-col gap-1 tabular-nums">
                      <a
                        href={buildTelHref(settings.phonePrimary)}
                        className="text-[#1A1A1A] hover:text-[#A67C2E] font-medium transition-colors duration-250"
                      >
                        {settings.phonePrimary}
                      </a>
                      <a
                        href={buildTelHref(settings.phoneSecondary)}
                        className="text-[#1A1A1A] hover:text-[#A67C2E] font-medium transition-colors duration-250"
                      >
                        {settings.phoneSecondary}
                      </a>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A1A1A]">
                      Email
                    </p>
                    <div className="mt-1 flex flex-col gap-1">
                      <a
                        href={`mailto:${settings.infoEmail}`}
                        className="text-[#1A1A1A] hover:text-[#A67C2E] transition-colors duration-250"
                      >
                        {settings.infoEmail}
                      </a>
                      <a
                        href={`mailto:${settings.reservationsEmail}`}
                        className="text-[#1A1A1A] hover:text-[#A67C2E] transition-colors duration-250"
                      >
                        Reservations: {settings.reservationsEmail}
                      </a>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A1A1A]">
                      Postal Address
                    </p>
                    <p className="mt-1">{settings.postalAddress}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  <a
                    href={buildTelHref(settings.phonePrimary)}
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                  >
                    <Phone className="w-4 h-4 text-[#C9A45C]" />
                    CALL HOTEL
                  </a>
                  <a
                    href={defaultWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                  >
                    <MessageCircle className="w-4 h-4 text-white" />
                    WHATSAPP ENQUIRY
                  </a>
                  <a
                    href={`mailto:${settings.infoEmail}`}
                    className="inline-flex items-center justify-center gap-2 py-3 px-4 border border-[#1A2E4A] bg-white text-[#1A2E4A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A2E4A] hover:text-white active:scale-[0.985] transition-all duration-300"
                  >
                    <Mail className="w-4 h-4 text-[#C9A45C]" />
                    EMAIL HOTEL
                  </a>
                </div>
              </div>
            </Reveal>

            {/* General Enquiry Form Column */}
            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="border border-[#E8C9A0] p-6 sm:p-8 bg-white">
                <h2 className="font-serif text-2xl sm:text-3xl text-[#1A1A1A]">
                  General Enquiry Form
                </h2>
                <p className="text-sm text-[#555555] mt-2 mb-6">
                  Complete the form below to prepare your enquiry for WhatsApp or email. You will
                  be able to review and send your message directly.
                </p>

                {prepared ? (
                  <div className="bg-[#F5E6C8] border border-[#A67C2E]/40 p-6 space-y-5">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#A67C2E] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h3 className="font-serif text-xl text-[#1A1A1A]">
                          Enquiry Prepared for Delivery
                        </h3>
                        <p className="text-sm text-[#555555]">
                          Your enquiry details have been saved for our team. To send your message
                          immediately, open WhatsApp and press Send, or use the email option below.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <a
                        href={prepared.waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                      >
                        <MessageCircle className="w-4 h-4 text-white" />
                        Open WhatsApp to Send
                      </a>
                      <a
                        href={prepared.mailtoHref}
                        className="inline-flex items-center gap-2 px-5 py-3 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                      >
                        <Mail className="w-4 h-4 text-[#C9A45C]" />
                        Send via Email App
                      </a>
                      <button
                        type="button"
                        onClick={() => setPrepared(null)}
                        className="px-4 py-3 border border-[#A67C2E]/40 bg-white text-xs font-medium text-[#1A1A1A] hover:bg-[#E8C9A0]/40 transition-colors duration-250"
                      >
                        New Enquiry
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="ct-name"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Full Name *
                        </label>
                        <input
                          id="ct-name"
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="ct-phone"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Phone Number *
                        </label>
                        <input
                          id="ct-phone"
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="ct-email"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Email Address (Optional)
                        </label>
                        <input
                          id="ct-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="ct-subject"
                          className="block text-xs font-medium text-[#1A1A1A] mb-1"
                        >
                          Enquiry Subject *
                        </label>
                        <input
                          id="ct-subject"
                          type="text"
                          required
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          placeholder="e.g. Room Rates / Group Stay"
                          className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="ct-message"
                        className="block text-xs font-medium text-[#1A1A1A] mb-1"
                      >
                        Message *
                      </label>
                      <textarea
                        id="ct-message"
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E] transition-colors duration-250"
                      />
                    </div>

                    {error && (
                      <p className="text-xs text-[#1A1A1A] bg-[#F5E6C8] border border-[#A67C2E] px-3 py-2">
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-7 py-3.5 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300"
                    >
                      {submitting ? 'PREPARING...' : 'SUBMIT ENQUIRY'}
                    </button>
                  </form>
                )}
              </div>
            </Reveal>
          </div>

          {/* Location Map */}
          <Reveal className="space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#C9A45C]" />
              <h2 className="font-serif text-2xl sm:text-3xl text-[#1A1A1A]">
                Find Modern City Hotel in Tamale
              </h2>
            </div>
            <HotelMap
              apiKey={googleMapsApiKey}
              hotelName={settings.hotelName}
              address={settings.address}
              plusCode={settings.plusCode}
            />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
