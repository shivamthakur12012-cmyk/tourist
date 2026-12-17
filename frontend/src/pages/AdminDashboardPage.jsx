import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  PackageCheck,
  Sparkles,
  Building2,
  Car,
  CreditCard,
  BarChart3,
  ShieldCheck,
  Users,
  Map as MapIcon,
  MessageSquareWarning,
  ShieldAlert,
  Inbox,
  FileSpreadsheet,
  Download,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import InteractiveTourMap from '../components/InteractiveTourMap';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'leads', label: 'Enquiries & Leads', icon: Inbox },
  { id: 'bookings', label: 'Bookings & Hub', icon: Briefcase },
  { id: 'delivery', label: 'Service Delivery Tracking', icon: PackageCheck },
  { id: 'services', label: '3 Official Services & Add-ons', icon: Sparkles },
  { id: 'operations', label: 'Hotels, Guides & Fleet', icon: Building2 },
  { id: 'live_trips', label: 'Live Trips & Map', icon: Car },
  { id: 'payments', label: 'Payments & Refunds', icon: CreditCard },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'staff', label: 'Staff & Tourists', icon: Users },
  { id: 'audit', label: 'Audit Logs & Settings', icon: ShieldCheck },
];

export default function AdminDashboardPage() {
  const { user, socket } = useAuth();
  const { addToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [selectedHub, setSelectedHub] = useState(null);
  const [deliveryData, setDeliveryData] = useState({ records: [], addons: [] });
  const [deliveryAnalytics, setDeliveryAnalytics] = useState(null);
  const [deliveryFilter, setDeliveryFilter] = useState({ serviceCode: '', deliveryStatus: '', bookingCode: '' });

  const [services, setServices] = useState([]);
  const [addons, setAddons] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [guides, setGuides] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [trips, setTrips] = useState([]);
  const [paymentsData, setPaymentsData] = useState({ payments: [], refunds: [] });
  const [reports, setReports] = useState(null);
  const [staffUsers, setStaffUsers] = useState([]);
  const [tourists, setTourists] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [sheetsStatus, setSheetsStatus] = useState({ configured: false, sheetId: '' });
  const [auditLogs, setAuditLogs] = useState([]);

  // Assignment form for selected booking hub
  const [assignForm, setAssignForm] = useState({
    hotelId: '',
    guideId: '',
    driverId: '',
    vehicleId: '',
  });

  // New Addon form
  const [newAddon, setNewAddon] = useState({
    name: '',
    category: 'sightseeing',
    description: '',
    price: 50,
    pricingUnit: 'per_person',
    applicableServices: ['COMPLETE_TOURIST_PACKAGE'],
  });

  // Schedule Trip form
  const [newTrip, setNewTrip] = useState({
    tripType: 'arrival_pickup',
    pickupName: 'Indira Gandhi International Airport (Terminal 3)',
    pickupLat: 28.5562,
    pickupLng: 77.1,
    dropName: 'JW Marriott Hotel New Delhi Aerocity',
    dropLat: 28.5529,
    dropLng: 77.1213,
  });

  const loadAll = useCallback(async () => {
    try {
      const [
        ovRes,
        bkRes,
        sdRes,
        sdaRes,
        srvRes,
        adRes,
        hRes,
        gRes,
        dRes,
        vRes,
        trRes,
        payRes,
        repRes,
        uRes,
        tRes,
        enqRes,
        audRes,
      ] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/bookings?limit=50'),
        api.get('/service-delivery'),
        api.get('/service-delivery/analytics'),
        api.get('/services?includeInactive=true'),
        api.get('/services/addons/list?includeUnavailable=true'),
        api.get('/catalog/hotels?includeAll=true'),
        api.get('/catalog/guides?includeUnverified=true'),
        api.get('/catalog/drivers'),
        api.get('/catalog/vehicles'),
        api.get('/trips'),
        api.get('/payments'),
        api.get('/admin/reports'),
        api.get('/admin/users'),
        api.get('/admin/tourists'),
        api.get('/catalog/trip-enquiries'),
        api.get('/admin/audit-logs'),
      ]);

      setOverview(ovRes.data);
      setBookings(bkRes.data.bookings || []);
      setDeliveryData({ records: sdRes.data.records || [], addons: sdRes.data.addons || [] });
      setDeliveryAnalytics(sdaRes.data);
      setServices(srvRes.data.services || []);
      setAddons(adRes.data.addons || []);
      setHotels(hRes.data.hotels || []);
      setGuides(gRes.data.guides || []);
      setDrivers(dRes.data.drivers || []);
      setVehicles(vRes.data.vehicles || []);
      setTrips(trRes.data.trips || []);
      setPaymentsData(payRes.data);
      setReports(repRes.data.reports);
      setStaffUsers(uRes.data.users || []);
      setTourists(tRes.data.tourists || []);
      setEnquiries(enqRes.data.enquiries || []);
      setSheetsStatus({
        configured: Boolean(enqRes.data.sheetsConfigured),
        sheetId: enqRes.data.sheetId || '',
      });
      setAuditLogs(audRes.data.logs || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Error loading admin console', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadAll();
    socket.on('booking:created', refresh);
    socket.on('emergency:sos-triggered', () => {
      addToast('Emergency SOS Triggered! Check Emergency Command.', 'error');
      loadAll();
    });
    socket.on('driver:location-update', refresh);
    return () => {
      socket.off('booking:created', refresh);
      socket.off('emergency:sos-triggered');
      socket.off('driver:location-update', refresh);
    };
  }, [socket, loadAll, addToast]);

  const openBookingHub = async (code) => {
    const { data } = await api.get(`/bookings/${code}`);
    setSelectedHub(data);
    setAssignForm({
      hotelId: data.booking.hotelId?._id || '',
      guideId: data.booking.guideId?._id || '',
      driverId: data.booking.driverId?._id || '',
      vehicleId: data.booking.vehicleId?._id || '',
    });
  };

  const assignResources = async (e) => {
    e.preventDefault();
    if (!selectedHub) return;
    try {
      await api.patch(`/bookings/${selectedHub.booking._id}/assign-resources`, {
        hotelId: assignForm.hotelId || null,
        guideId: assignForm.guideId || null,
        driverId: assignForm.driverId || null,
        vehicleId: assignForm.vehicleId || null,
      });
      addToast('Verified resources assigned & tourist notified.', 'success');
      openBookingHub(selectedHub.booking.bookingCode);
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Assignment failed', 'error');
    }
  };

  const updateServicePrice = async (srv, newPrice) => {
    try {
      await api.put(`/services/${srv._id}`, { basePrice: Number(newPrice) });
      addToast(`Updated "${srv.name}" tariff to $${newPrice} (historical bookings untouched).`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const createAddon = async (e) => {
    e.preventDefault();
    try {
      await api.post('/services/addons', {
        ...newAddon,
        price: Number(newAddon.price),
        image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80',
      });
      addToast('Optional add-on created.', 'success');
      setNewAddon({ ...newAddon, name: '', description: '' });
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Create failed', 'error');
    }
  };

  const updateDeliveryStatus = async (recordId, deliveryStatus) => {
    try {
      await api.patch(`/service-delivery/${recordId}/status`, {
        deliveryStatus,
        notes: `Updated by ${user.fullName}`,
      });
      addToast(`Delivery status updated to ${deliveryStatus.replace('_', ' ')}.`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  const assignDeliveryEmployee = async (recordId, assignedEmployeeId) => {
    if (!assignedEmployeeId) return;
    try {
      await api.patch(`/service-delivery/${recordId}/assign`, { assignedEmployeeId });
      addToast('Responsible employee assigned.', 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Assignment failed', 'error');
    }
  };

  const toggleChecklist = async (recordId, key, currentStatus) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    await api.patch(`/service-delivery/${recordId}/checklist`, { key, status: nextStatus });
    loadAll();
  };

  const scheduleTripForBooking = async (e) => {
    e.preventDefault();
    if (!selectedHub?.booking?.driverId || !selectedHub?.booking?.vehicleId) {
      addToast('Assign a verified driver and vehicle first.', 'error');
      return;
    }
    try {
      await api.post('/trips', {
        bookingId: selectedHub.booking._id,
        driverId: selectedHub.booking.driverId._id,
        vehicleId: selectedHub.booking.vehicleId._id,
        tripType: newTrip.tripType,
        pickupLocation: {
          name: newTrip.pickupName,
          lat: Number(newTrip.pickupLat),
          lng: Number(newTrip.pickupLng),
        },
        dropLocation: {
          name: newTrip.dropName,
          lat: Number(newTrip.dropLat),
          lng: Number(newTrip.dropLng),
        },
        scheduledAt: new Date(Date.now() + 3600000).toISOString(),
      });
      addToast('Trip scheduled & driver notified.', 'success');
      openBookingHub(selectedHub.booking.bookingCode);
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to schedule trip', 'error');
    }
  };

  const issueRefund = async (payment) => {
    const reason = window.prompt('Enter refund reason:', 'Customer itinerary adjustment');
    if (!reason) return;
    try {
      await api.post(`/payments/${payment._id}/refund`, { amount: payment.amount, reason });
      addToast('Refund processed and logged.', 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Refund failed', 'error');
    }
  };

  const updateEnquiryStatus = async (enquiryId, status) => {
    try {
      await api.patch(`/catalog/trip-enquiries/${enquiryId}/status`, { status });
      addToast(`Lead status updated to ${status.replace(/_/g, ' ')}.`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update lead status', 'error');
    }
  };

  const retrySheetSync = async (enquiryId) => {
    try {
      const { data } = await api.post(`/catalog/trip-enquiries/${enquiryId}/sync-sheet`);
      if (data.sheetsSync?.synced) {
        addToast('Lead synced to Google Sheet.', 'success');
      } else {
        addToast(
          data.sheetsSync?.reason === 'google_sheets_not_configured'
            ? 'Google Sheets webhook/API is not configured in backend/.env yet.'
            : `Google Sheets sync failed: ${data.sheetsSync?.reason || 'unknown error'}`,
          'error'
        );
      }
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Sheet sync failed', 'error');
    }
  };

  const exportEnquiriesCsv = () => {
    const headers = [
      'Enquiry ID',
      'Full Name',
      'Email',
      'Phone',
      'Country',
      'Service',
      'Route',
      'Start Date',
      'Duration',
      'Budget',
      'Accommodation',
      'Status',
      'Google Sheets Status',
      'Created At',
    ];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = enquiries.map((e) => [
      e.enquiryCode,
      e.contactName,
      e.email,
      `${e.callingCode} ${e.phone}`,
      e.countryOfResidence,
      e.preferredServiceCode,
      `${e.startingCity} -> ${e.endCity}`,
      e.startingDate ? new Date(e.startingDate).toISOString().slice(0, 10) : '',
      e.tripDuration,
      e.budgetPerPerson,
      e.accommodationCategory,
      e.status,
      e.sheetsSyncStatus || 'not_configured',
      e.createdAt ? new Date(e.createdAt).toISOString() : '',
    ]);
    const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `indiacompanion-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredDeliveryRecords = deliveryData.records.filter((r) => {
    if (deliveryFilter.serviceCode && r.serviceCode !== deliveryFilter.serviceCode) return false;
    if (deliveryFilter.deliveryStatus && r.deliveryStatus !== deliveryFilter.deliveryStatus) return false;
    if (
      deliveryFilter.bookingCode &&
      !r.bookingCode.toLowerCase().includes(deliveryFilter.bookingCode.toLowerCase())
    )
      return false;
    return true;
  });

  const kpis = overview?.kpis || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-[#0B1D3A] text-white rounded-2xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4 shadow">
        <div>
          <span className="text-[11px] uppercase tracking-widest text-[#C59B43] font-bold">
            IndiaCompanion Central Operations
          </span>
          <h1 className="font-serif text-2xl font-bold mt-0.5">
            Admin Console ({user?.fullName})
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/support"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#152E56] border border-white/15 text-xs font-semibold"
          >
            <MessageSquareWarning className="w-4 h-4 text-[#C59B43]" />
            Complaints ({kpis.pendingComplaints || 0})
          </Link>
          <Link
            to="/emergency"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
          >
            <ShieldAlert className="w-4 h-4" />
            SOS Alerts ({kpis.criticalEmergencies || 0})
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E2D6C3] p-3 shadow-sm">
          <div className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {ADMIN_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap text-left transition ${
                    active
                      ? 'bg-[#0B1D3A] text-white'
                      : 'text-slate-700 hover:bg-[#EFE8DC]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C59B43]' : ''}`} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  ['Total Tourists', kpis.totalTourists],
                  ['Total Bookings', kpis.totalBookings],
                  ["Today's Arrivals", kpis.todaysArrivals],
                  ['Upcoming Arrivals', kpis.upcomingArrivals],
                  ['Active Tours', kpis.activeTours],
                  ['Active Drivers', kpis.activeDrivers],
                  ['Available Guides', kpis.availableGuides],
                  ['Hotel Bookings', kpis.hotelBookings],
                  ['Pending Assignments', kpis.pendingAssignments],
                  ['Services In Progress', kpis.servicesInProgress],
                  ['Services Delivered', kpis.servicesDelivered],
                  ['Pending Complaints', kpis.pendingComplaints],
                  ['Critical Emergencies', kpis.criticalEmergencies],
                  ['Revenue (USD)', `$${(kpis.revenue || 0).toFixed(2)}`],
                  ['Pending Payments', kpis.pendingPayments],
                  ['Refunds (USD)', `$${(kpis.refunds || 0).toFixed(2)}`],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="bg-white rounded-2xl border border-[#E2D6C3] p-4 shadow-sm"
                  >
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">{label}</p>
                    <p className="font-serif text-2xl font-bold text-[#0B1D3A] mt-1">{val ?? 0}</p>
                  </div>
                ))}
              </div>

              {overview?.integrations && (
                <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5">
                  <h2 className="font-serif font-bold text-base text-[#0B1D3A] mb-3">
                    Third-Party Integration Status (From Environment Config)
                  </h2>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {Object.entries(overview.integrations).map(([k, v]) => (
                      <span
                        key={k}
                        className={`px-3 py-1 rounded-full font-semibold ${
                          v ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {k}: {v ? 'Configured' : 'Not Configured'}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ENQUIRIES & LEADS */}
          {tab === 'leads' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    Trip Enquiries &amp; Tourist Leads ({enquiries.length})
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#C59B43]" />
                    Google Sheets Live Sync:{' '}
                    {sheetsStatus.configured ? (
                      <span className="text-emerald-700 font-semibold">
                        Configured {sheetsStatus.sheetId ? `(${sheetsStatus.sheetId})` : '(Webhook)'}
                      </span>
                    ) : (
                      <span className="text-amber-700 font-semibold">
                        Not configured — set GOOGLE_SHEETS_WEBHOOK_URL or Service Account credentials in backend/.env
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportEnquiriesCsv}
                  disabled={enquiries.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold hover:bg-[#152E56] disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" /> Export Leads CSV
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
                {enquiries.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No trip enquiries submitted yet in this database session.
                  </p>
                ) : (
                  enquiries.map((eq) => (
                    <div
                      key={eq._id}
                      className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#0B1D3A]">
                            {eq.enquiryCode}
                          </span>
                          <span className="font-bold text-slate-900">{eq.contactName}</span>
                          <span className="text-slate-600">
                            ({eq.email} • {eq.callingCode} {eq.phone})
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#EFE8DC] text-[#0B1D3A] font-semibold">
                            {eq.countryOfResidence}
                          </span>
                        </div>
                        <p className="text-slate-600">
                          {eq.startingCity} → {eq.endCity} • {eq.tripDuration} •{' '}
                          {eq.budgetPerPerson} • {eq.accommodationCategory}
                        </p>
                        {eq.specialRequirements && (
                          <p className="text-slate-500 italic">Notes: {eq.specialRequirements}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-1 rounded text-[11px] font-semibold ${
                            eq.sheetsSyncStatus === 'synced'
                              ? 'bg-emerald-100 text-emerald-800'
                              : eq.sheetsSyncStatus === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                          title={eq.sheetsSyncError || ''}
                        >
                          Sheet: {eq.sheetsSyncStatus || 'not_configured'}
                        </span>
                        <button
                          type="button"
                          onClick={() => retrySheetSync(eq._id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2D6C3] bg-white hover:bg-[#EFE8DC] font-semibold"
                        >
                          <RefreshCw className="w-3 h-3" /> Sync
                        </button>
                        <select
                          value={eq.status}
                          onChange={(ev) => updateEnquiryStatus(eq._id, ev.target.value)}
                          className="px-2.5 py-1 rounded-lg border border-[#E2D6C3] bg-white font-semibold"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="converted_to_booking">Converted</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* BOOKINGS & CENTRAL HUB */}
          {tab === 'bookings' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 overflow-x-auto">
                <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mb-4">
                  All Bookings (Central Booking ID)
                </h2>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EFE8DC] text-slate-500 uppercase">
                    <tr>
                      <th className="py-2 pr-3">Booking ID</th>
                      <th className="py-2 pr-3">Tourist</th>
                      <th className="py-2 pr-3">Official Service</th>
                      <th className="py-2 pr-3">Amount</th>
                      <th className="py-2 pr-3">Payment</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC]">
                    {bookings.map((b) => (
                      <tr key={b._id}>
                        <td className="py-3 pr-3 font-mono font-bold text-[#0B1D3A]">
                          {b.bookingCode}
                        </td>
                        <td className="py-3 pr-3">
                          {b.touristId?.fullName} ({b.touristId?.nationality})
                        </td>
                        <td className="py-3 pr-3">{b.serviceSnapshot?.name}</td>
                        <td className="py-3 pr-3 font-bold">${b.pricing?.finalAmount}</td>
                        <td className="py-3 pr-3 uppercase font-semibold">{b.paymentStatus}</td>
                        <td className="py-3 pr-3 uppercase">{b.bookingStatus.replace(/_/g, ' ')}</td>
                        <td className="py-3">
                          <button
                            onClick={() => openBookingHub(b.bookingCode)}
                            className="px-3 py-1 rounded-lg bg-[#0B1D3A] text-white font-semibold"
                          >
                            Inspect Hub
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedHub && (
                <div className="bg-white rounded-2xl border-2 border-[#C59B43] p-6 space-y-5">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#EFE8DC] pb-3">
                    <div>
                      <span className="font-mono text-xs font-bold bg-[#0B1D3A] text-[#C59B43] px-2.5 py-1 rounded">
                        {selectedHub.booking.bookingCode}
                      </span>
                      <h3 className="font-serif text-xl font-bold text-[#0B1D3A] mt-1">
                        {selectedHub.booking.touristId?.fullName} —{' '}
                        {selectedHub.booking.serviceSnapshot?.name}
                      </h3>
                    </div>
                    <select
                      value={selectedHub.booking.bookingStatus}
                      onChange={async (e) => {
                        await api.patch(`/bookings/${selectedHub.booking._id}/status`, {
                          bookingStatus: e.target.value,
                        });
                        openBookingHub(selectedHub.booking.bookingCode);
                        loadAll();
                      }}
                      className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs font-bold"
                    >
                      {[
                        'pending_payment',
                        'confirmed',
                        'services_assigned',
                        'pickup_scheduled',
                        'hotel_transfer',
                        'tour_in_progress',
                        'final_departure',
                        'completed',
                        'cancelled',
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Resource Assignment */}
                  <form onSubmit={assignResources} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Verified Hotel
                      </label>
                      <select
                        value={assignForm.hotelId}
                        onChange={(e) => setAssignForm({ ...assignForm, hotelId: e.target.value })}
                        className="w-full rounded-xl border border-[#E2D6C3] px-2.5 py-2 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {hotels.map((h) => (
                          <option key={h._id} value={h._id}>
                            {h.name} ({h.city})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Verified Guide
                      </label>
                      <select
                        value={assignForm.guideId}
                        onChange={(e) => setAssignForm({ ...assignForm, guideId: e.target.value })}
                        className="w-full rounded-xl border border-[#E2D6C3] px-2.5 py-2 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {guides.map((g) => (
                          <option key={g._id} value={g._id}>
                            {g.name} ({(g.languages || []).join('/')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Verified Driver
                      </label>
                      <select
                        value={assignForm.driverId}
                        onChange={(e) => setAssignForm({ ...assignForm, driverId: e.target.value })}
                        className="w-full rounded-xl border border-[#E2D6C3] px-2.5 py-2 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {drivers.map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Verified Vehicle
                      </label>
                      <select
                        value={assignForm.vehicleId}
                        onChange={(e) => setAssignForm({ ...assignForm, vehicleId: e.target.value })}
                        className="w-full rounded-xl border border-[#E2D6C3] px-2.5 py-2 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {vehicles.map((v) => (
                          <option key={v._id} value={v._id}>
                            {v.name} ({v.registrationNumber})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button className="sm:col-span-4 py-2.5 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold">
                      Save Verified Resource Assignments
                    </button>
                  </form>

                  {/* Schedule Trip */}
                  <form
                    onSubmit={scheduleTripForBooking}
                    className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Schedule New Trip
                      </label>
                      <select
                        value={newTrip.tripType}
                        onChange={(e) => setNewTrip({ ...newTrip, tripType: e.target.value })}
                        className="w-full rounded-lg border border-[#E2D6C3] px-2.5 py-2 text-xs bg-white"
                      >
                        <option value="arrival_pickup">Arrival Pickup</option>
                        <option value="hotel_transfer">Hotel Transfer</option>
                        <option value="sightseeing">Sightseeing</option>
                        <option value="departure_drop">Departure Drop</option>
                      </select>
                    </div>
                    <input
                      value={newTrip.pickupName}
                      onChange={(e) => setNewTrip({ ...newTrip, pickupName: e.target.value })}
                      placeholder="Pickup name"
                      className="rounded-lg border border-[#E2D6C3] px-2.5 py-2 text-xs bg-white"
                    />
                    <input
                      value={newTrip.dropName}
                      onChange={(e) => setNewTrip({ ...newTrip, dropName: e.target.value })}
                      placeholder="Drop name"
                      className="rounded-lg border border-[#E2D6C3] px-2.5 py-2 text-xs bg-white"
                    />
                    <button className="py-2 rounded-lg bg-[#C59B43] text-[#0B1D3A] font-bold text-xs">
                      + Dispatch Trip
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* SERVICE DELIVERY TRACKING */}
          {tab === 'delivery' && (
            <div className="space-y-6">
              {deliveryAnalytics && (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                  {[
                    ['Total', deliveryAnalytics.stats.totalServices],
                    ['Delivered', deliveryAnalytics.stats.deliveredServices],
                    ['In Progress', deliveryAnalytics.stats.inProgressServices],
                    ['Pending', deliveryAnalytics.stats.pendingServices],
                    ['Not Delivered', deliveryAnalytics.stats.notDeliveredServices],
                    ['Cancelled', deliveryAnalytics.stats.cancelledServices],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-white rounded-xl border border-[#E2D6C3] p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-500">{k}</p>
                      <p className="font-serif text-xl font-bold text-[#0B1D3A]">{v}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-4">
                <div className="flex flex-wrap gap-3 items-center justify-between">
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                    Booking-Level Service Delivery Tracking
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <input
                      placeholder="Filter Booking ID..."
                      value={deliveryFilter.bookingCode}
                      onChange={(e) =>
                        setDeliveryFilter({ ...deliveryFilter, bookingCode: e.target.value })
                      }
                      className="rounded-lg border border-[#E2D6C3] px-3 py-1.5 text-xs"
                    />
                    <select
                      value={deliveryFilter.serviceCode}
                      onChange={(e) =>
                        setDeliveryFilter({ ...deliveryFilter, serviceCode: e.target.value })
                      }
                      className="rounded-lg border border-[#E2D6C3] px-3 py-1.5 text-xs"
                    >
                      <option value="">All 3 Official Services</option>
                      <option value="COMPLETE_TOURIST_PACKAGE">Economic Package</option>
                      <option value="PROFESSIONAL_TOURIST_GUIDE">Professional Package</option>
                      <option value="PREMIUM_LUXURY_EXPERIENCE">Premium Luxury Package</option>
                    </select>
                    <select
                      value={deliveryFilter.deliveryStatus}
                      onChange={(e) =>
                        setDeliveryFilter({ ...deliveryFilter, deliveryStatus: e.target.value })
                      }
                      className="rounded-lg border border-[#E2D6C3] px-3 py-1.5 text-xs"
                    >
                      <option value="">All Delivery Statuses</option>
                      {[
                        'not_scheduled',
                        'scheduled',
                        'assigned',
                        'in_progress',
                        'delivered',
                        'not_delivered',
                        'cancelled',
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredDeliveryRecords.map((rec) => (
                    <div
                      key={rec._id}
                      className="p-4 rounded-xl border border-[#E2D6C3] bg-[#FAF8F5] space-y-3"
                    >
                      <div className="flex flex-wrap justify-between items-start gap-3">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#0B1D3A]">
                            {rec.bookingCode}
                          </span>
                          <span className="ml-2 text-xs text-slate-600">
                            {rec.bookingId?.touristId?.fullName} (
                            {rec.bookingId?.touristId?.nationality})
                          </span>
                          <h3 className="font-serif font-bold text-base text-[#0B1D3A]">
                            {rec.serviceNameSnapshot} — ${rec.priceSnapshot}
                          </h3>
                          <p className="text-[11px] text-slate-600">
                            Payment: <strong className="uppercase">{rec.paymentStatus}</strong> •
                            Delivery:{' '}
                            <strong className="uppercase text-[#C59B43]">
                              {rec.deliveryStatus.replace('_', ' ')}
                            </strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <select
                            value={rec.assignedEmployeeId?._id || ''}
                            onChange={(e) => assignDeliveryEmployee(rec._id, e.target.value)}
                            className="rounded-lg border border-[#E2D6C3] px-2.5 py-1.5 text-xs bg-white"
                          >
                            <option value="">Assign Employee...</option>
                            {staffUsers
                              .filter((u) => u.role !== 'tourist')
                              .map((u) => (
                                <option key={u._id} value={u._id}>
                                  {u.fullName} ({u.role})
                                </option>
                              ))}
                          </select>

                          <select
                            value={rec.deliveryStatus}
                            onChange={(e) => updateDeliveryStatus(rec._id, e.target.value)}
                            className="rounded-lg border border-[#0B1D3A] px-2.5 py-1.5 text-xs font-semibold bg-white"
                          >
                            {[
                              'not_scheduled',
                              'scheduled',
                              'assigned',
                              'in_progress',
                              'delivered',
                              'not_delivered',
                              'cancelled',
                            ].map((st) => (
                              <option key={st} value={st}>
                                {st.replace('_', ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Service Checklist */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(rec.checklistItems || []).map((ci) => (
                          <button
                            key={ci.key}
                            onClick={() => toggleChecklist(rec._id, ci.key, ci.status)}
                            className={`text-left p-2 rounded-lg border text-[11px] flex items-center justify-between ${
                              ci.status === 'completed'
                                ? 'bg-green-50 border-green-300 text-green-900'
                                : 'bg-white border-[#E2D6C3] text-slate-700'
                            }`}
                          >
                            <span>{ci.label}</span>
                            <span className="font-bold uppercase">{ci.status}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3 OFFICIAL SERVICES & ADD-ONS */}
          {tab === 'services' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4">
                <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                  Three Official Main Services (Strictly 3)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {services.map((srv) => (
                    <div
                      key={srv._id}
                      className="p-4 rounded-xl border border-[#E2D6C3] bg-[#FAF8F5] space-y-3"
                    >
                      <h3 className="font-serif font-bold text-base text-[#0B1D3A]">{srv.name}</h3>
                      <p className="text-xs text-slate-600">{srv.tagline}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold">$</span>
                        <input
                          type="number"
                          defaultValue={srv.basePrice}
                          onBlur={(e) => {
                            if (Number(e.target.value) !== srv.basePrice) {
                              updateServicePrice(srv, e.target.value);
                            }
                          }}
                          className="w-28 rounded-lg border border-[#E2D6C3] px-2.5 py-1.5 text-sm font-bold bg-white"
                        />
                        <span className="text-xs text-slate-500">
                          {srv.pricingUnit.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={createAddon}
                className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4"
              >
                <h3 className="font-serif text-lg font-bold text-[#0B1D3A]">
                  Create Optional Add-on ({addons.length} Active)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    required
                    value={newAddon.name}
                    onChange={(e) => setNewAddon({ ...newAddon, name: e.target.value })}
                    placeholder="Add-on Name"
                    className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
                  />
                  <select
                    value={newAddon.category}
                    onChange={(e) => setNewAddon({ ...newAddon, category: e.target.value })}
                    className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
                  >
                    <option value="accommodation">Accommodation</option>
                    <option value="transportation">Transportation</option>
                    <option value="guide">Guide</option>
                    <option value="sightseeing">Sightseeing</option>
                    <option value="travel_assistance">Travel Assistance</option>
                  </select>
                  <input
                    type="number"
                    required
                    value={newAddon.price}
                    onChange={(e) => setNewAddon({ ...newAddon, price: e.target.value })}
                    placeholder="Price (USD)"
                    className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
                  />
                  <select
                    value={newAddon.pricingUnit}
                    onChange={(e) => setNewAddon({ ...newAddon, pricingUnit: e.target.value })}
                    className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
                  >
                    <option value="per_person">Per Person</option>
                    <option value="per_day">Per Day</option>
                    <option value="per_night">Per Night</option>
                    <option value="per_vehicle">Per Vehicle</option>
                    <option value="per_booking">Per Booking</option>
                    <option value="per_hour">Per Hour</option>
                  </select>
                </div>
                <input
                  required
                  value={newAddon.description}
                  onChange={(e) => setNewAddon({ ...newAddon, description: e.target.value })}
                  placeholder="Description"
                  className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
                />
                <button className="px-5 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold">
                  + Add Optional Service
                </button>
              </form>
            </div>
          )}

          {/* OPERATIONS: HOTELS, GUIDES, DRIVERS, VEHICLES */}
          {tab === 'operations' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
                <h3 className="font-serif font-bold text-lg">Hotels ({hotels.length})</h3>
                {hotels.map((h) => (
                  <div key={h._id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] text-xs">
                    <p className="font-bold text-[#0B1D3A]">{h.name}</p>
                    <p className="text-slate-600">
                      {h.city} • {h.category} • Partner: {h.partnerStatus}
                    </p>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
                <h3 className="font-serif font-bold text-lg">Guides ({guides.length})</h3>
                {guides.map((g) => (
                  <div key={g._id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] text-xs flex justify-between items-center">
                    <div>
                      <p className="font-bold text-[#0B1D3A]">{g.name}</p>
                      <p className="text-slate-600">{(g.languages || []).join(', ')}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-green-100 text-green-800 font-bold uppercase text-[10px]">
                      {g.verificationStatus}
                    </span>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
                <h3 className="font-serif font-bold text-lg">Drivers ({drivers.length})</h3>
                {drivers.map((d) => (
                  <div key={d._id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] text-xs">
                    <p className="font-bold text-[#0B1D3A]">{d.name}</p>
                    <p className="text-slate-600">
                      {d.phone} • License: {d.licenseVerificationStatus}
                    </p>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
                <h3 className="font-serif font-bold text-lg">Vehicles ({vehicles.length})</h3>
                {vehicles.map((v) => (
                  <div key={v._id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] text-xs">
                    <p className="font-bold text-[#0B1D3A]">{v.name}</p>
                    <p className="text-slate-600">
                      {v.registrationNumber} • {v.category} • AC: {v.hasAC ? 'Yes' : 'No'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LIVE TRIPS & MAP */}
          {tab === 'live_trips' && (
            <div className="space-y-6">
              <InteractiveTourMap
                activeTrip={trips.find((t) => t.status === 'in_progress') || trips[0]}
                heightClass="h-96"
              />
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
                <h3 className="font-serif font-bold text-lg flex items-center gap-2">
                  <MapIcon className="w-5 h-5 text-[#C59B43]" /> Active &amp; Scheduled Trips
                </h3>
                {trips.map((t) => (
                  <div
                    key={t._id}
                    className="p-3 rounded-xl border border-[#E2D6C3] flex flex-wrap justify-between items-center text-xs gap-2"
                  >
                    <div>
                      <span className="font-mono font-bold">{t.bookingCode}</span> •{' '}
                      <span className="capitalize">{t.tripType.replace('_', ' ')}</span>
                      <p className="text-slate-600">
                        {t.pickupLocation?.name} → {t.dropLocation?.name}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-blue-100 text-blue-900 font-bold uppercase">
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PAYMENTS & REFUNDS */}
          {tab === 'payments' && (
            <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                Payments &amp; Refund Ledger
              </h2>
              {paymentsData.payments.map((p) => (
                <div
                  key={p._id}
                  className="p-4 rounded-xl border border-[#E2D6C3] flex flex-wrap justify-between items-center gap-3 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold">{p.bookingCode}</span> •{' '}
                    <span className="font-bold">
                      {p.currency} {p.amount}
                    </span>{' '}
                    ({p.gateway})
                    <p className="text-slate-500">Status: {p.status}</p>
                  </div>
                  {p.status === 'paid' && (
                    <button
                      onClick={() => issueRefund(p)}
                      className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 font-semibold"
                    >
                      Process Refund
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* REPORTS */}
          {tab === 'reports' && reports && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5">
                <h3 className="font-serif font-bold text-lg mb-3">Revenue by Official Service</h3>
                {(deliveryAnalytics?.revenueByService || []).map((r) => (
                  <div key={r._id} className="flex justify-between py-2 border-b text-xs">
                    <span>{r.serviceName}</span>
                    <span className="font-bold">
                      ${r.revenue?.toFixed(2)} ({r.bookingsCount} bookings)
                    </span>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5">
                <h3 className="font-serif font-bold text-lg mb-3">Revenue by Optional Add-on</h3>
                {(deliveryAnalytics?.revenueByAddon || []).map((r) => (
                  <div key={r._id} className="flex justify-between py-2 border-b text-xs">
                    <span>{r._id}</span>
                    <span className="font-bold">${r.revenue?.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STAFF & TOURISTS */}
          {tab === 'staff' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-2">
                <h3 className="font-serif font-bold text-lg mb-2">
                  Platform Accounts ({staffUsers.length})
                </h3>
                {staffUsers.map((u) => (
                  <div key={u._id} className="p-2.5 rounded-lg bg-[#FAF8F5] text-xs flex justify-between">
                    <span>
                      <strong>{u.fullName}</strong> ({u.email})
                    </span>
                    <span className="uppercase font-bold text-[#C59B43]">{u.role}</span>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-2">
                <h3 className="font-serif font-bold text-lg mb-2">
                  Foreign Tourists ({tourists.length})
                </h3>
                {tourists.map((t) => (
                  <div key={t._id} className="p-2.5 rounded-lg bg-[#FAF8F5] text-xs">
                    <strong>{t.fullName}</strong> — {t.nationality} ({t.countryOfResidence}) •{' '}
                    {t.callingCode} {t.phone}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-2 max-h-[550px] overflow-y-auto">
              <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mb-3">
                Security &amp; Operations Audit Logs
              </h2>
              {auditLogs.map((log) => (
                <div key={log._id} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] text-xs">
                  <div className="flex justify-between">
                    <span className="font-mono font-bold text-[#0B1D3A]">{log.action}</span>
                    <span className="text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">
                    Actor: {log.actorEmail || 'system'} ({log.actorRole}) • Resource:{' '}
                    {log.resourceType}
                  </p>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
