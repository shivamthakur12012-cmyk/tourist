import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Globe, KeyRound, Smartphone, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/client';

const COUNTRY_CODES = [
  { code: '+1', label: '+1 (US/CA)' },
  { code: '+44', label: '+44 (UK)' },
  { code: '+33', label: '+33 (France)' },
  { code: '+49', label: '+49 (Germany)' },
  { code: '+39', label: '+39 (Italy)' },
  { code: '+34', label: '+34 (Spain)' },
  { code: '+81', label: '+81 (Japan)' },
  { code: '+61', label: '+61 (Australia)' },
  { code: '+65', label: '+65 (Singapore)' },
  { code: '+971', label: '+971 (UAE)' },
  { code: '+91', label: '+91 (India)' },
];

const DEMO_ACCOUNTS = [
  { label: 'Tourist (Elena)', email: 'elena.rossi@example.com', callingCode: '+39', phone: '3478123456' },
  { label: 'Admin', email: 'admin@indiacompanion.com', callingCode: '+91', phone: '9811000002' },
  { label: 'Super Admin', email: 'superadmin@indiacompanion.com', callingCode: '+91', phone: '9811000001' },
  { label: 'Guide (Aarav)', email: 'guide.aarav@indiacompanion.com', callingCode: '+91', phone: '9811000007' },
  { label: 'Driver (Rajesh)', email: 'driver.rajesh@indiacompanion.com', callingCode: '+91', phone: '9811223344' },
  { label: 'Support', email: 'support@indiacompanion.com', callingCode: '+91', phone: '9811000004' },
  { label: 'Emergency', email: 'emergency@indiacompanion.com', callingCode: '+91', phone: '9811000005' },
];

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, requestOtp, verifyOtp, getDashboardRoute } = useAuth();
  const { addToast } = useToast();

  const [mode, setMode] = useState('otp'); // 'otp' | 'password'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Mobile OTP state
  const [callingCode, setCallingCode] = useState('+39');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtpPreview, setDevOtpPreview] = useState('');
  const [otpDeliveryNote, setOtpDeliveryNote] = useState('');

  const [loading, setLoading] = useState(false);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(email, password);
      addToast(`Welcome back, ${data.user.fullName}!`, 'success');
      const redirect = searchParams.get('redirect');
      navigate(redirect || getDashboardRoute(data.user.role));
    } catch (err) {
      addToast(err.response?.data?.message || 'Sign in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await requestOtp(callingCode, phone);
      setOtpSent(true);
      setDevOtpPreview(data.devOtp || '');
      setOtpDeliveryNote(data.message || '');
      addToast(data.message || 'OTP generated.', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not send OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await verifyOtp(callingCode, phone, otp);
      addToast(`Signed in via Mobile OTP! Welcome, ${data.user.fullName}.`, 'success');
      const redirect = searchParams.get('redirect');
      navigate(redirect || getDashboardRoute(data.user.role));
    } catch (err) {
      addToast(err.response?.data?.message || 'OTP verification failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2D6C3] p-8 shadow-lg space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-[#0B1D3A] text-[#C59B43] flex items-center justify-center mx-auto mb-3">
            {mode === 'otp' ? <Smartphone className="w-6 h-6" /> : <KeyRound className="w-6 h-6" />}
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#0B1D3A]">Sign In to IndiaCompanion</h1>
          <p className="text-xs text-slate-600 mt-1">
            Access your Booking ID, live itinerary, concierge, or operations portal.
          </p>
        </div>

        {/* Auth Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE8DC]">
          <button
            type="button"
            onClick={() => setMode('otp')}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              mode === 'otp' ? 'bg-[#0B1D3A] text-white shadow' : 'text-[#0B1D3A]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Mobile OTP
          </button>
          <button
            type="button"
            onClick={() => setMode('password')}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              mode === 'password' ? 'bg-[#0B1D3A] text-white shadow' : 'text-[#0B1D3A]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Email &amp; Password
          </button>
        </div>

        {mode === 'otp' ? (
          !otpSent ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Registered Mobile Number
                </label>
                <div className="grid grid-cols-5 gap-2">
                  <select
                    value={callingCode}
                    onChange={(e) => setCallingCode(e.target.value)}
                    className="col-span-2 rounded-xl border border-[#E2D6C3] px-2.5 py-2.5 text-xs bg-white"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="3478123456"
                    className="col-span-3 rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#0B1D3A] hover:bg-[#152E56] text-[#FAF8F5] font-semibold text-sm transition"
              >
                {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-xs bg-[#FAF8F5] border border-[#E2D6C3] rounded-xl p-3 space-y-1">
                <p className="font-semibold text-[#0B1D3A]">
                  Verifying: {callingCode} {phone}
                </p>
                {otpDeliveryNote && <p className="text-slate-600">{otpDeliveryNote}</p>}
                {devOtpPreview && (
                  <p className="text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1 font-mono font-bold">
                    Dev Preview OTP: {devOtpPreview}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Enter 6-Digit OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-center tracking-[0.4em] font-mono text-lg font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3 rounded-xl bg-[#0B1D3A] hover:bg-[#152E56] disabled:opacity-50 text-[#FAF8F5] font-semibold text-sm transition"
              >
                {loading ? 'Verifying...' : 'Verify OTP & Sign In'}
              </button>

              <div className="flex justify-between text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp('');
                    setDevOtpPreview('');
                  }}
                  className="hover:underline"
                >
                  Change Mobile Number
                </button>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  className="font-semibold text-[#0B1D3A] hover:underline"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )
        ) : (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#0B1D3A] hover:bg-[#152E56] text-[#FAF8F5] font-semibold text-sm transition"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        <div className="flex items-center justify-between text-xs text-slate-600">
          <Link to="/forgot-password" className="hover:underline">
            Forgot password?
          </Link>
          <Link to="/register" className="font-semibold text-[#0B1D3A] hover:underline">
            New Tourist? Register →
          </Link>
        </div>

        {import.meta.env.DEV && (
          <div className="pt-4 border-t border-[#EFE8DC]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Dev Quick-Fill (Fills Mobile &amp; Email • Password: Password123!)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Password123!');
                    setCallingCode(acc.callingCode);
                    setPhone(acc.phone);
                    setOtpSent(false);
                    setOtp('');
                    setDevOtpPreview('');
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-[#EFE8DC] hover:bg-[#C59B43]/30 text-[#0B1D3A] font-medium"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    countryOfResidence: '',
    nationality: '',
    callingCode: '+1',
    phone: '',
    preferredLanguage: 'English',
    defaultTravelersCount: 2,
    hotelPreference: 'premium',
    emergencyContact: {
      name: '',
      relationship: '',
      callingCode: '+1',
      phone: '',
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      addToast('International tourist account created! Welcome to IndiaCompanion.', 'success');
      navigate('/dashboard');
    } catch (err) {
      addToast(err.response?.data?.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 sm:p-8 shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-[#0B1D3A] text-[#C59B43] flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#0B1D3A]">
              International Tourist Onboarding
            </h1>
            <p className="text-xs text-slate-600">
              We collect only essential details for safe coordination in India.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                placeholder="e.g. Sophie Laurent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                placeholder="sophie@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Country of Residence
              </label>
              <input
                required
                value={form.countryOfResidence}
                onChange={(e) => setForm({ ...form, countryOfResidence: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                placeholder="France"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nationality</label>
              <input
                required
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                placeholder="French"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Preferred Language
              </label>
              <select
                value={form.preferredLanguage}
                onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
              >
                {['English', 'French', 'German', 'Spanish', 'Italian', 'Japanese'].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Calling Code
              </label>
              <select
                value={form.callingCode}
                onChange={(e) => setForm({ ...form, callingCode: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                International Phone Number
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
                placeholder="612345678"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Password (min 8 chars)
              </label>
              <input
                type="password"
                minLength={8}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Hotel Preference
              </label>
              <select
                value={form.hotelPreference}
                onChange={(e) => setForm({ ...form, hotelPreference: e.target.value })}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
              >
                <option value="budget">Budget</option>
                <option value="economy">Economy</option>
                <option value="premium">Premium</option>
                <option value="luxury">Luxury</option>
                <option value="five_star">Five-Star</option>
              </select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Emergency Contact (Back Home)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={form.emergencyContact.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: { ...form.emergencyContact, name: e.target.value },
                  })
                }
                placeholder="Contact Name"
                className="rounded-lg border border-[#E2D6C3] px-3 py-2 text-xs bg-white"
              />
              <input
                value={form.emergencyContact.relationship}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: { ...form.emergencyContact, relationship: e.target.value },
                  })
                }
                placeholder="Relationship"
                className="rounded-lg border border-[#E2D6C3] px-3 py-2 text-xs bg-white"
              />
              <input
                value={form.emergencyContact.phone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    emergencyContact: { ...form.emergencyContact, phone: e.target.value },
                  })
                }
                placeholder="Phone (+code)"
                className="rounded-lg border border-[#E2D6C3] px-3 py-2 text-xs bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#0B1D3A] hover:bg-[#152E56] text-[#FAF8F5] font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <ShieldCheck className="w-4 h-4 text-[#C59B43]" />
            {loading ? 'Creating Account...' : 'Complete Tourist Registration'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { addToast } = useToast();
  const [email, setEmail] = useState('');
  const [devToken, setDevToken] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const requestReset = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      addToast(data.message, 'success');
      if (data.devResetToken) setDevToken(data.devResetToken);
    } catch (err) {
      addToast(err.response?.data?.message || 'Error', 'error');
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/reset-password', { token, newPassword });
      addToast(data.message, 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Reset failed', 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <form
        onSubmit={requestReset}
        className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4"
      >
        <h1 className="font-serif text-xl font-bold text-[#0B1D3A]">Reset Password</h1>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Registered email"
          className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
        />
        <button className="w-full py-2.5 rounded-xl bg-[#0B1D3A] text-white text-sm font-semibold">
          Request Reset Token
        </button>
        {devToken && (
          <p className="text-xs bg-amber-50 p-2 rounded border border-amber-200 break-all">
            Dev Reset Token: <strong>{devToken}</strong>
          </p>
        )}
      </form>

      <form
        onSubmit={submitReset}
        className="bg-white rounded-2xl border border-[#E2D6C3] p-6 space-y-4"
      >
        <h2 className="font-serif text-lg font-bold text-[#0B1D3A]">Apply Reset Token</h2>
        <input
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Paste reset token"
          className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
        />
        <input
          type="password"
          minLength={8}
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="New password (min 8 chars)"
          className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm"
        />
        <button className="w-full py-2.5 rounded-xl bg-[#C59B43] text-[#0B1D3A] text-sm font-bold">
          Confirm Password Reset
        </button>
      </form>
    </div>
  );
}
