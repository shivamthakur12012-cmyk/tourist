import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  PackageCheck,
  PlusCircle,
  CalendarDays,
  Navigation,
  Map as MapIcon,
  UserCheck,
  Car,
  Building2,
  CreditCard,
  FileText,
  Bell,
  MessageSquareWarning,
  ShieldAlert,
  Star,
  Settings,
  PhoneCall,
  Send,
  Upload,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import InteractiveTourMap from '../components/InteractiveTourMap';
import EmergencySOSPanel from '../components/EmergencySOSPanel';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'My Bookings', icon: Briefcase },
  { id: 'services', label: 'My Services', icon: PackageCheck },
  { id: 'addons', label: 'Optional Add-ons', icon: PlusCircle },
  { id: 'itinerary', label: 'My Itinerary', icon: CalendarDays },
  { id: 'tracking', label: 'Live Trip Tracking', icon: Navigation },
  { id: 'map', label: 'Interactive Map', icon: MapIcon },
  { id: 'guide', label: 'Guide Details', icon: UserCheck },
  { id: 'driver', label: 'Driver Details', icon: Car },
  { id: 'hotel', label: 'Hotel Details', icon: Building2 },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'complaints', label: 'Help & Complaints', icon: MessageSquareWarning },
  { id: 'sos', label: 'Emergency SOS', icon: ShieldAlert },
  { id: 'reviews', label: 'Reviews & Feedback', icon: Star },
  { id: 'profile', label: 'Profile Settings', icon: Settings },
];

const PROGRESS_STAGES = [
  { key: 'confirmed', label: 'Booking Confirmed' },
  { key: 'paid', label: 'Payment Completed' },
  { key: 'services_assigned', label: 'Services Assigned' },
  { key: 'pickup_scheduled', label: 'Arrival Pickup Scheduled' },
  { key: 'hotel_transfer', label: 'Hotel Transfer' },
  { key: 'tour_in_progress', label: 'Tour in Progress' },
  { key: 'final_departure', label: 'Final Departure' },
  { key: 'completed', label: 'Booking Completed' },
];

function computeStageIndex(booking) {
  if (!booking) return -1;
  const statusMap = {
    pending_payment: -1,
    confirmed: 1,
    services_assigned: 2,
    pickup_scheduled: 3,
    hotel_transfer: 4,
    tour_in_progress: 5,
    final_departure: 6,
    completed: 7,
  };
  return statusMap[booking.bookingStatus] ?? (booking.paymentStatus === 'paid' ? 1 : 0);
}

