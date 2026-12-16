import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PhoneCall,
  Mail,
  ShieldCheck,
  Globe,
  Lock,
  CheckCircle2,
  MapPin,
  Headphones,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

const POLICIES = {
  privacy: {
    title: 'Privacy & Data Protection Policy',
    body: 'IndiaCompanion collects only essential personal data needed for international travel coordination in India. Sensitive passport records are encrypted at rest using AES-256-GCM and restricted by role. GPS coordinates during trips or SOS incidents are never shared silently without explicit user permission.',
  },
  terms: {
    title: 'Terms & Conditions',
    body: 'Bookings are coordinated strictly under one of the three official IndiaCompanion services and linked to a single central Booking ID. Confirmed bookings permanently retain a price snapshot of your service and selected optional add-ons regardless of future tariff updates.',
  },
  cancellation: {
    title: 'Flexible Cancellation Policy',
    body: 'Bookings may be cancelled prior to service delivery through your Tourist Dashboard or Admin Support. Eligible refunds are processed through the original payment gateway with full invoice and refund ledger auditability.',
  },
};

export default function Footer() {
  const { addToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [policyKey, setPolicyKey] = useState(null);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/catalog/subscribe', { email });
      addToast(data.message || 'Subscribed successfully!', 'success');
      setEmail('');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not subscribe right now', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#0B1D3A] text-[#FAF8F5] border-t border-[#C59B43]/30 pt-10 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Framed Footer Container */}
        <div className="rounded-3xl border border-white/10 bg-[#10264B]/60 p-5 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Brand & Trust Card */}
            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0B1D3A]/70 p-6 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-9 h-9 rounded-full bg-[#C59B43] text-[#0B1D3A] flex items-center justify-center font-serif font-bold text-base">
                    IC
                  </div>
                  <div>
                    <span className="font-serif text-xl font-semibold block leading-none">
                      IndiaCompanion
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#C59B43]">
                      Private Journeys. Planned With Care.
                    </span>
                  </div>
                </div>

                <h3 className="font-serif text-lg font-bold text-white leading-snug">
                  Coordinating private journeys across India for foreign tourists.
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  End-to-end international travel management from airport pickup and verified hotels
                  to multilingual guides and 24/7 emergency protection under one Booking ID.
                </p>

                {/* Quick Contact Pills */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href="tel:112"
                    className="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition"
                    title="Direct Police 112"
                  >
                    <PhoneCall className="w-4 h-4" />
                  </a>
                  <a
                    href="tel:+911140001122"
                    className="w-9 h-9 rounded-full bg-white text-[#0B1D3A] flex items-center justify-center hover:bg-[#C59B43] transition"
                    title="24/7 Concierge"
                  >
                    <Headphones className="w-4 h-4" />
                  </a>
                  <a
                    href="mailto:concierge@indiacompanion.com"
                    className="w-9 h-9 rounded-full bg-white text-[#0B1D3A] flex items-center justify-center hover:bg-[#C59B43] transition"
                    title="Email Concierge"
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                  <Link
                    to="/guides"
                    className="w-9 h-9 rounded-full bg-white text-[#0B1D3A] flex items-center justify-center hover:bg-[#C59B43] transition"
                    title="Verified Guides"
                  >
                    <Globe className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/plan-your-trip"
                    className="w-9 h-9 rounded-full bg-white text-[#0B1D3A] flex items-center justify-center hover:bg-[#C59B43] transition"
                    title="Plan Your Trip"
                  >
                    <MapPin className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Trust Highlights Box */}
              <div className="rounded-xl border border-white/10 bg-[#152E56]/50 p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#C59B43] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" /> Built for International Visitors
                </p>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-200">
                  <div className="px-2.5 py-2 rounded-lg border border-white/10 bg-[#0B1D3A]/60">
                    Ministry-Verified Guides
                  </div>
                  <div className="px-2.5 py-2 rounded-lg border border-white/10 bg-[#0B1D3A]/60">
                    Live GPS Cab Tracking
                  </div>
                  <div className="px-2.5 py-2 rounded-lg border border-white/10 bg-[#0B1D3A]/60">
                    Central Booking ID
                  </div>
                  <div className="px-2.5 py-2 rounded-lg border border-white/10 bg-[#0B1D3A]/60">
                    Instant 112 SOS Ready
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Newsletter + 3-Column Links */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* Newsletter Card */}
              <div className="rounded-2xl border border-white/10 bg-[#0B1D3A]/70 p-6 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C59B43]">
                    Stay Inspired
                  </span>
                  <h3 className="font-serif text-xl font-bold text-white mt-1">
                    Subscribe for India travel updates.
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5">
                    Seasonal Golden Triangle tips, curated routes, and arrival advisories from our
                    team.
                  </p>
                </div>

                <form onSubmit={handleSubscribe} className="space-y-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full rounded-xl bg-white text-[#0B1D3A] px-3.5 py-2.5 text-xs font-medium outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-lg bg-[#C59B43] hover:bg-[#d6ad54] text-[#0B1D3A] font-bold text-xs uppercase tracking-wider transition"
                  >
                    {submitting ? 'Subscribing...' : 'Subscribe'}
                  </button>
                  <p className="text-[10px] text-slate-400">
                    Read our{' '}
                    <button
                      type="button"
                      onClick={() => setPolicyKey('privacy')}
                      className="underline hover:text-white"
                    >
                      Privacy Policy
                    </button>
                    .
                  </p>
                </form>
              </div>

              {/* 3-Column Links Card */}
              <div className="rounded-2xl border border-white/10 bg-[#0B1D3A]/70 p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs flex-1">
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-[#C59B43] mb-3">
                    Discover Us
                  </h4>
                  <ul className="space-y-2 text-slate-300">
                    <li>
                      <a href="/#services" className="hover:text-white">
                        Three Official Services
                      </a>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setPolicyKey('privacy')}
                        className="hover:text-white"
                      >
                        Privacy Policy
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setPolicyKey('terms')}
                        className="hover:text-white"
                      >
                        Terms &amp; Conditions
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setPolicyKey('cancellation')}
                        className="hover:text-white"
                      >
                        Cancellation Policy
                      </button>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold uppercase tracking-wider text-[#C59B43] mb-3">
                    Resources
                  </h4>
                  <ul className="space-y-2 text-slate-300">
                    <li>
                      <Link to="/guides" className="hover:text-white">
                        Multilingual Guides
                      </Link>
                    </li>
                    <li>
                      <Link to="/hotels" className="hover:text-white">
                        Partner Hotels
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className="hover:text-white">
                        Tourist Registration
                      </Link>
                    </li>
                    <li>
                      <Link to="/login" className="hover:text-white">
                        Sign In / OTP Portal
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold uppercase tracking-wider text-[#C59B43] mb-3">
                    Official Services
                  </h4>
                  <ul className="space-y-2 text-slate-300">
                    <li>
                      <Link to="/plan-your-trip?service=COMPLETE_TOURIST_PACKAGE" className="hover:text-white">
                        Economic Package
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/plan-your-trip?service=PROFESSIONAL_TOURIST_GUIDE"
                        className="hover:text-white"
                      >
                        Professional Package
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/plan-your-trip?service=PREMIUM_LUXURY_EXPERIENCE"
                        className="hover:text-white"
                      >
                        Premium Luxury Package
                      </Link>
                    </li>
                    <li>
                      <a href="tel:112" className="text-red-300 font-semibold hover:text-white">
                        Emergency Police: 112
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Legal & Payment Security Row */}
          <div className="pt-6 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center text-xs">
            <div className="lg:col-span-8 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#C59B43]">
                Platform Coordination &amp; Data Security
              </p>
              <p className="text-slate-300 leading-relaxed">
                IndiaCompanion coordinates foreign tourist arrivals, hotels, multilingual guides,
                vehicles, and 24/7 support through a single Booking ID. Sensitive passport fields are
                encrypted at rest and GPS location sharing is strictly opt-in.
              </p>
            </div>

            <div className="lg:col-span-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#C59B43]">
                Secure Payments
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#0B1D3A] font-bold text-[11px]">
                  <Lock className="w-3.5 h-3.5 text-green-700" /> Stripe / Razorpay Ready
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#152E56] border border-white/20 text-white font-semibold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#C59B43]" /> Backend-Verified Totals
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              © {new Date().getFullYear()} IndiaCompanion Travel Management. All rights reserved.
            </span>
            <span>
              Built for thoughtful travel planning, verified guides, and dependable on-ground safety.
            </span>
          </div>
        </div>
      </div>

      {/* Policy Modal */}
      {policyKey && POLICIES[policyKey] && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white text-[#0B1D3A] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-2">
              <h4 className="font-serif text-lg font-bold">{POLICIES[policyKey].title}</h4>
              <button onClick={() => setPolicyKey(null)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{POLICIES[policyKey].body}</p>
            <div className="text-right pt-2">
              <button
                onClick={() => setPolicyKey(null)}
                className="px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
