import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  BedDouble,
  CalendarCheck,
  CalendarCog,
  FileText,
  Image as ImageIcon,
  Inbox,
  Settings as SettingsIcon,
  ArrowLeft,
  Check,
  X,
  RefreshCw,
  Trash2,
  Plus,
  AlertTriangle,
  Eye,
  LogOut,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  HotelDatabase,
  RoomCategory,
  Reservation,
  GalleryCategory,
  RoomCategoryId,
} from '../types/hotel';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '../lib/firebaseAuth';
import { ResilientImage } from '../components/ResilientImage';

type AdminTab =
  | 'overview'
  | 'rooms'
  | 'reservations'
  | 'calendars'
  | 'content'
  | 'gallery'
  | 'enquiries'
  | 'settings';

interface AdminPageProps {
  onExitAdmin: () => void;
  onHotelDataUpdated: () => void;
}

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Hotel Exterior',
  'Reception & Lobby',
  'Rooms & Suites',
  'Swimming Pool',
  'Restaurant & Dining',
  'Executive Bar',
  'Conference Halls',
  'Events & Celebrations',
  'Pool & Outdoor',
  'Exterior & Grounds',
  'Interior & Corridors',
];

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Invalid file'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function AdminPage({ onExitAdmin, onHotelDataUpdated }: AdminPageProps) {
  const [passcode, setPasscode] = useState('');
  const [authPasscode, setAuthPasscode] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [db, setDb] = useState<HotelDatabase | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Reservation filters & modals
  const [resFilter, setResFilter] = useState<string>('ALL');
  const [resSearch, setResSearch] = useState('');
  const [viewingReservation, setViewingReservation] = useState<Reservation | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Room editing
  const [editingRoom, setEditingRoom] = useState<RoomCategory | null>(null);

  // Calendar management
  const [googleCalendarsList, setGoogleCalendarsList] = useState<
    Array<{ id: string; summary: string }>
  >([]);
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [blockForm, setBlockForm] = useState<{
    roomCategoryId: RoomCategoryId | 'conference';
    startDate: string;
    endDate: string;
    roomsBlocked: number;
    reason: string;
  }>({
    roomCategoryId: 'single',
    startDate: '',
    endDate: '',
    roomsBlocked: 1,
    reason: '',
  });

  // Gallery add form
  const [newGallery, setNewGallery] = useState<{
    title: string;
    category: GalleryCategory;
    imageUrl: string;
    alt: string;
  }>({
    title: '',
    category: 'Hotel Exterior',
    imageUrl: '',
    alt: '',
  });

  // Content & Settings drafts
  const [contentDraft, setContentDraft] = useState<HotelDatabase['content'] | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<HotelDatabase['settings'] | null>(null);

  useEffect(() => {
    const unsub = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
    return () => unsub();
  }, []);

  const isAuthenticated = Boolean(authPasscode || googleUser);

  const buildAdminHeaders = useCallback(
    (includeGoogleBearer = false): Record<string, string> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authPasscode) headers['x-admin-passcode'] = authPasscode;
      if (googleUser?.uid) headers['x-admin-uid'] = googleUser.uid;
      const token = googleToken || getAccessToken();
      if (includeGoogleBearer && token) {
        headers.Authorization = `Bearer ${token}`;
      }
      return headers;
    },
    [authPasscode, googleUser, googleToken]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadDashboard = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: buildAdminHeaders(),
      });
      if (!res.ok) throw new Error('Failed to load dashboard');
      const data = (await res.json()) as HotelDatabase;
      setDb(data);
      setContentDraft(data.content);
      setSettingsDraft(data.settings);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, buildAdminHeaders]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadDashboard();
    }
  }, [isAuthenticated, loadDashboard]);

  const handlePasscodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch('/api/admin/auth/passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    if (res.ok) {
      setAuthPasscode(passcode);
    } else {
      setAuthError('Incorrect management passcode.');
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setGoogleToken(result.accessToken);
        showToast('Google account connected with Calendar permissions.');
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
    }
  };

  const handleGoogleLogout = async () => {
    await logoutGoogle();
    setGoogleUser(null);
    setGoogleToken(null);
    setGoogleCalendarsList([]);
  };

  const overviewStats = useMemo(() => {
    if (!db) {
      return {
        total: 0,
        pending: 0,
        confirmed: 0,
        cancelled: 0,
        upcomingCheckIns: 0,
        upcomingCheckOuts: 0,
      };
    }
    const today = new Date().toISOString().slice(0, 10);
    return {
      total: db.reservations.length,
      pending: db.reservations.filter((r) => r.status === 'PENDING CONFIRMATION').length,
      confirmed: db.reservations.filter((r) => r.status === 'CONFIRMED').length,
      cancelled: db.reservations.filter((r) => r.status === 'CANCELLED').length,
      upcomingCheckIns: db.reservations.filter(
        (r) => r.status !== 'CANCELLED' && r.checkIn >= today
      ).length,
      upcomingCheckOuts: db.reservations.filter(
        (r) => r.status !== 'CANCELLED' && r.checkOut >= today
      ).length,
    };
  }, [db]);

  const filteredReservations = useMemo(() => {
    if (!db) return [];
    return db.reservations.filter((r) => {
      if (resFilter !== 'ALL' && r.status !== resFilter) return false;
      if (resSearch.trim()) {
        const q = resSearch.toLowerCase();
        return (
          r.reference.toLowerCase().includes(q) ||
          r.guestName.toLowerCase().includes(q) ||
          r.phoneNumber.toLowerCase().includes(q) ||
          r.roomCategoryName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db, resFilter, resSearch]);

  // Actions
  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    const res = await fetch(`/api/admin/rooms/${editingRoom.id}`, {
      method: 'PUT',
      headers: buildAdminHeaders(),
      body: JSON.stringify(editingRoom),
    });
    if (res.ok) {
      setEditingRoom(null);
      await loadDashboard();
      onHotelDataUpdated();
      showToast('Room category updated.');
    }
  };

  const updateReservationStatus = async (
    reservation: Reservation,
    status: 'CONFIRMED' | 'CANCELLED'
  ) => {
    const res = await fetch(`/api/admin/reservations/${reservation.id}`, {
      method: 'PATCH',
      headers: buildAdminHeaders(true),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadDashboard();
      showToast(
        status === 'CONFIRMED'
          ? `Reservation ${reservation.reference} confirmed.`
          : `Reservation ${reservation.reference} cancelled and room inventory released.`
      );
    }
  };

  const requestReservationAction = (
    reservation: Reservation,
    status: 'CONFIRMED' | 'CANCELLED'
  ) => {
    const hasCalendar = Boolean(googleToken || getAccessToken());
    const calendarNote = hasCalendar
      ? status === 'CANCELLED'
        ? ' If synced, the corresponding Google Calendar event will also be removed.'
        : ' If connected, the corresponding Google Calendar event will be created or updated.'
      : '';

    setConfirmDialog({
      title:
        status === 'CONFIRMED'
          ? `Confirm Reservation ${reservation.reference}?`
          : `Cancel Reservation ${reservation.reference}?`,
      description:
        status === 'CONFIRMED'
          ? `Mark ${reservation.guestName}'s stay (${reservation.roomCategoryName}, ${reservation.checkIn} to ${reservation.checkOut}) as CONFIRMED.${calendarNote}`
          : `Cancel ${reservation.guestName}'s reservation and release ${reservation.roomsCount} room(s) back to available inventory.${calendarNote}`,
      confirmLabel: status === 'CONFIRMED' ? 'Confirm Reservation' : 'Cancel Reservation',
      onConfirm: async () => {
        await updateReservationStatus(reservation, status);
        setConfirmDialog(null);
      },
    });
  };

  const handleFetchGoogleCalendars = async () => {
    setCalendarBusy(true);
    try {
      const res = await fetch('/api/admin/calendar/google-list', {
        headers: buildAdminHeaders(true),
      });
      const data = (await res.json()) as {
        calendars?: Array<{ id: string; summary: string }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not load Google Calendars');
      setGoogleCalendarsList(data.calendars || []);
      showToast('Loaded your Google Calendars.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Calendar list error');
    } finally {
      setCalendarBusy(false);
    }
  };

  const handleAutoProvisionCalendars = () => {
    setConfirmDialog({
      title: 'Create & Connect 7 Hotel Google Calendars?',
      description:
        'This will create (or reuse) 7 dedicated calendars in your Google Calendar account: Single Room, Deluxe Single Room, Double Room, Deluxe Double Room, Suite Room, King Room, and Conference Halls.',
      confirmLabel: 'Create & Connect Calendars',
      onConfirm: async () => {
        setConfirmDialog(null);
        setCalendarBusy(true);
        try {
          const res = await fetch('/api/admin/calendar/auto-provision', {
            method: 'POST',
            headers: buildAdminHeaders(true),
          });
          const data = (await res.json()) as { error?: string };
          if (!res.ok) throw new Error(data.error || 'Provisioning failed');
          await loadDashboard();
          await handleFetchGoogleCalendars();
          showToast('All 7 hotel Google Calendars connected.');
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Provisioning failed');
        } finally {
          setCalendarBusy(false);
        }
      },
    });
  };

  const handleSyncCalendars = async () => {
    setCalendarBusy(true);
    try {
      const res = await fetch('/api/admin/calendar/sync', {
        method: 'POST',
        headers: buildAdminHeaders(true),
      });
      const data = (await res.json()) as {
        summary?: { pushed: number; errors: number };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Sync failed');
      await loadDashboard();
      showToast(
        `Sync complete: ${data.summary?.pushed || 0} reservation(s) pushed to Google Calendar.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Calendar sync failed');
    } finally {
      setCalendarBusy(false);
    }
  };

  const handleAssignCalendar = async (
    key: RoomCategoryId | 'conference',
    calendarId: string
  ) => {
    const selected = googleCalendarsList.find((c) => c.id === calendarId);
    const res = await fetch('/api/admin/calendar/connect', {
      method: 'POST',
      headers: buildAdminHeaders(),
      body: JSON.stringify({
        key,
        calendarId,
        calendarName: selected?.summary || calendarId || 'Not Connected',
      }),
    });
    if (res.ok) {
      await loadDashboard();
      showToast('Calendar connection updated.');
    }
  };

  const handleAddMaintenanceBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockForm.startDate || !blockForm.endDate || !blockForm.reason.trim()) return;
    const res = await fetch('/api/admin/maintenance-blocks', {
      method: 'POST',
      headers: buildAdminHeaders(true),
      body: JSON.stringify(blockForm),
    });
    if (res.ok) {
      setBlockForm({
        roomCategoryId: 'single',
        startDate: '',
        endDate: '',
        roomsBlocked: 1,
        reason: '',
      });
      await loadDashboard();
      showToast('Maintenance block created.');
    }
  };

  const handleDeleteMaintenanceBlock = (blockId: string) => {
    setConfirmDialog({
      title: 'Remove Maintenance Block?',
      description:
        'Removing this maintenance block will restore the blocked rooms to inventory and delete any linked Google Calendar block event.',
      confirmLabel: 'Remove Block',
      onConfirm: async () => {
        await fetch(`/api/admin/maintenance-blocks/${blockId}`, {
          method: 'DELETE',
          headers: buildAdminHeaders(true),
        });
        setConfirmDialog(null);
        await loadDashboard();
        showToast('Maintenance block removed.');
      },
    });
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentDraft) return;
    const res = await fetch('/api/admin/content', {
      method: 'PUT',
      headers: buildAdminHeaders(),
      body: JSON.stringify(contentDraft),
    });
    if (res.ok) {
      await loadDashboard();
      onHotelDataUpdated();
      showToast('Hotel website content saved.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: buildAdminHeaders(),
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      await loadDashboard();
      onHotelDataUpdated();
      showToast('Hotel settings saved.');
    }
  };

  const handleToggleFacility = async (id: string, operational: boolean) => {
    const res = await fetch(`/api/admin/facilities/${id}`, {
      method: 'PUT',
      headers: buildAdminHeaders(),
      body: JSON.stringify({ operational }),
    });
    if (res.ok) {
      await loadDashboard();
      onHotelDataUpdated();
      showToast('Facility status updated.');
    }
  };

  const handleAddGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGallery.title || !newGallery.imageUrl) return;
    const res = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: buildAdminHeaders(),
      body: JSON.stringify(newGallery),
    });
    if (res.ok) {
      setNewGallery({ title: '', category: 'Hotel Exterior', imageUrl: '', alt: '' });
      await loadDashboard();
      onHotelDataUpdated();
      showToast('Photograph added to gallery.');
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    const res = await fetch(`/api/admin/gallery/${id}`, {
      method: 'DELETE',
      headers: buildAdminHeaders(),
    });
    if (res.ok) {
      await loadDashboard();
      onHotelDataUpdated();
      showToast('Photograph removed from gallery.');
    }
  };

  const handleUpdateEnquiryStatus = async (
    id: string,
    status: 'New' | 'Contacted' | 'Resolved'
  ) => {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: 'PATCH',
      headers: buildAdminHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadDashboard();
      showToast('Enquiry status updated.');
    }
  };

  // Auth Gate Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F5E6C8] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#A67C2E]/40 p-8 space-y-6">
          <div className="space-y-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs text-[#555555] hover:text-[#1A1A1A] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Public Website
            </button>
            <div className="flex justify-center pt-1">
              <img
                src="/assets/aistudio/logo_03b7936f.png"
                alt="Modern City Hotel official logo"
                className="h-20 w-auto object-contain"
              />
            </div>
            <div className="text-center space-y-1">
              <h1 className="font-serif text-2xl text-[#1A1A1A]">
                Modern City Hotel Management
              </h1>
              <p className="text-sm text-[#555555]">
                Sign in with Google to manage reservations and Google Calendar synchronization, or
                enter the management passcode.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="gsi-material-button w-full"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">Sign in with Google</span>
              </div>
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-[#E8C9A0]" />
              <span className="shrink mx-3 text-xs text-[#555555]">or management passcode</span>
              <div className="flex-grow border-t border-[#E8C9A0]" />
            </div>

            <form onSubmit={handlePasscodeLogin} className="space-y-3">
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter management passcode (default: 2026)"
                className="w-full px-4 py-2.5 bg-white border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E]"
              />
              {authError && (
                <p className="text-xs text-[#1A1A1A] bg-[#F5E6C8] border border-[#A67C2E] px-3 py-2">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 bg-[#1A2E4A] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity"
              >
                Access Dashboard
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'rooms', label: 'Room Management', icon: BedDouble },
    { id: 'reservations', label: 'Reservations', icon: CalendarCheck },
    { id: 'calendars', label: 'Google Calendar', icon: CalendarCog },
    { id: 'content', label: 'Hotel Content', icon: FileText },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
    { id: 'enquiries', label: 'Enquiries', icon: Inbox },
    { id: 'settings', label: 'Hotel Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-[#F5E6C8]/60 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#1A1A1A] text-white shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-6 py-5 border-b border-[#C9A45C]/30">
            <img
              src="/assets/aistudio/logo_03b7936f.png"
              alt="Modern City Hotel official logo"
              className="h-16 w-auto object-contain mb-3"
            />
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C9A45C]">
              Management Portal
            </p>
            <h1 className="font-serif text-lg text-white mt-0.5">Modern City Hotel</h1>
          </div>

          <nav className="p-3 space-y-1 flex lg:flex-col overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors w-full text-left ${
                    active
                      ? 'bg-[#C9A45C] text-[#1A1A1A] font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#C9A45C]/30 space-y-2">
          {googleUser && (
            <div className="text-xs text-white/75 px-2 pb-1">
              <p className="truncate font-medium text-white">{googleUser.displayName}</p>
              <p className="truncate text-[11px]">{googleUser.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-white/80 hover:text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Website
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthPasscode(null);
              void handleGoogleLogout();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-white/70 hover:text-white hover:bg-white/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#E8C9A0] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#555555]">
              Hotel Admin / {navItems.find((n) => n.id === activeTab)?.label}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!googleToken && (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">Connect Google Calendar</span>
                </div>
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#A67C2E]/40 text-xs font-medium text-[#1A1A1A] hover:bg-[#F5E6C8]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </header>

        {toast && (
          <div className="mx-6 mt-4 px-4 py-3 bg-[#1A2E4A] text-white text-xs flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notice">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-6 flex-1 space-y-6">
          {/* A. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: 'Total Reservations', value: overviewStats.total },
                  { label: 'Pending Reservations', value: overviewStats.pending },
                  { label: 'Confirmed Reservations', value: overviewStats.confirmed },
                  { label: 'Cancelled Reservations', value: overviewStats.cancelled },
                  { label: 'Upcoming Check-ins', value: overviewStats.upcomingCheckIns },
                  { label: 'Upcoming Check-outs', value: overviewStats.upcomingCheckOuts },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-[#E8C9A0] p-5">
                    <p className="text-xs text-[#555555]">{stat.label}</p>
                    <p className="font-serif text-3xl text-[#1A1A1A] mt-2 tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#E8C9A0] p-6 space-y-3">
                <h2 className="font-serif text-xl text-[#1A1A1A]">
                  Google Calendar Integration Status
                </h2>
                <p className="text-sm text-[#555555]">
                  Connected Calendars:{' '}
                  <strong className="text-[#1A1A1A] tabular-nums">
                    {db?.calendarConnections.filter((c) => c.connected).length || 0} / 7
                  </strong>
                  {' · '}
                  Google Session:{' '}
                  <strong className="text-[#1A1A1A]">
                    {googleToken ? 'Active' : 'Sign in with Google required for live sync'}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('calendars')}
                  className="px-4 py-2 bg-[#C9A45C] hover:bg-[#A67C2E] text-[#1A1A1A] text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  Manage Google Calendars
                </button>
              </div>
            </div>
          )}

          {/* B. ROOM MANAGEMENT */}
          {activeTab === 'rooms' && db && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {db.rooms.map((room) => (
                  <div key={room.id} className="bg-white border border-[#E8C9A0] flex flex-col">
                    <div className="aspect-[4/3] bg-[#F5E6C8] overflow-hidden">
                      <ResilientImage
                        src={room.imageUrl}
                        alt={room.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="font-serif text-xl text-[#1A1A1A]">{room.name}</h2>
                          <span className="text-sm font-semibold text-[#C9A45C] tabular-nums">
                            GH₵{room.startingPrice.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-[#555555]">
                          Configured Inventory:{' '}
                          <strong className="text-[#1A1A1A] tabular-nums">
                            {room.inventoryCount} rooms
                          </strong>
                        </p>
                        <p className="text-xs text-[#555555] line-clamp-3">{room.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingRoom({ ...room })}
                        className="w-full py-2 border border-[#1A2E4A] text-[#1A2E4A] text-xs font-semibold uppercase tracking-wider hover:bg-[#1A2E4A] hover:text-white transition-colors"
                      >
                        Edit Room Details & Inventory
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* C. RESERVATION MANAGEMENT */}
          {activeTab === 'reservations' && db && (
            <div className="bg-white border border-[#E8C9A0] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {['ALL', 'PENDING CONFIRMATION', 'CONFIRMED', 'CANCELLED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setResFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                        resFilter === st
                          ? 'bg-[#1A2E4A] text-white'
                          : 'bg-[#F5E6C8] text-[#1A1A1A]/80 hover:text-[#1A1A1A] hover:bg-[#E8C9A0]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={resSearch}
                  onChange={(e) => setResSearch(e.target.value)}
                  placeholder="Search reference, guest, or phone..."
                  className="px-3.5 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A] w-full sm:w-64 focus:outline-none focus:border-[#A67C2E]"
                />
              </div>

              {filteredReservations.length === 0 ? (
                <div className="py-12 text-center bg-[#F5E6C8] border border-[#A67C2E]/30">
                  <p className="font-serif text-lg text-[#1A1A1A]">No reservations found</p>
                  <p className="text-xs text-[#555555] mt-1">
                    Guest reservation requests submitted through BOOK NOW will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E8C9A0] text-[#555555] uppercase">
                        <th className="py-3 pr-3 font-medium">Reference</th>
                        <th className="py-3 px-3 font-medium">Guest</th>
                        <th className="py-3 px-3 font-medium">Phone</th>
                        <th className="py-3 px-3 font-medium">Room Category</th>
                        <th className="py-3 px-3 font-medium">Stay Dates</th>
                        <th className="py-3 px-3 font-medium text-right">Rooms</th>
                        <th className="py-3 px-3 font-medium text-right">Total</th>
                        <th className="py-3 px-3 font-medium">Status</th>
                        <th className="py-3 pl-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8C9A0]">
                      {filteredReservations.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F5E6C8]/40">
                          <td className="py-3 pr-3 font-mono text-[#1A1A1A] tabular-nums">
                            {r.reference}
                          </td>
                          <td className="py-3 px-3 font-medium text-[#1A1A1A]">{r.guestName}</td>
                          <td className="py-3 px-3 tabular-nums text-[#555555]">{r.phoneNumber}</td>
                          <td className="py-3 px-3 text-[#555555]">{r.roomCategoryName}</td>
                          <td className="py-3 px-3 tabular-nums text-[#555555]">
                            {r.checkIn} → {r.checkOut}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-[#1A1A1A]">{r.roomsCount}</td>
                          <td className="py-3 px-3 text-right font-medium text-[#1A1A1A] tabular-nums">
                            GH₵{r.estimatedTotal.toLocaleString()}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 text-[11px] font-semibold ${
                                r.status === 'CONFIRMED'
                                  ? 'bg-[#C9A45C] text-[#1A1A1A]'
                                  : r.status === 'CANCELLED'
                                    ? 'bg-[#1A1A1A] text-white'
                                    : 'bg-[#F5E6C8] text-[#A67C2E] border border-[#A67C2E]/40'
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingReservation(r)}
                              className="p-1.5 border border-[#E8C9A0] text-[#1A1A1A] hover:bg-[#F5E6C8]"
                              title="View reservation"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {r.status !== 'CONFIRMED' && (
                              <button
                                type="button"
                                onClick={() => requestReservationAction(r, 'CONFIRMED')}
                                className="p-1.5 border border-[#A67C2E] bg-[#F5E6C8] text-[#1A1A1A] hover:bg-[#C9A45C]"
                                title="Confirm reservation"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {r.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => requestReservationAction(r, 'CANCELLED')}
                                className="p-1.5 border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white"
                                title="Cancel reservation"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* D. GOOGLE CALENDAR MANAGEMENT */}
          {activeTab === 'calendars' && db && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E8C9A0] p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#1A1A1A]">
                      Google Calendar Connections
                    </h2>
                    <p className="text-xs text-[#555555] mt-1">
                      Connect the six independent room-category calendars and conference calendar
                      to synchronize reservations and blocked dates.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {!googleToken ? (
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        className="gsi-material-button"
                      >
                        <div className="gsi-material-button-content-wrapper">
                          <span className="gsi-material-button-contents">
                            Sign in with Google to Sync
                          </span>
                        </div>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={calendarBusy}
                          onClick={handleFetchGoogleCalendars}
                          className="px-4 py-2 border border-[#E8C9A0] text-xs font-medium text-[#1A1A1A] hover:bg-[#F5E6C8]"
                        >
                          Load My Calendars
                        </button>
                        <button
                          type="button"
                          disabled={calendarBusy}
                          onClick={handleAutoProvisionCalendars}
                          className="px-4 py-2 bg-[#1A2E4A] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-90"
                        >
                          Auto-Create & Connect 7 Calendars
                        </button>
                        <button
                          type="button"
                          disabled={calendarBusy}
                          onClick={handleSyncCalendars}
                          className="px-4 py-2 bg-[#C9A45C] text-[#1A1A1A] text-xs font-semibold uppercase tracking-wider hover:bg-[#A67C2E]"
                        >
                          {calendarBusy ? 'Syncing...' : 'Sync Reservations Now'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#E8C9A0] border-t border-[#E8C9A0]">
                  {db.calendarConnections.map((conn) => (
                    <div
                      key={conn.key}
                      className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#1A1A1A] text-sm">{conn.label}</p>
                        <p className="text-[#555555]">
                          Status:{' '}
                          <span className={conn.connected ? 'text-[#A67C2E] font-semibold' : ''}>
                            {conn.connected ? `Connected (${conn.calendarName})` : 'Not Connected'}
                          </span>
                          {conn.lastSyncedAt
                            ? ` · Last Synced: ${new Date(conn.lastSyncedAt).toLocaleString()}`
                            : ''}
                        </p>
                        {conn.lastError && (
                          <p className="text-[#A67C2E] mt-0.5 font-medium">
                            Sync Error: {conn.lastError}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {googleCalendarsList.length > 0 ? (
                          <select
                            value={conn.calendarId}
                            onChange={(e) => handleAssignCalendar(conn.key, e.target.value)}
                            className="px-3 py-2 border border-[#E8C9A0] bg-white text-xs text-[#1A1A1A]"
                          >
                            <option value="">-- Select Google Calendar --</option>
                            {googleCalendarsList.map((gc) => (
                              <option key={gc.id} value={gc.id}>
                                {gc.summary}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-mono text-[11px] text-[#555555]">
                            {conn.calendarId || 'No calendar ID linked'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Maintenance Blocks */}
              <div className="bg-white border border-[#E8C9A0] p-6 space-y-5">
                <h3 className="font-serif text-xl text-[#1A1A1A]">
                  Maintenance & Inventory Blocks
                </h3>
                <form onSubmit={handleAddMaintenanceBlock} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  <select
                    value={blockForm.roomCategoryId}
                    onChange={(e) =>
                      setBlockForm({
                        ...blockForm,
                        roomCategoryId: e.target.value as RoomCategoryId | 'conference',
                      })
                    }
                    className="px-3 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A]"
                  >
                    {db.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    required
                    value={blockForm.startDate}
                    onChange={(e) => setBlockForm({ ...blockForm, startDate: e.target.value })}
                    className="px-3 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A]"
                  />
                  <input
                    type="date"
                    required
                    value={blockForm.endDate}
                    onChange={(e) => setBlockForm({ ...blockForm, endDate: e.target.value })}
                    className="px-3 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={blockForm.roomsBlocked}
                    onChange={(e) =>
                      setBlockForm({ ...blockForm, roomsBlocked: Number(e.target.value) })
                    }
                    className="px-3 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A]"
                    placeholder="Rooms"
                  />
                  <input
                    type="text"
                    required
                    value={blockForm.reason}
                    onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                    placeholder="Reason (e.g. Painting)"
                    className="px-3 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A]"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-5 px-4 py-2.5 bg-[#1A2E4A] text-white text-xs font-semibold uppercase tracking-wider w-fit hover:opacity-90"
                  >
                    Create Maintenance Block
                  </button>
                </form>

                {db.maintenanceBlocks.length > 0 && (
                  <div className="divide-y divide-[#E8C9A0] border-t border-[#E8C9A0]">
                    {db.maintenanceBlocks.map((blk) => (
                      <div
                        key={blk.id}
                        className="py-3 flex items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <span className="font-medium text-[#1A1A1A] uppercase">
                            {blk.roomCategoryId}
                          </span>{' '}
                          · <span className="tabular-nums">{blk.startDate} → {blk.endDate}</span> ·{' '}
                          <span className="tabular-nums">{blk.roomsBlocked} room(s)</span> ·{' '}
                          {blk.reason}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMaintenanceBlock(blk.id)}
                          className="text-[#A67C2E] hover:text-[#1A1A1A] hover:underline font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Fail-Safe Diagnostic Toggle */}
              {settingsDraft && (
                <div className="bg-white border border-[#E8C9A0] p-6 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-lg text-[#1A1A1A]">
                      Calendar Connection Fail-Safe Testing
                    </h3>
                    <p className="text-xs text-[#555555]">
                      Simulate an offline calendar state to verify that online reservations pause
                      safely and direct guests to Call or WhatsApp.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = {
                        ...settingsDraft,
                        simulateCalendarFailure: !settingsDraft.simulateCalendarFailure,
                      };
                      setSettingsDraft(next);
                      await fetch('/api/admin/settings', {
                        method: 'PUT',
                        headers: buildAdminHeaders(),
                        body: JSON.stringify(next),
                      });
                      await loadDashboard();
                      showToast(
                        next.simulateCalendarFailure
                          ? 'Simulated calendar failure enabled.'
                          : 'Calendar availability restored.'
                      );
                    }}
                    className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                      settingsDraft.simulateCalendarFailure
                        ? 'bg-[#1A1A1A] text-[#C9A45C] border border-[#C9A45C]'
                        : 'border border-[#A67C2E]/40 text-[#1A1A1A] hover:bg-[#F5E6C8]'
                    }`}
                  >
                    {settingsDraft.simulateCalendarFailure
                      ? 'Outage Simulation Active (Click to Restore)'
                      : 'Simulate Calendar Outage'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* E. HOTEL CONTENT MANAGEMENT */}
          {activeTab === 'content' && contentDraft && db && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveContent}
                className="bg-white border border-[#E8C9A0] p-6 space-y-4"
              >
                <h2 className="font-serif text-xl text-[#1A1A1A]">Website Copy & Content</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(
                    [
                      ['heroIntro', 'Hero Intro Line'],
                      ['heroHeadline', 'Hero Headline'],
                      ['heroSubheadline', 'Hero Subheadline'],
                      ['welcomeHeading', 'Welcome Section Heading'],
                      ['restaurantSubheading', 'Restaurant Subheading'],
                      ['restaurantHeading', 'Restaurant Heading'],
                      ['conferenceHeroHeadline', 'Conference Hero Headline'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-xs font-medium text-[#555555] mb-1">
                        {label}
                      </label>
                      <input
                        type="text"
                        value={contentDraft[field]}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, [field]: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E]"
                      />
                    </div>
                  ))}
                </div>

                {(
                  [
                    ['heroDescription', 'Hero Paragraph'],
                    ['welcomeBody', 'Welcome Section Body'],
                    ['aboutStory', 'About Us Story'],
                    ['restaurantDescription', 'Savannah Restaurant Description'],
                    ['conferenceOverview', 'Conferences Overview'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-[#555555] mb-1">
                      {label}
                    </label>
                    <textarea
                      rows={3}
                      value={contentDraft[field]}
                      onChange={(e) =>
                        setContentDraft({ ...contentDraft, [field]: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E]"
                    />
                  </div>
                ))}

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#C9A45C] hover:bg-[#A67C2E] text-[#1A1A1A] text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  Save Content Changes
                </button>
              </form>

              {/* Facility Operational Toggles */}
              <div className="bg-white border border-[#E8C9A0] p-6 space-y-4">
                <h3 className="font-serif text-xl text-[#1A1A1A]">
                  Facility Operational Visibility
                </h3>
                <p className="text-xs text-[#555555]">
                  Enable optional facilities (such as Spa & Wellness or Room Service & Laundry)
                  only once confirmed operational by hotel management.
                </p>
                <div className="divide-y divide-[#E8C9A0]">
                  {db.facilities.map((fac) => (
                    <div
                      key={fac.id}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#1A1A1A]">{fac.name}</p>
                        <p className="text-xs text-[#555555]">{fac.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFacility(fac.id, !fac.operational)}
                        className={`px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors ${
                          fac.operational
                            ? 'bg-[#C9A45C] text-[#1A1A1A]'
                            : 'border border-[#E8C9A0] text-[#555555] hover:bg-[#F5E6C8]'
                        }`}
                      >
                        {fac.operational ? 'Operational (Visible)' : 'Hidden (Unconfirmed)'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* F. GALLERY MANAGEMENT */}
          {activeTab === 'gallery' && db && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddGalleryItem}
                className="bg-white border border-[#E8C9A0] p-6 space-y-4"
              >
                <h2 className="font-serif text-xl text-[#1A1A1A]">Add Gallery Photograph</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    value={newGallery.title}
                    onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                    placeholder="Photo Title"
                    className="px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A]"
                  />
                  <select
                    value={newGallery.category}
                    onChange={(e) =>
                      setNewGallery({
                        ...newGallery,
                        category: e.target.value as GalleryCategory,
                      })
                    }
                    className="px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A]"
                  >
                    {GALLERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const dataUrl = await readImageAsDataUrl(file);
                        setNewGallery({ ...newGallery, imageUrl: dataUrl });
                      }
                    }}
                    className="text-xs text-[#555555] file:mr-3 file:py-2 file:px-3 file:border-0 file:bg-[#F5E6C8] file:text-[#1A1A1A] file:text-xs file:font-medium"
                  />
                </div>
                <input
                  type="text"
                  value={newGallery.imageUrl}
                  onChange={(e) => setNewGallery({ ...newGallery, imageUrl: e.target.value })}
                  placeholder="Or paste image URL / path"
                  className="w-full px-3 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C9A45C] hover:bg-[#A67C2E] text-[#1A1A1A] text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Photograph
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {db.gallery.map((item) => (
                  <div key={item.id} className="bg-white border border-[#E8C9A0] overflow-hidden">
                    <div className="aspect-[4/3] bg-[#F5E6C8]">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.alt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-[#1A1A1A] truncate">{item.title}</p>
                        <p className="text-[#555555] truncate">{item.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteGalleryItem(item.id)}
                        className="p-1.5 text-[#1A1A1A] hover:bg-[#F5E6C8] shrink-0"
                        title="Delete photograph"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* G. ENQUIRY MANAGEMENT */}
          {activeTab === 'enquiries' && db && (
            <div className="bg-white border border-[#E8C9A0] p-6 space-y-4">
              <h2 className="font-serif text-xl text-[#1A1A1A]">Guest & Event Enquiries</h2>
              {db.enquiries.length === 0 ? (
                <div className="py-12 text-center bg-[#F5E6C8] border border-[#A67C2E]/30">
                  <p className="font-serif text-lg text-[#1A1A1A]">No enquiries recorded yet</p>
                  <p className="text-xs text-[#555555] mt-1">
                    Submissions from Conferences & Events and the Contact page appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E8C9A0]">
                  {db.enquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-[#1A1A1A]">
                          {enq.guestName} · <span className="tabular-nums">{enq.phoneNumber}</span>{' '}
                          <span className="text-xs font-normal text-[#555555]">({enq.type})</span>
                        </p>
                        <p className="text-xs font-medium text-[#A67C2E]">{enq.subject}</p>
                        <p className="text-xs text-[#555555]">{enq.message}</p>
                        <p className="text-[11px] text-[#555555] tabular-nums">
                          Submitted: {new Date(enq.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <select
                        value={enq.status}
                        onChange={(e) =>
                          handleUpdateEnquiryStatus(
                            enq.id,
                            e.target.value as 'New' | 'Contacted' | 'Resolved'
                          )
                        }
                        className="px-3 py-2 border border-[#E8C9A0] text-xs text-[#1A1A1A] shrink-0"
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* H. HOTEL SETTINGS */}
          {activeTab === 'settings' && settingsDraft && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-[#E8C9A0] p-6 space-y-4"
            >
              <h2 className="font-serif text-xl text-[#1A1A1A]">Hotel Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    ['hotelName', 'Hotel Name'],
                    ['tagline', 'Tagline'],
                    ['phonePrimary', 'Primary Telephone'],
                    ['phoneSecondary', 'Secondary Telephone'],
                    ['whatsappNumber', 'WhatsApp Number (with country code)'],
                    ['infoEmail', 'General Email'],
                    ['reservationsEmail', 'Reservations Email'],
                    ['address', 'Physical Address'],
                    ['postalAddress', 'Postal Address'],
                    ['plusCode', 'Google Maps Plus Code'],
                    ['checkInTime', 'Check-in Time'],
                    ['checkOutTime', 'Check-out Time'],
                    ['facebookUrl', 'Facebook Link (Optional)'],
                    ['instagramUrl', 'Instagram Link (Optional)'],
                    ['adminPasscode', 'Management Passcode'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-[#555555] mb-1">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={settingsDraft[field]}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, [field]: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#A67C2E]"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#C9A45C] hover:bg-[#A67C2E] text-[#1A1A1A] text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Save Hotel Settings
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Edit Room Modal */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 bg-[#1A1A1A]/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRoom}
            className="bg-white border border-[#A67C2E]/40 max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl text-[#1A1A1A]">Edit {editingRoom.name}</h3>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                aria-label="Close room editor"
              >
                <X className="w-5 h-5 text-[#555555]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#555555] mb-1">
                  Starting Price (GH₵)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingRoom.startingPrice}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, startingPrice: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#555555] mb-1">
                  Room Inventory Count
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingRoom.inventoryCount}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, inventoryCount: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#555555] mb-1">
                Room Description
              </label>
              <textarea
                rows={3}
                value={editingRoom.description}
                onChange={(e) =>
                  setEditingRoom({ ...editingRoom, description: e.target.value })
                }
                className="w-full px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#555555] mb-1">
                Verified Amenities (comma-separated)
              </label>
              <input
                type="text"
                value={editingRoom.amenities.join(', ')}
                onChange={(e) =>
                  setEditingRoom({
                    ...editingRoom,
                    amenities: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 border border-[#E8C9A0] text-sm text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#555555] mb-1">
                Replace Photograph
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const dataUrl = await readImageAsDataUrl(file);
                    setEditingRoom({ ...editingRoom, imageUrl: dataUrl });
                  }
                }}
                className="text-xs text-[#555555]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="px-4 py-2 border border-[#E8C9A0] text-xs text-[#555555] hover:bg-[#F5E6C8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#C9A45C] hover:bg-[#A67C2E] text-[#1A1A1A] text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Save Room
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Reservation Modal */}
      {viewingReservation && (
        <div className="fixed inset-0 z-50 bg-[#1A1A1A]/75 flex items-center justify-center p-4">
          <div className="bg-white border border-[#A67C2E]/40 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl text-[#1A1A1A]">
                Reservation {viewingReservation.reference}
              </h3>
              <button type="button" onClick={() => setViewingReservation(null)}>
                <X className="w-5 h-5 text-[#555555]" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#555555]">Guest</dt>
                <dd className="font-medium text-[#1A1A1A]">{viewingReservation.guestName}</dd>
              </div>
              <div>
                <dt className="text-[#555555]">Phone</dt>
                <dd className="font-medium text-[#1A1A1A] tabular-nums">
                  {viewingReservation.phoneNumber}
                </dd>
              </div>
              <div>
                <dt className="text-[#555555]">Room Category</dt>
                <dd className="font-medium text-[#1A1A1A]">
                  {viewingReservation.roomCategoryName}
                </dd>
              </div>
              <div>
                <dt className="text-[#555555]">Dates</dt>
                <dd className="font-medium text-[#1A1A1A] tabular-nums">
                  {viewingReservation.checkIn} → {viewingReservation.checkOut}
                </dd>
              </div>
              <div>
                <dt className="text-[#555555]">Rooms / Guests</dt>
                <dd className="font-medium text-[#1A1A1A] tabular-nums">
                  {viewingReservation.roomsCount} rooms · {viewingReservation.guestsCount} guests
                </dd>
              </div>
              <div>
                <dt className="text-[#555555]">Estimated Total</dt>
                <dd className="font-semibold text-[#C9A45C] tabular-nums">
                  GH₵{viewingReservation.estimatedTotal.toLocaleString()}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#555555]">Calendar Sync Status</dt>
                <dd className="font-mono text-[#1A1A1A]">
                  {viewingReservation.calendarSyncStatus}
                </dd>
              </div>
              {viewingReservation.specialRequest && (
                <div className="col-span-2">
                  <dt className="text-[#555555]">Special Request</dt>
                  <dd className="text-[#1A1A1A]">{viewingReservation.specialRequest}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Dialog for Mutating / Destructive Calendar Operations */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1A1A]/75 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#A67C2E]/40 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#C9A45C] shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-serif text-lg text-[#1A1A1A]">{confirmDialog.title}</h3>
                <p className="text-xs text-[#555555] leading-relaxed">
                  {confirmDialog.description}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 border border-[#E8C9A0] text-xs font-medium text-[#555555] hover:bg-[#F5E6C8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDialog.onConfirm()}
                className="px-5 py-2 bg-[#1A2E4A] text-white text-xs font-semibold uppercase tracking-wider hover:opacity-90"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
