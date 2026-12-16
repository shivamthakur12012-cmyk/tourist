import React, { useState } from 'react';
import { PhoneCall, ShieldAlert, MapPin, Ambulance, Headphones, UserCheck, XCircle } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

/**
 * Emergency SOS & Direct 112 Police Calling Panel.
 * Notice: tel:112 is a native device calling link completely independent of backend/network availability.
 */
export default function EmergencySOSPanel({ bookings = [], activeIncidents = [], onIncidentCreated }) {
  const { addToast } = useToast();
  const [selectedBookingId, setSelectedBookingId] = useState(bookings[0]?._id || '');
  const [category, setCategory] = useState('police_needed');
  const [description, setDescription] = useState('');
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [coords, setCoords] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const requestGPS = () => {
    if (!navigator.geolocation) {
      addToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy),
        });
        setPermissionGranted(true);
        setLocLoading(false);
        addToast('Location captured with your explicit permission.', 'success');
      },
      (err) => {
        setLocLoading(false);
        addToast(`Could not access GPS: ${err.message}`, 'error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const triggerSOS = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/emergency/sos', {
        bookingId: selectedBookingId || null,
        category,
        description: description || 'Immediate assistance requested by international tourist.',
        shareLocationWithPermission: permissionGranted && Boolean(coords),
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        accuracyMeters: coords?.accuracyMeters ?? null,
      });
      addToast(`SOS Alert ${data.incident.incidentCode} dispatched to Emergency Support.`, 'success');
      setDescription('');
      if (onIncidentCreated) onIncidentCreated(data.incident);
    } catch (err) {
      addToast(
        err.response?.data?.message ||
          'Backend unreachable — please use the direct Call Police 112 button immediately.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const stopSharing = async (incidentId) => {
    try {
      const { data } = await api.patch(`/emergency/${incidentId}/stop-location`);
      addToast('Live location sharing stopped.', 'info');
      if (onIncidentCreated) onIncidentCreated(data.incident);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to stop location sharing', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Native Offline-Capable Direct Emergency Call Cards */}
      <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3 mb-4">
          <ShieldAlert className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-serif text-xl font-bold text-red-900">
              Immediate Emergency Services (India)
            </h2>
            <p className="text-sm text-red-800 mt-1">
              Direct phone links use your device&apos;s native dialer and work even if mobile data
              or IndiaCompanion servers are unavailable. No login, payment, or approval required.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <a
            href="tel:112"
            className="flex items-center justify-center gap-2.5 bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-5 rounded-xl shadow-md transition text-base"
          >
            <PhoneCall className="w-5 h-5" />
            Call Police – 112
          </a>
          <a
            href="tel:108"
            className="flex items-center justify-center gap-2.5 bg-white hover:bg-red-100 text-red-800 border border-red-300 font-bold py-4 px-5 rounded-xl transition text-base"
          >
            <Ambulance className="w-5 h-5" />
            Request Ambulance (108)
          </a>
          <a
            href="tel:+911140001122"
            className="flex items-center justify-center gap-2.5 bg-[#0B1D3A] hover:bg-[#152E56] text-white font-semibold py-4 px-5 rounded-xl transition text-sm"
          >
            <Headphones className="w-5 h-5 text-[#C59B43]" />
            24/7 IndiaCompanion Desk
          </a>
        </div>
      </div>

      {/* SOS Alert to IndiaCompanion Support with Opt-In Location */}
      <form
        onSubmit={triggerSOS}
        className="bg-white rounded-2xl border border-[#E2D6C3] p-5 sm:p-6 space-y-4 shadow-sm"
      >
        <h3 className="font-serif text-lg font-bold text-[#0B1D3A]">
          Notify IndiaCompanion Emergency Response Team
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Emergency Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
            >
              <option value="police_needed">Police / Safety Threat</option>
              <option value="medical_ambulance">Medical / Ambulance Needed</option>
              <option value="harassment_safety">Harassment or Personal Safety</option>
              <option value="lost_passport">Lost Passport or Belongings</option>
              <option value="accident">Road Accident</option>
              <option value="stranded">Stranded / Transport Emergency</option>
              <option value="other">Other Urgent Assistance</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Linked Booking ID (Optional)
            </label>
            <select
              value={selectedBookingId}
              onChange={(e) => setSelectedBookingId(e.target.value)}
              className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
            >
              <option value="">No specific booking</option>
              {bookings.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.bookingCode} — {b.serviceSnapshot?.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
            Situation Details
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your situation, landmarks, or immediate need..."
            className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
          />
        </div>

        <div className="bg-[#FAF8F5] border border-[#E2D6C3] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0B1D3A] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#C59B43]" />
              Opt-In Live GPS Sharing
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Your coordinates are never shared silently. Click to grant permission.
            </p>
            {coords && permissionGranted && (
              <p className="text-xs text-green-700 font-medium mt-1">
                Ready to share: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)} (
                <a
                  href={`https://maps.google.com/?q=${coords.lat},${coords.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Preview Maps Link
                </a>
                )
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={requestGPS}
              disabled={locLoading}
              className="px-4 py-2 rounded-xl border border-[#0B1D3A] text-[#0B1D3A] text-xs font-semibold hover:bg-[#0B1D3A] hover:text-white transition"
            >
              {locLoading ? 'Locating...' : permissionGranted ? 'Refresh GPS' : 'Share My Location'}
            </button>
            {permissionGranted && (
              <button
                type="button"
                onClick={() => {
                  setPermissionGranted(false);
                  setCoords(null);
                }}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-600"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm shadow transition"
        >
          {submitting ? 'Dispatching SOS Alert...' : 'Send SOS Alert to IndiaCompanion Support'}
        </button>
      </form>

      {/* Active Incidents */}
      {activeIncidents.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-5 space-y-3">
          <h4 className="font-serif text-base font-bold text-[#0B1D3A]">
            Your Emergency Incident History
          </h4>
          {activeIncidents.map((inc) => (
            <div
              key={inc._id}
              className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-[#0B1D3A] text-white px-2 py-0.5 rounded">
                    {inc.incidentCode}
                  </span>
                  <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-red-100 text-red-800">
                    {inc.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm text-[#0B1D3A] mt-1">{inc.description}</p>
                {inc.assignedAgentId && (
                  <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-green-600" />
                    Assigned Responder: {inc.assignedAgentId.fullName}
                  </p>
                )}
              </div>
              {inc.locationSharingActive && (
                <button
                  onClick={() => stopSharing(inc._id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                >
                  <XCircle className="w-4 h-4" /> Stop Sharing Location
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
