import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, Menu, X, PhoneCall, User, LogOut, Compass, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTripCart } from '../context/TripCartContext';

export default function Navbar() {
  const { user, logout, getDashboardRoute } = useAuth();
  const { quote, cart, setDrawerOpen } = useTripCart();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const addonCount = Object.keys(cart || {}).length;

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0B1D3A]/95 backdrop-blur border-b border-[#C59B43]/30 text-[#FAF8F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-full bg-[#C59B43] text-[#0B1D3A] flex items-center justify-center font-serif font-bold text-lg shadow">
            IC
          </div>
          <div>
            <span className="font-serif text-xl font-semibold tracking-wide text-[#FAF8F5]">
              IndiaCompanion
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-[#C59B43]">
              Foreign Tourist Concierge
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-4 lg:gap-5 text-xs lg:text-sm font-medium whitespace-nowrap">
          <Link to="/#services" className="hover:text-[#C59B43] transition whitespace-nowrap">
            Our Services
          </Link>
          <Link to="/plan-your-trip" className="hover:text-[#C59B43] transition whitespace-nowrap">
            Plan Your Trip
          </Link>
          <Link to="/guides" className="hover:text-[#C59B43] transition whitespace-nowrap">
            Verified Guides
          </Link>
          <Link to="/hotels" className="hover:text-[#C59B43] transition whitespace-nowrap">
            Hotels
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#152E56] hover:bg-[#1e3c6e] border border-[#C59B43]/50 text-[#FAF8F5] text-xs font-semibold transition whitespace-nowrap"
            title="Open Trip Payment Summary"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#C59B43]" />
            <span>
              Trip Payment {quote ? `($${quote.finalAmount.toFixed(0)})` : ''}
            </span>
            {addonCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#C59B43] text-[#0B1D3A] text-[10px] font-bold">
                +{addonCount}
              </span>
            )}
          </button>
          <a
            href="tel:112"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-600/90 hover:bg-red-600 text-white text-xs font-semibold whitespace-nowrap"
            title="Direct Indian Emergency Police / Rescue Line (works natively without login)"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            SOS 112
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-2.5 whitespace-nowrap">
          {user ? (
            <>
              <Link
                to={getDashboardRoute()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#C59B43] text-[#0B1D3A] font-semibold text-xs lg:text-sm hover:bg-[#d6ad54] transition whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                {user.role === 'tourist' ? 'My Dashboard' : `${user.role.replace('_', ' ')} Portal`}
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl border border-white/20 hover:bg-white/10 transition"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-xs lg:text-sm font-medium text-[#FAF8F5] hover:text-[#C59B43] transition whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-xl bg-[#C59B43] text-[#0B1D3A] text-xs lg:text-sm font-semibold hover:bg-[#d6ad54] transition whitespace-nowrap"
              >
                Tourist Registration
              </Link>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#152E56] border border-[#C59B43]/50 text-[#FAF8F5] text-xs font-semibold"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#C59B43]" />
            {quote ? `$${quote.finalAmount.toFixed(0)}` : 'Pay'}
          </button>
          <a
            href="tel:112"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            112
          </a>
          <button
            onClick={() => setOpen(!open)}
            className="p-2 rounded-lg border border-white/20"
            aria-label="Toggle Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-[#0B1D3A] border-t border-white/10 px-4 py-4 space-y-3 text-sm">
          <Link to="/plan-your-trip" onClick={() => setOpen(false)} className="block py-1.5">
            Plan Your Trip
          </Link>
          <Link to="/guides" onClick={() => setOpen(false)} className="block py-1.5">
            Verified Multilingual Guides
          </Link>
          <Link to="/hotels" onClick={() => setOpen(false)} className="block py-1.5">
            Verified Partner Hotels
          </Link>
          {user ? (
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              <Link
                to={getDashboardRoute()}
                onClick={() => setOpen(false)}
                className="w-full text-center py-2.5 rounded-xl bg-[#C59B43] text-[#0B1D3A] font-semibold"
              >
                <User className="w-4 h-4 inline mr-1.5" />
                Open Portal ({user.fullName})
              </Link>
              <button
                onClick={handleLogout}
                className="w-full py-2 rounded-xl border border-white/20 text-white"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-white/10 flex gap-2">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="flex-1 text-center py-2 rounded-xl border border-white/20"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="flex-1 text-center py-2 rounded-xl bg-[#C59B43] text-[#0B1D3A] font-semibold"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