export default function TouristDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, roleProfile, socket, refreshMe } = useAuth();
  const { addToast } = useToast();

  const [tab, setTab] = useState(searchParams.get('tab') || 'overview');
  const [bookings, setBookings] = useState([]);
  const [selectedCode, setSelectedCode] = useState(searchParams.get('booking') || '');
  const [hub, setHub] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [complaints, setComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [complaintMessages, setComplaintMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [incidents, setIncidents] = useState([]);
  const [availableAddons, setAvailableAddons] = useState([]);
  const [loading, setLoading] = useState(true);

  // Complaint form
  const [cmpForm, setCmpForm] = useState({
    category: 'driver',
    subject: '',
    description: '',
    priority: 'medium',
    evidence: [],
  });

  // Review form
  const [revForm, setRevForm] = useState({
    targetType: 'overall',
    rating: 5,
    title: '',
    comment: '',
  });

  // Profile form
  const [profForm, setProfForm] = useState({
    fullName: '',
    countryOfResidence: '',
    nationality: '',
    callingCode: '+1',
    phone: '',
    preferredLanguage: 'English',
    passportNumber: '',
  });

  const loadBookingsAndMeta = useCallback(async () => {
    try {
      const [bRes, nRes, cRes, eRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/admin/notifications'),
        api.get('/complaints'),
        api.get('/emergency'),
      ]);
      const list = bRes.data.bookings || [];
      setBookings(list);
      setNotifications(nRes.data.notifications || []);
      setUnreadCount(nRes.data.unreadCount || 0);
      setComplaints(cRes.data.complaints || []);
      setIncidents(eRes.data.incidents || []);

      if (!selectedCode && list.length > 0) {
        setSelectedCode(list[0].bookingCode);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Error loading dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedCode, addToast]);

  const loadBookingHub = useCallback(async (code) => {
    if (!code) return;
    try {
      const { data } = await api.get(`/bookings/${code}`);
      setHub(data);
      const addonsRes = await api.get(
        `/services/addons/list?serviceCode=${data.booking.serviceCode}`
      );
      setAvailableAddons(addonsRes.data.addons || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load Booking ID details', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    loadBookingsAndMeta();
  }, [loadBookingsAndMeta]);

  useEffect(() => {
    if (selectedCode) loadBookingHub(selectedCode);
  }, [selectedCode, loadBookingHub]);

  useEffect(() => {
    if (user || roleProfile) {
      setProfForm({
        fullName: roleProfile?.fullName || user?.fullName || '',
        countryOfResidence: roleProfile?.countryOfResidence || '',
        nationality: roleProfile?.nationality || '',
        callingCode: roleProfile?.callingCode || user?.callingCode || '+1',
        phone: roleProfile?.phone || user?.phone || '',
        preferredLanguage: roleProfile?.preferredLanguage || 'English',
        passportNumber: '',
      });
    }
  }, [user, roleProfile]);

  // Real-time Socket.IO room subscriptions
  useEffect(() => {
    if (!socket || !hub?.booking?._id) return;
    socket.emit('join:booking', hub.booking._id);

    const onLocUpdate = (payload) => {
      if (String(payload.bookingId) !== String(hub.booking._id)) return;
      setHub((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          trips: prev.trips.map((t) =>
            String(t._id) === String(payload.tripId)
              ? {
                  ...t,
                  locationSharingActive: true,
                  currentLocation: payload.currentLocation,
                  distanceRemainingKm: payload.distanceRemainingKm,
                  etaMinutes: payload.etaMinutes,
                }
              : t
          ),
        };
      });
    };

    const onBookingRefresh = () => loadBookingHub(hub.booking.bookingCode);
    const onNotification = (n) => {
      setNotifications((prev) => [n, ...prev]);
      setUnreadCount((c) => c + 1);
      addToast(n.title, 'info');
    };

    socket.on('driver:location-update', onLocUpdate);
    socket.on('booking:updated', onBookingRefresh);
    socket.on('booking:confirmed', onBookingRefresh);
    socket.on('service:status-updated', onBookingRefresh);
    socket.on('destination:visited', onBookingRefresh);
    socket.on('trip:started', onBookingRefresh);
    socket.on('trip:completed', onBookingRefresh);
    socket.on('notification:new', onNotification);

    return () => {
      socket.off('driver:location-update', onLocUpdate);
      socket.off('booking:updated', onBookingRefresh);
      socket.off('booking:confirmed', onBookingRefresh);
      socket.off('service:status-updated', onBookingRefresh);
      socket.off('destination:visited', onBookingRefresh);
      socket.off('trip:started', onBookingRefresh);
      socket.off('trip:completed', onBookingRefresh);
      socket.off('notification:new', onNotification);
    };
  }, [socket, hub?.booking?._id, hub?.booking?.bookingCode, loadBookingHub, addToast]);

  const handleUploadEvidence = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('files', f));
    try {
      const { data } = await api.post('/uploads', fd);
      setCmpForm((prev) => ({
        ...prev,
        evidence: [...prev.evidence, ...data.files.map((f) => f.url)],
      }));
      addToast('Evidence uploaded.', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Upload failed', 'error');
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/complaints', {
        ...cmpForm,
        bookingId: hub?.booking?._id || null,
      });
      setComplaints((prev) => [data.complaint, ...prev]);
      setCmpForm({ category: 'driver', subject: '', description: '', priority: 'medium', evidence: [] });
      addToast(
        data.emergencyIncident
          ? `Critical safety complaint ${data.complaint.complaintCode} immediately escalated to Emergency Support!`
          : `Complaint ${data.complaint.complaintCode} submitted.`,
        data.emergencyIncident ? 'error' : 'success'
      );
      if (data.emergencyIncident) setIncidents((prev) => [data.emergencyIncident, ...prev]);
    } catch (err) {
      addToast(err.response?.data?.message || 'Complaint submission failed', 'error');
    }
  };

  const openComplaintChat = async (c) => {
    try {
      const { data } = await api.get(`/complaints/${c._id}`);
      setSelectedComplaint(data.complaint);
      setComplaintMessages(data.messages || []);
      if (socket) socket.emit('join:complaint', c._id);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to open chat', 'error');
    }
  };

  useEffect(() => {
    if (!socket || !selectedComplaint) return;
    const onMsg = (msg) => {
      if (String(msg.complaintId) === String(selectedComplaint._id)) {
        setComplaintMessages((prev) => [...prev, msg]);
      }
    };
    socket.on('complaint:message', onMsg);
    return () => socket.off('complaint:message', onMsg);
  }, [socket, selectedComplaint]);

  const sendComplaintMessage = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !selectedComplaint) return;
    try {
      const { data } = await api.post(`/complaints/${selectedComplaint._id}/messages`, {
        message: chatText,
      });
      setComplaintMessages((prev) => [...prev, data.message]);
      setChatText('');
    } catch (err) {
      addToast(err.response?.data?.message || 'Message failed', 'error');
    }
  };

  const requestPostAddon = async (addonId) => {
    if (!hub?.booking?._id) return;
    try {
      await api.post(`/bookings/${hub.booking._id}/addons/request`, { addonId, quantity: 1 });
      addToast('Add-on added to your booking upgrade list. Proceed to pay when ready.', 'success');
      loadBookingHub(hub.booking.bookingCode);
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not request add-on', 'error');
    }
  };

  const approveAndPayAddon = async (bookingAddon) => {
    try {
      await api.patch(`/bookings/${hub.booking._id}/addons/${bookingAddon._id}/approve`, {
        decision: 'approved',
      });
      const { data: initRes } = await api.post('/payments/initiate', {
        bookingId: hub.booking._id,
        paymentType: 'addon_upgrade',
        addonIds: [bookingAddon._id],
        idempotencyKey: `addon-${bookingAddon._id}-${Date.now()}`,
      });
      await api.post('/payments/verify', { paymentId: initRes.payment._id });
      addToast(`Add-on "${bookingAddon.addonNameSnapshot}" paid and confirmed!`, 'success');
      loadBookingHub(hub.booking.bookingCode);
    } catch (err) {
      addToast(err.response?.data?.message || 'Add-on payment failed', 'error');
    }
  };

  const payPendingInitialBooking = async () => {
    if (!hub?.booking) return;
    try {
      const { data: initRes } = await api.post('/payments/initiate', {
        bookingId: hub.booking._id,
        paymentType: 'initial_booking',
        idempotencyKey: `init-${hub.booking._id}-${Date.now()}`,
      });
      await api.post('/payments/verify', { paymentId: initRes.payment._id });
      addToast('Payment verified and booking confirmed!', 'success');
      loadBookingHub(hub.booking.bookingCode);
    } catch (err) {
      addToast(err.response?.data?.message || 'Payment failed', 'error');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!hub?.booking) return;
    let targetId = null;
    if (revForm.targetType === 'guide') targetId = hub.booking.guideId?._id;
    if (revForm.targetType === 'driver') targetId = hub.booking.driverId?._id;
    if (revForm.targetType === 'hotel') targetId = hub.booking.hotelId?._id;
    if (revForm.targetType === 'service') targetId = hub.booking.serviceId;
    try {
      await api.post('/catalog/reviews', {
        bookingId: hub.booking._id,
        ...revForm,
        targetId,
      });
      addToast('Verified review submitted! Thank you.', 'success');
      setRevForm({ targetType: 'overall', rating: 5, title: '', comment: '' });
      loadBookingHub(hub.booking.bookingCode);
    } catch (err) {
      addToast(err.response?.data?.message || 'Review failed', 'error');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profForm);
      await refreshMe();
      setProfForm((p) => ({ ...p, passportNumber: '' }));
      addToast('Profile updated securely.', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const booking = hub?.booking;
  const activeTrip = hub?.trips?.find((t) => t.status === 'in_progress') || hub?.trips?.[0] || null;
  const stageIdx = computeStageIndex(booking);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Persistent Top Bar with Booking ID Selector & SOS */}
      <div className="bg-[#0B1D3A] text-[#FAF8F5] rounded-2xl p-4 sm:p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div>
          <span className="text-[11px] uppercase tracking-widest text-[#C59B43] font-bold">
            International Tourist Portal
          </span>
          <h1 className="font-serif text-2xl font-bold mt-0.5">Welcome, {user?.fullName}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {bookings.length > 0 && (
            <select
              value={selectedCode}
              onChange={(e) => {
                setSelectedCode(e.target.value);
                setSearchParams({ booking: e.target.value, tab });
              }}
              className="rounded-xl bg-[#152E56] border border-[#C59B43]/40 text-sm px-3.5 py-2 text-white font-mono"
            >
              {bookings.map((b) => (
                <option key={b._id} value={b.bookingCode}>
                  {b.bookingCode} ({b.serviceSnapshot?.name})
                </option>
              ))}
            </select>
          )}
          <a
            href="tel:112"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow"
          >
            <PhoneCall className="w-4 h-4" /> Call Police 112
          </a>
          <button
            onClick={() => setTab('sos')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-red-700 text-xs font-bold"
          >
            <ShieldAlert className="w-4 h-4" /> SOS Panel
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E2D6C3] p-3 shadow-sm">
          <div className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition text-left ${
                    active
                      ? 'bg-[#0B1D3A] text-[#FAF8F5]'
                      : t.id === 'sos'
                      ? 'text-red-700 hover:bg-red-50'
                      : 'text-slate-700 hover:bg-[#EFE8DC]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C59B43]' : ''}`} />
                  <span className="flex-1">{t.label}</span>
                  {t.id === 'notifications' && unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#C59B43] text-[#0B1D3A] text-[10px] font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Panel */}
        <main className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="h-64 rounded-2xl bg-[#EFE8DC] animate-pulse" />
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  {!booking ? (
                    <div className="bg-white rounded-2xl border border-[#E2D6C3] p-8 text-center space-y-4">
                      <h2 className="font-serif text-2xl font-bold text-[#0B1D3A]">
                        No Active Bookings Yet
                      </h2>
                      <p className="text-sm text-slate-600">
                        Configure one of our three official services to get your central Booking ID.
                      </p>
                      <Link
                        to="/plan-your-trip"
                        className="inline-block px-6 py-3 rounded-xl bg-[#0B1D3A] text-white text-sm font-semibold"
                      >
                        Plan Your Trip
                      </Link>
                    </div>
                  ) : (
                    <>
                      {/* 8-Stage Progress Bar */}
                      <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                          <div>
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#EFE8DC] text-[#0B1D3A]">
                              {booking.bookingCode}
                            </span>
                            <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mt-2">
                              {booking.serviceSnapshot?.name}
                            </h2>
                          </div>
                          {booking.paymentStatus !== 'paid' && (
                            <button
                              onClick={payPendingInitialBooking}
                              className="px-4 py-2 rounded-xl bg-[#C59B43] text-[#0B1D3A] font-bold text-xs"
                            >
                              Complete Payment (${booking.pricing?.finalAmount})
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                          {PROGRESS_STAGES.map((st, idx) => {
                            const done = idx <= stageIdx;
                            return (
                              <div
                                key={st.key}
                                className={`p-2.5 rounded-xl border text-xs font-medium ${
                                  done
                                    ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                                    : 'bg-[#FAF8F5] text-slate-500 border-[#E2D6C3]'
                                }`}
                              >
                                <span className="text-[10px] opacity-75 block">Step {idx + 1}</span>
                                {st.label}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5">
                          <p className="text-xs text-slate-500">Assigned Guide</p>
                          <p className="font-serif font-bold text-lg text-[#0B1D3A] mt-1">
                            {booking.guideId?.name || 'Pending Assignment'}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            {booking.guideId ? booking.guideId.languages.join(', ') : 'Concierge matching'}
                          </p>
                        </div>
                        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5">
                          <p className="text-xs text-slate-500">Assigned Driver &amp; Vehicle</p>
                          <p className="font-serif font-bold text-lg text-[#0B1D3A] mt-1">
                            {booking.driverId?.name || 'Pending Assignment'}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            {booking.vehicleId
                              ? `${booking.vehicleId.name} (${booking.vehicleId.registrationNumber})`
                              : 'Private AC vehicle pending'}
                          </p>
                        </div>
                        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5">
                          <p className="text-xs text-slate-500">Service Delivery Status</p>
                          <p className="font-serif font-bold text-lg text-[#0B1D3A] mt-1 capitalize">
                            {(hub.bookingService?.deliveryStatus || 'not_scheduled').replace('_', ' ')}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            Payment: <strong className="uppercase">{booking.paymentStatus}</strong>
                          </p>
                        </div>
                      </div>

                      <InteractiveTourMap
                        itinerary={hub.itinerary}
                        activeTrip={activeTrip}
                        hotel={booking.hotelId}
                        heightClass="h-80"
                      />
                    </>
                  )}
                </div>
              )}

              {/* 2. MY BOOKINGS */}
              {tab === 'bookings' && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">My Bookings</h2>
                    <Link
                      to="/plan-your-trip"
                      className="px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold"
                    >
                      + New Booking
                    </Link>
                  </div>
                  {bookings.map((b) => (
                    <div
                      key={b._id}
                      onClick={() => {
                        setSelectedCode(b.bookingCode);
                        setTab('overview');
                      }}
                      className="p-4 rounded-xl border border-[#E2D6C3] hover:border-[#C59B43] cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-mono text-xs font-bold text-[#C59B43]">
                          {b.bookingCode}
                        </span>
                        <h3 className="font-serif font-bold text-base text-[#0B1D3A]">
                          {b.serviceSnapshot?.name}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {new Date(b.travelStartDate).toLocaleDateString()} –{' '}
                          {new Date(b.travelEndDate).toLocaleDateString()} •{' '}
                          {(b.destinations || []).join(', ')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm">${b.pricing?.finalAmount}</p>
                        <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded bg-[#EFE8DC]">
                          {b.bookingStatus.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 3. MY SERVICES & TRIP PROGRESS */}
              {tab === 'services' && hub && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-6">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    My Services &amp; Trip Progress
                  </h2>
                  {hub.bookingService && (
                    <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] space-y-4">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-lg font-bold text-[#0B1D3A]">
                            {hub.bookingService.serviceNameSnapshot}
                          </h3>
                          <p className="text-xs text-slate-600">
                            Assigned Coordinator:{' '}
                            {hub.bookingService.assignedEmployeeId?.fullName || 'Operations Team'}
                          </p>
                        </div>
                        <div className="flex gap-2 items-center">
                          <span className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-900 font-semibold capitalize">
                            Delivery: {hub.bookingService.deliveryStatus.replace('_', ' ')}
                          </span>
                          <span className="text-xs px-3 py-1 rounded-full bg-green-100 text-green-900 font-semibold capitalize">
                            Payment: {hub.bookingService.paymentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(hub.bookingService.checklistItems || []).map((item) => (
                          <div
                            key={item.key}
                            className="p-2.5 rounded-lg bg-white border border-[#E2D6C3] flex items-center justify-between text-xs"
                          >
                            <span>{item.label}</span>
                            <span
                              className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded ${
                                item.status === 'completed'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="font-serif text-base font-bold text-[#0B1D3A] mb-3">
                      Selected Add-on Delivery Status
                    </h3>
                    {hub.bookingAddons?.length === 0 ? (
                      <p className="text-xs text-slate-500">No optional add-ons on this booking.</p>
                    ) : (
                      <div className="space-y-2">
                        {hub.bookingAddons.map((ba) => (
                          <div
                            key={ba._id}
                            className="p-3.5 rounded-xl border border-[#E2D6C3] flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <p className="font-bold text-[#0B1D3A]">{ba.addonNameSnapshot}</p>
                              <p className="text-slate-500">
                                Qty: {ba.quantity * ba.multiplier} • ${ba.finalAmount}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1 rounded-full bg-[#EFE8DC] font-semibold capitalize">
                                Fulfillment: {ba.fulfillmentStatus.replace('_', ' ')}
                              </span>
                              {ba.paymentStatus !== 'paid' && !ba.isComplimentary && (
                                <button
                                  onClick={() => approveAndPayAddon(ba)}
                                  className="px-3 py-1 rounded-lg bg-[#0B1D3A] text-white font-semibold"
                                >
                                  Approve &amp; Pay (${ba.finalAmount})
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. OPTIONAL ADD-ONS POST-BOOKING */}
              {tab === 'addons' && hub && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    Request Additional Services for {booking?.bookingCode}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {availableAddons.map((a) => (
                      <div
                        key={a._id}
                        className="p-4 rounded-xl border border-[#E2D6C3] flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex justify-between">
                            <h3 className="font-serif font-bold text-base text-[#0B1D3A]">
                              {a.name}
                            </h3>
                            <span className="font-bold text-sm">${a.price}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                        </div>
                        <button
                          onClick={() => requestPostAddon(a._id)}
                          className="py-2 rounded-lg bg-[#EFE8DC] hover:bg-[#0B1D3A] hover:text-white text-xs font-bold transition"
                        >
                          Request Add-on
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. MY ITINERARY */}
              {tab === 'itinerary' && hub && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-5">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    Day-Wise Itinerary ({booking?.bookingCode})
                  </h2>
                  {(hub.itinerary?.days || []).map((day) => (
                    <div key={day.dayNumber} className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3]">
                      <div className="flex flex-wrap justify-between gap-2 mb-3">
                        <h3 className="font-serif font-bold text-base text-[#0B1D3A]">
                          {day.title}
                        </h3>
                        <span className="text-xs text-slate-500">
                          {new Date(day.date).toLocaleDateString()} • Start {day.startTime}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mb-3">
                        Pickup: {day.hotelPickup} → Return: {day.returnHotel}
                      </p>
                      <div className="space-y-2">
                        {(day.stops || []).map((st) => (
                          <div
                            key={st._id}
                            className="p-3 rounded-lg bg-white border border-[#E2D6C3] flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[#0B1D3A]">{st.name}</span>
                              <span className="text-slate-500 ml-2">({st.plannedTime})</span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                                st.status === 'visited'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {st.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 6. LIVE TRIP TRACKING */}
              {tab === 'tracking' && hub && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6">
                    <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mb-4">
                      Live Cab &amp; Transfer Tracking
                    </h2>
                    {!activeTrip ? (
                      <p className="text-sm text-slate-600">
                        No transfer trips scheduled yet for this booking.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] space-y-2">
                          <p className="text-xs font-bold uppercase text-[#C59B43]">
                            {activeTrip.tripType.replace('_', ' ')} • {activeTrip.status.replace('_', ' ')}
                          </p>
                          <p className="font-semibold">
                            Driver: {activeTrip.driverId?.name} ({activeTrip.driverId?.phone})
                          </p>
                          <p className="text-xs text-slate-600">
                            Vehicle: {activeTrip.vehicleId?.name} •{' '}
                            {activeTrip.vehicleId?.registrationNumber}
                          </p>
                          <p className="text-xs">
                            <strong>Pickup:</strong> {activeTrip.pickupLocation?.name}
                          </p>
                          <p className="text-xs">
                            <strong>Destination:</strong> {activeTrip.dropLocation?.name}
                          </p>
                        </div>
                        <div className="p-4 rounded-xl bg-[#0B1D3A] text-white space-y-2 flex flex-col justify-center">
                          <p className="text-xs text-[#C59B43] uppercase font-bold">
                            Live Telemetry
                          </p>
                          {activeTrip.locationSharingActive ? (
                            <>
                              <p className="text-2xl font-serif font-bold">
                                ETA: {activeTrip.etaMinutes ?? '--'} mins
                              </p>
                              <p className="text-xs text-slate-300">
                                Distance Remaining: {activeTrip.distanceRemainingKm ?? '--'} km
                              </p>
                              <p className="text-[11px] text-slate-400">
                                GPS: {activeTrip.currentLocation?.lat?.toFixed(5)},{' '}
                                {activeTrip.currentLocation?.lng?.toFixed(5)}
                              </p>
                            </>
                          ) : (
                            <p className="text-sm text-slate-300">
                              Driver has not enabled live location sharing yet.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <InteractiveTourMap
                    itinerary={hub.itinerary}
                    activeTrip={activeTrip}
                    hotel={booking?.hotelId}
                  />
                </div>
              )}

              {/* 7. INTERACTIVE MAP */}
              {tab === 'map' && hub && (
                <InteractiveTourMap
                  itinerary={hub.itinerary}
                  activeTrip={activeTrip}
                  hotel={booking?.hotelId}
                  heightClass="h-[520px]"
                />
              )}

              {/* 8. GUIDE DETAILS */}
              {tab === 'guide' && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mb-4">
                    Assigned Professional Guide
                  </h2>
                  {booking?.guideId ? (
                    <div className="flex flex-col sm:flex-row gap-5 items-start">
                      <img
                        src={booking.guideId.profilePhoto}
                        alt={booking.guideId.name}
                        className="w-24 h-24 rounded-2xl object-cover"
                      />
                      <div className="space-y-2 text-sm">
                        <h3 className="font-serif text-xl font-bold">{booking.guideId.name}</h3>
                        <p className="text-slate-600">{booking.guideId.bio}</p>
                        <p>
                          <strong>Languages:</strong> {(booking.guideId.languages || []).join(', ')}
                        </p>
                        <p>
                          <strong>License:</strong> {booking.guideId.licenseNumber}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600">
                      Guide assignment is in progress by our operations desk.
                    </p>
                  )}
                </div>
              )}

              {/* 9. DRIVER DETAILS */}
              {tab === 'driver' && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mb-4">
                    Assigned Driver &amp; Vehicle
                  </h2>
                  {booking?.driverId ? (
                    <div className="space-y-3 text-sm">
                      <p>
                        <strong>Driver:</strong> {booking.driverId.name} ({booking.driverId.callingCode}{' '}
                        {booking.driverId.phone})
                      </p>
                      <p>
                        <strong>License Verified:</strong> {booking.driverId.licenseVerificationStatus}
                      </p>
                      {booking.vehicleId && (
                        <p>
                          <strong>Vehicle:</strong> {booking.vehicleId.name} • Reg:{' '}
                          {booking.vehicleId.registrationNumber} • Capacity:{' '}
                          {booking.vehicleId.capacity}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600">Driver assignment pending.</p>
                  )}
                </div>
              )}

              {/* 10. HOTEL DETAILS */}
              {tab === 'hotel' && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mb-4">
                    Hotel Coordination Details
                  </h2>
                  {booking?.hotelId ? (
                    <div className="space-y-2 text-sm">
                      <h3 className="font-serif text-lg font-bold">{booking.hotelId.name}</h3>
                      <p className="text-slate-600">{booking.hotelId.address}</p>
                      <p>
                        <strong>Category:</strong> {booking.hotelId.category.replace('_', ' ')} •{' '}
                        <strong>Confirmation:</strong> {booking.hotelConfirmationStatus}
                      </p>
                      <p>
                        <strong>Check-In:</strong> {booking.hotelId.checkInPolicy} •{' '}
                        <strong>Check-Out:</strong> {booking.hotelId.checkOutPolicy}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600">
                      Hotel partner confirmation is being finalized.
                    </p>
                  )}
                </div>
              )}

              {/* 11. PAYMENTS */}
              {tab === 'payments' && hub && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">Payment History</h2>
                  {(hub.payments || []).map((p) => (
                    <div
                      key={p._id}
                      className="p-4 rounded-xl border border-[#E2D6C3] flex justify-between items-center text-sm"
                    >
                      <div>
                        <p className="font-bold">
                          {p.currency} {p.amount} ({p.paymentType.replace('_', ' ')})
                        </p>
                        <p className="text-xs text-slate-500">
                          Gateway: {p.gateway} • Ref: {p.gatewayPaymentId || p.gatewayOrderId}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-green-100 text-green-800 text-xs font-bold uppercase">
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* 12. INVOICES */}
              {tab === 'invoices' && hub && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    Tax Invoices &amp; Snapshots
                  </h2>
                  {(hub.invoices || []).map((inv) => (
                    <div key={inv._id} className="p-5 rounded-xl border border-[#E2D6C3] space-y-3">
                      <div className="flex justify-between items-center border-b border-[#EFE8DC] pb-2">
                        <div>
                          <span className="font-mono font-bold text-sm">{inv.invoiceNumber}</span>
                          <span className="ml-2 text-xs text-slate-500 uppercase">
                            ({inv.invoiceType})
                          </span>
                        </div>
                        <span className="font-bold text-sm">
                          {inv.currency} {inv.totalAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="space-y-1 text-xs">
                        {(inv.lineItems || []).map((li, i) => (
                          <div key={i} className="flex justify-between">
                            <span>
                              {li.label} (x{li.quantity})
                            </span>
                            <span>${li.totalPrice.toFixed(2)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between text-slate-500 pt-1 border-t">
                          <span>Tax</span>
                          <span>${inv.taxAmount.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 13. NOTIFICATIONS */}
              {tab === 'notifications' && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-3">
                  <div className="flex justify-between items-center">
                    <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">Notifications</h2>
                    <button
                      onClick={async () => {
                        await api.patch('/admin/notifications/read-all');
                        setUnreadCount(0);
                        setNotifications((n) => n.map((x) => ({ ...x, isRead: true })));
                      }}
                      className="text-xs font-semibold text-[#C59B43]"
                    >
                      Mark all read
                    </button>
                  </div>
                  {notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-4 rounded-xl border text-sm ${
                        n.isRead ? 'bg-white border-[#E2D6C3]' : 'bg-[#FAF8F5] border-[#C59B43]'
                      }`}
                    >
                      <p className="font-bold text-[#0B1D3A]">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* 14. HELP & COMPLAINTS */}
              {tab === 'complaints' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSubmitComplaint}
                    className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4"
                  >
                    <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                      Help &amp; Complaints ({booking?.bookingCode || 'General'})
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <select
                        value={cmpForm.category}
                        onChange={(e) => setCmpForm({ ...cmpForm, category: e.target.value })}
                        className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                      >
                        <option value="driver">Driver</option>
                        <option value="guide">Guide</option>
                        <option value="hotel">Hotel</option>
                        <option value="payment">Payment</option>
                        <option value="harassment_safety">Harassment or Safety (Auto-Escalates)</option>
                        <option value="lost_belongings">Lost Passport or Belongings</option>
                        <option value="transportation">Transportation</option>
                        <option value="medical">Medical (Auto-Escalates)</option>
                        <option value="other">Other</option>
                      </select>
                      <select
                        value={cmpForm.priority}
                        onChange={(e) => setCmpForm({ ...cmpForm, priority: e.target.value })}
                        className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                      >
                        <option value="low">Low Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="high">High Priority</option>
                        <option value="critical">Critical Safety Escalation</option>
                      </select>
                    </div>
                    <input
                      required
                      value={cmpForm.subject}
                      onChange={(e) => setCmpForm({ ...cmpForm, subject: e.target.value })}
                      placeholder="Complaint subject"
                      className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    />
                    <textarea
                      required
                      rows={3}
                      value={cmpForm.description}
                      onChange={(e) => setCmpForm({ ...cmpForm, description: e.target.value })}
                      placeholder="Describe the issue..."
                      className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-2 rounded-xl border border-[#E2D6C3]">
                        <Upload className="w-4 h-4 text-[#C59B43]" />
                        Attach Evidence ({cmpForm.evidence.length})
                        <input type="file" multiple className="hidden" onChange={handleUploadEvidence} />
                      </label>
                      <button className="px-5 py-2.5 rounded-xl bg-[#0B1D3A] text-white text-sm font-semibold">
                        Submit Complaint
                      </button>
                    </div>
                  </form>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
                      <h3 className="font-serif font-bold text-base">Complaint History</h3>
                      {complaints.map((c) => (
                        <button
                          key={c._id}
                          onClick={() => openComplaintChat(c)}
                          className="w-full text-left p-3 rounded-xl border border-[#E2D6C3] hover:border-[#C59B43]"
                        >
                          <div className="flex justify-between text-xs">
                            <span className="font-mono font-bold">{c.complaintCode}</span>
                            <span className="uppercase font-semibold">{c.status}</span>
                          </div>
                          <p className="font-semibold text-sm mt-1">{c.subject}</p>
                        </button>
                      ))}
                    </div>

                    <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 flex flex-col h-80">
                      <h3 className="font-serif font-bold text-base mb-2">
                        {selectedComplaint
                          ? `Live Chat: ${selectedComplaint.complaintCode}`
                          : 'Select a complaint to chat with Support'}
                      </h3>
                      <div className="flex-1 overflow-y-auto space-y-2 mb-3">
                        {complaintMessages.map((m) => (
                          <div key={m._id} className="p-2.5 rounded-xl bg-[#FAF8F5] text-xs">
                            <span className="font-bold">{m.senderName} ({m.senderRole}): </span>
                            {m.message}
                          </div>
                        ))}
                      </div>
                      {selectedComplaint && (
                        <form onSubmit={sendComplaintMessage} className="flex gap-2">
                          <input
                            value={chatText}
                            onChange={(e) => setChatText(e.target.value)}
                            placeholder="Write message..."
                            className="flex-1 rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
                          />
                          <button className="px-3 py-2 rounded-xl bg-[#0B1D3A] text-white">
                            <Send className="w-4 h-4" />
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 15. EMERGENCY SOS */}
              {tab === 'sos' && (
                <EmergencySOSPanel
                  bookings={bookings}
                  activeIncidents={incidents}
                  onIncidentCreated={(inc) =>
                    setIncidents((prev) => [inc, ...prev.filter((x) => x._id !== inc._id)])
                  }
                />
              )}

              {/* 16. REVIEWS */}
              {tab === 'reviews' && booking && (
                <form
                  onSubmit={submitReview}
                  className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4"
                >
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    Leave Verified Review ({booking.bookingCode})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <select
                      value={revForm.targetType}
                      onChange={(e) => setRevForm({ ...revForm, targetType: e.target.value })}
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    >
                      <option value="overall">Overall Experience</option>
                      <option value="service">Main Service</option>
                      {booking.guideId && <option value="guide">Assigned Guide</option>}
                      {booking.driverId && <option value="driver">Assigned Driver</option>}
                      {booking.hotelId && <option value="hotel">Hotel</option>}
                    </select>
                    <select
                      value={revForm.rating}
                      onChange={(e) => setRevForm({ ...revForm, rating: Number(e.target.value) })}
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    value={revForm.title}
                    onChange={(e) => setRevForm({ ...revForm, title: e.target.value })}
                    placeholder="Headline"
                    className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={revForm.comment}
                    onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })}
                    placeholder="Share your feedback..."
                    className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                  />
                  <button className="px-5 py-2.5 rounded-xl bg-[#0B1D3A] text-white text-sm font-semibold">
                    Submit Verified Review
                  </button>
                </form>
              )}

              {/* 17. PROFILE SETTINGS */}
              {tab === 'profile' && (
                <form
                  onSubmit={saveProfile}
                  className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4"
                >
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    Profile &amp; Security Settings
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      value={profForm.fullName}
                      onChange={(e) => setProfForm({ ...profForm, fullName: e.target.value })}
                      placeholder="Full Name"
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    />
                    <input
                      value={profForm.countryOfResidence}
                      onChange={(e) =>
                        setProfForm({ ...profForm, countryOfResidence: e.target.value })
                      }
                      placeholder="Country of Residence"
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    />
                    <input
                      value={profForm.nationality}
                      onChange={(e) => setProfForm({ ...profForm, nationality: e.target.value })}
                      placeholder="Nationality"
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    />
                    <input
                      value={profForm.phone}
                      onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })}
                      placeholder="Phone"
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                    />
                    <input
                      value={profForm.passportNumber}
                      onChange={(e) => setProfForm({ ...profForm, passportNumber: e.target.value })}
                      placeholder={`Passport (Encrypted; Saved: ${roleProfile?.passportLast4 ? `****${roleProfile.passportLast4}` : 'None'})`}
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm sm:col-span-2"
                    />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button className="px-5 py-2.5 rounded-xl bg-[#0B1D3A] text-white text-sm font-semibold">
                      Save Profile
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.post('/auth/logout-all');
                        addToast('All other sessions invalidated.', 'info');
                      }}
                      className="px-4 py-2.5 rounded-xl border border-red-300 text-red-700 text-xs font-semibold"
                    >
                      Invalidate All Sessions
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
