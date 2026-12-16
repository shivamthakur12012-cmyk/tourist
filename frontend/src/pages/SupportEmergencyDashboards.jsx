import React, { useEffect, useState, useCallback } from 'react';
import { MessageSquareWarning, ShieldAlert, Send, MapPin } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function CustomerSupportDashboardPage() {
  const { user, socket } = useAuth();
  const { addToast } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const loadComplaints = useCallback(async () => {
    const { data } = await api.get('/complaints');
    setComplaints(data.complaints || []);
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    if (!socket) return;
    const onNew = () => {
      addToast('New complaint received in support queue', 'info');
      loadComplaints();
    };
    const onMsg = (msg) => {
      if (selected && String(msg.complaintId) === String(selected._id)) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    socket.on('complaint:created', onNew);
    socket.on('complaint:message', onMsg);
    return () => {
      socket.off('complaint:created', onNew);
      socket.off('complaint:message', onMsg);
    };
  }, [socket, selected, loadComplaints, addToast]);

  const openComplaint = async (c) => {
    const { data } = await api.get(`/complaints/${c._id}`);
    setSelected(data.complaint);
    setMessages(data.messages || []);
    setResolutionNotes(data.complaint.resolutionNotes || '');
    if (socket) socket.emit('join:complaint', c._id);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selected) return;
    const { data } = await api.post(`/complaints/${selected._id}/messages`, { message: reply });
    setMessages((prev) => [...prev, data.message]);
    setReply('');
  };

  const updateStatus = async (status) => {
    if (!selected) return;
    const { data } = await api.patch(`/complaints/${selected._id}/status`, {
      status,
      resolutionNotes,
    });
    setSelected(data.complaint);
    loadComplaints();
    addToast(`Complaint updated to ${status}`, 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-[#0B1D3A] text-white rounded-2xl p-6">
        <span className="text-xs uppercase tracking-widest text-[#C59B43] font-bold">
          Customer Support Queue
        </span>
        <h1 className="font-serif text-2xl font-bold mt-1">
          Real-Time Tourist Complaints ({user?.fullName})
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2D6C3] p-4 space-y-3 max-h-[600px] overflow-y-auto">
          {complaints.map((c) => (
            <button
              key={c._id}
              onClick={() => openComplaint(c)}
              className={`w-full text-left p-4 rounded-xl border transition ${
                selected?._id === c._id
                  ? 'border-[#0B1D3A] bg-[#EFE8DC]/50'
                  : 'border-[#E2D6C3] hover:border-[#C59B43]'
              }`}
            >
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono font-bold">{c.complaintCode}</span>
                <span
                  className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                    c.priority === 'critical'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {c.priority} • {c.status}
                </span>
              </div>
              <p className="font-serif font-bold text-sm mt-1">{c.subject}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {c.userId?.fullName} • {c.bookingCode || 'No Booking'}
              </p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4">
          {!selected ? (
            <div className="text-center py-16 text-slate-500 text-sm">
              <MessageSquareWarning className="w-8 h-8 mx-auto mb-2 text-[#C59B43]" />
              Select a complaint from the queue to inspect evidence, chat live, or resolve.
            </div>
          ) : (
            <>
              <div className="border-b border-[#EFE8DC] pb-4">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                      {selected.subject}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selected.complaintCode} • Category: {selected.category} • Booking:{' '}
                      {selected.bookingCode || 'N/A'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['in_progress', 'escalated', 'resolved', 'closed'].map((st) => (
                      <button
                        key={st}
                        onClick={() => updateStatus(st)}
                        className="px-2.5 py-1 rounded-lg bg-[#EFE8DC] hover:bg-[#0B1D3A] hover:text-white text-[11px] font-bold uppercase"
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-700 mt-3">{selected.description}</p>
              </div>

              <div className="h-56 overflow-y-auto bg-[#FAF8F5] rounded-xl p-3 space-y-2 border border-[#E2D6C3]">
                {messages.map((m) => (
                  <div key={m._id} className="p-2.5 rounded-lg bg-white border border-[#E2D6C3] text-xs">
                    <strong>{m.senderName} ({m.senderRole}):</strong> {m.message}
                  </div>
                ))}
              </div>

              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Reply to tourist..."
                  className="flex-1 rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                />
                <button className="px-4 py-2 rounded-xl bg-[#0B1D3A] text-white">
                  <Send className="w-4 h-4" />
                </button>
              </form>

              <input
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Resolution / escalation notes..."
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmergencySupportDashboardPage() {
  const { user, socket } = useAuth();
  const { addToast } = useToast();
  const [incidents, setIncidents] = useState([]);
  const [actionNotes, setActionNotes] = useState({});

  const loadIncidents = useCallback(async () => {
    const { data } = await api.get('/emergency');
    setIncidents(data.incidents || []);
  }, []);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  useEffect(() => {
    if (!socket) return;
    const onAlert = () => {
      addToast('CRITICAL SOS ALERT RECEIVED!', 'error');
      loadIncidents();
    };
    socket.on('emergency:sos-triggered', onAlert);
    socket.on('emergency:status-updated', loadIncidents);
    return () => {
      socket.off('emergency:sos-triggered', onAlert);
      socket.off('emergency:status-updated', loadIncidents);
    };
  }, [socket, loadIncidents, addToast]);

  const updateIncident = async (id, status) => {
    await api.patch(`/emergency/${id}/status`, {
      status,
      action: `RESPONDER_${status.toUpperCase()}`,
      notes: actionNotes[id] || `Status updated to ${status}`,
    });
    addToast(`Incident updated to ${status}`, 'success');
    loadIncidents();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-red-900 text-white rounded-2xl p-6 flex items-center justify-between">
        <div>
          <span className="text-xs uppercase tracking-widest text-red-200 font-bold">
            Emergency Operations Command
          </span>
          <h1 className="font-serif text-2xl font-bold mt-1 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6" /> Live SOS Incidents ({user?.fullName})
          </h1>
        </div>
      </div>

      <div className="space-y-4">
        {incidents.map((inc) => (
          <div
            key={inc._id}
            className="bg-white rounded-2xl border-2 border-red-200 p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap justify-between items-start gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-red-600 text-white px-2.5 py-1 rounded">
                    {inc.incidentCode}
                  </span>
                  <span className="text-xs font-bold uppercase px-2.5 py-1 rounded bg-red-100 text-red-900">
                    {inc.status.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    Category: {inc.category.replace(/_/g, ' ')}
                  </span>
                </div>
                <h2 className="font-serif text-lg font-bold text-[#0B1D3A] mt-2">
                  {inc.userId?.fullName} ({inc.userId?.callingCode} {inc.userId?.phone})
                </h2>
                <p className="text-sm text-slate-700 mt-1">{inc.description}</p>
              </div>

              {inc.location?.permissionGranted && inc.location?.googleMapsUrl ? (
                <a
                  href={inc.location.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold"
                >
                  <MapPin className="w-4 h-4 text-[#C59B43]" /> View Shared GPS Location
                </a>
              ) : (
                <span className="text-xs text-slate-500">Location not shared by tourist</span>
              )}
            </div>

            {inc.emergencyContactSnapshot?.phone && (
              <p className="text-xs bg-[#FAF8F5] p-3 rounded-xl border border-[#E2D6C3]">
                <strong>Emergency Contact:</strong> {inc.emergencyContactSnapshot.name} (
                {inc.emergencyContactSnapshot.relationship}) —{' '}
                {inc.emergencyContactSnapshot.callingCode} {inc.emergencyContactSnapshot.phone}
              </p>
            )}

            <div className="flex flex-wrap gap-2 items-center">
              <input
                value={actionNotes[inc._id] || ''}
                onChange={(e) => setActionNotes({ ...actionNotes, [inc._id]: e.target.value })}
                placeholder="Record emergency responder action note..."
                className="flex-1 min-w-[220px] rounded-xl border border-[#E2D6C3] px-3 py-2 text-xs"
              />
              {['contact_established', 'assistance_in_progress', 'escalated', 'resolved'].map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => updateIncident(inc._id, st)}
                    className="px-3 py-2 rounded-xl bg-[#EFE8DC] hover:bg-[#0B1D3A] hover:text-white text-xs font-bold uppercase"
                  >
                    {st.replace(/_/g, ' ')}
                  </button>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
