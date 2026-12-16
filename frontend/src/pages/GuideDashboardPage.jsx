import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, MapPin, CalendarDays, Compass } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function GuideDashboardPage() {
  const { user, socket } = useAuth();
  const { addToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [hub, setHub] = useState(null);

  const loadBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings');
      const list = data.bookings || [];
      setBookings(list);
      if (list.length > 0 && !selectedBooking) {
        setSelectedBooking(list[0].bookingCode);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load assigned tours', 'error');
    }
  }, [selectedBooking, addToast]);

  const loadHub = useCallback(async (code) => {
    if (!code) return;
    const { data } = await api.get(`/bookings/${code}`);
    setHub(data);
    if (socket) socket.emit('join:booking', data.booking._id);
  }, [socket]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    if (selectedBooking) loadHub(selectedBooking);
  }, [selectedBooking, loadHub]);

  const confirmStop = async (stopId, status) => {
    try {
      await api.patch(
        `/trips/itinerary/${hub.booking._id}/stops/${stopId}/confirm`,
        { status, notes: `Confirmed by guide ${user.fullName}` }
      );
      addToast(`Destination marked ${status}.`, 'success');
      loadHub(hub.booking.bookingCode);
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not update destination', 'error');
    }
  };

  const updateServiceStatus = async (deliveryStatus) => {
    if (!hub?.bookingService?._id) return;
    try {
      await api.patch(`/service-delivery/${hub.bookingService._id}/status`, {
        deliveryStatus,
        notes: `Tour status updated by guide ${user.fullName}`,
      });
      addToast(`Tour marked ${deliveryStatus.replace('_', ' ')}.`, 'success');
      loadHub(hub.booking.bookingCode);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update tour progress', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-[#0B1D3A] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#C59B43] font-bold">
            Professional Guide Portal
          </span>
          <h1 className="font-serif text-2xl font-bold mt-1">{user?.fullName}</h1>
        </div>
        {bookings.length > 0 && (
          <select
            value={selectedBooking || ''}
            onChange={(e) => setSelectedBooking(e.target.value)}
            className="rounded-xl bg-[#152E56] border border-[#C59B43]/40 px-4 py-2 text-sm font-mono"
          >
            {bookings.map((b) => (
              <option key={b._id} value={b.bookingCode}>
                {b.bookingCode} — {b.touristId?.fullName}
              </option>
            ))}
          </select>
        )}
      </div>

      {!hub ? (
        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-8 text-center text-slate-600">
          No active tours assigned to your guide profile yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-4">
            <h2 className="font-serif text-lg font-bold text-[#0B1D3A] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#C59B43]" /> Assignment Summary
            </h2>
            <div className="text-sm space-y-1.5">
              <p>
                <strong>Booking ID:</strong> {hub.booking.bookingCode}
              </p>
              <p>
                <strong>Tourist:</strong> {hub.booking.touristId?.fullName} (
                {hub.booking.touristId?.nationality})
              </p>
              <p>
                <strong>Language:</strong> {hub.booking.languagePreference}
              </p>
              <p>
                <strong>Travelers:</strong> {hub.booking.travelersCount}
              </p>
              <p>
                <strong>Delivery Status:</strong>{' '}
                <span className="uppercase font-bold text-[#C59B43]">
                  {hub.bookingService?.deliveryStatus}
                </span>
              </p>
            </div>
            <div className="pt-3 border-t border-[#EFE8DC] flex flex-col gap-2">
              <button
                onClick={() => updateServiceStatus('in_progress')}
                className="py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold"
              >
                Start Guided Tour
              </button>
              <button
                onClick={() => updateServiceStatus('delivered')}
                className="py-2 rounded-xl bg-green-700 text-white text-xs font-semibold"
              >
                Submit Tour Completion
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-4">
            <h2 className="font-serif text-lg font-bold text-[#0B1D3A] flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#C59B43]" /> Daily Itinerary &amp; Visit
              Confirmation
            </h2>
            <p className="text-xs text-slate-600">
              GPS geofence signals only alert arrival; destinations require your manual guide
              confirmation to be marked visited.
            </p>
            {(hub.itinerary?.days || []).map((day) => (
              <div key={day.dayNumber} className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] space-y-2">
                <p className="font-serif font-bold text-sm text-[#0B1D3A]">{day.title}</p>
                {(day.stops || []).map((st) => (
                  <div
                    key={st._id}
                    className="p-3 rounded-lg bg-white border border-[#E2D6C3] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#C59B43]" />
                        {st.name}
                      </p>
                      <p className="text-slate-500">
                        Planned {st.plannedTime} • Status: <strong>{st.status}</strong>
                        {st.geofenceArrivedAt && ' • 📍 Geofence Arrival Signal Detected'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => confirmStop(st._id, 'visited')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Visited
                      </button>
                      <button
                        onClick={() => confirmStop(st._id, 'skipped')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
