import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  X,
  Loader2,
  Tag,
  AlertCircle,
  CreditCard,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useTripCart } from '../context/TripCartContext';
import { useAuth } from '../context/AuthContext';

export default function TripPaymentDrawer() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    drawerOpen,
    setDrawerOpen,
    currentService,
    quote,
    quoteLoading,
    discountCode,
    setDiscountCode,
    removeFromCart,
    cancellationPolicyAccepted,
    setCancellationPolicyAccepted,
    termsAccepted,
    setTermsAccepted,
    gatewayConfig,
    paying,
    confirmAndPay,
    activatePlanner,
  } = useTripCart();

  useEffect(() => {
    if (drawerOpen) activatePlanner();
  }, [drawerOpen, activatePlanner]);

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 flex justify-end">
      <div className="bg-white w-full max-w-md h-full overflow-y-auto p-6 shadow-2xl flex flex-col justify-between space-y-5">
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#C59B43]" />
              <h2 className="font-serif text-xl font-bold text-[#0B1D3A]">
                Trip Payment Summary
              </h2>
              {quoteLoading && <Loader2 className="w-4 h-4 animate-spin text-[#C59B43]" />}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="w-8 h-8 rounded-full bg-[#EFE8DC] text-[#0B1D3A] flex items-center justify-center"
              aria-label="Close Trip Payment Summary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {quote ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <div>
                  <p className="font-semibold text-[#0B1D3A]">{currentService?.name}</p>
                  <p className="text-xs text-slate-500">
                    {quote.durationDays} days • {quote.travelersCount} travelers
                  </p>
                </div>
                <span className="font-bold">${quote.mainPackagePrice.toFixed(2)}</span>
              </div>

              {quote.resolvedAddons?.length > 0 && (
                <div className="pt-2 border-t border-[#EFE8DC] space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Optional Selected Services
                  </p>
                  {quote.resolvedAddons.map((item) => (
                    <div
                      key={item.addonId}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-700 flex-1">
                        {item.name} (x{item.quantity * item.multiplier})
                      </span>
                      <span className="font-semibold">${item.lineSubtotal.toFixed(2)}</span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.addonId)}
                        className="text-red-500 hover:text-red-700"
                        title="Remove add-on"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-[#EFE8DC]">
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1 mb-1">
                  <Tag className="w-3.5 h-3.5 text-[#C59B43]" /> Promo Code (Try WELCOME10)
                </label>
                <input
                  type="text"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  placeholder="Enter promo code"
                  className="w-full rounded-lg border border-[#E2D6C3] px-3 py-2 text-xs uppercase"
                />
              </div>

              <div className="pt-3 border-t border-[#EFE8DC] space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>${quote.subtotal.toFixed(2)}</span>
                </div>
                {quote.discountAmount > 0 && (
                  <div className="flex justify-between text-green-700 font-semibold">
                    <span>Discount ({quote.discountCode})</span>
                    <span>-${quote.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Taxes &amp; GST ({Math.round(quote.taxRate * 100)}%)</span>
                  <span>${quote.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#0B1D3A] pt-2 border-t border-[#EFE8DC]">
                  <span>Final Payable Amount</span>
                  <span>${quote.finalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Calculating your package quote...</p>
          )}

          <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-[#EFE8DC]">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cancellationPolicyAccepted}
                onChange={(e) => setCancellationPolicyAccepted(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I accept the flexible cancellation policy (free cancellation up to 72 hours before
                arrival).
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5"
              />
              <span>I accept IndiaCompanion terms &amp; international visitor guidelines.</span>
            </label>
          </div>

          {gatewayConfig && (
            <div className="text-[11px] bg-[#FAF8F5] border border-[#E2D6C3] rounded-xl p-3 text-slate-600 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#C59B43] shrink-0 mt-0.5" />
              <span>
                {gatewayConfig.stripeConfigured
                  ? 'Secured via Stripe International Payments.'
                  : gatewayConfig.razorpayConfigured
                  ? 'Secured via Razorpay.'
                  : 'Sandbox Test Payment Mode active (no live gateway keys in .env).'}
              </span>
            </div>
          )}

          {!user && (
            <div className="text-xs bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900">
              <Link
                to="/login?redirect=/plan-your-trip"
                onClick={() => setDrawerOpen(false)}
                className="font-bold underline"
              >
                Sign in
              </Link>{' '}
              or{' '}
              <Link
                to="/register"
                onClick={() => setDrawerOpen(false)}
                className="font-bold underline"
              >
                Register as a Foreign Tourist
              </Link>{' '}
              to pay &amp; receive your central Booking ID.
            </div>
          )}
        </div>

        <div className="space-y-2.5 pt-4 border-t border-[#EFE8DC]">
          <Link
            to="/plan-your-trip"
            onClick={() => setDrawerOpen(false)}
            className="block w-full text-center py-2.5 rounded-xl border border-[#E2D6C3] text-xs font-semibold text-[#0B1D3A] hover:bg-[#FAF8F5]"
          >
            Edit Trip &amp; Add-ons
          </Link>
          <button
            type="button"
            disabled={paying || !quote}
            onClick={() => confirmAndPay(navigate, false)}
            className="w-full py-3.5 px-4 rounded-xl bg-[#0B1D3A] hover:bg-[#152E56] disabled:opacity-50 text-[#FAF8F5] font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition"
          >
            <CreditCard className="w-4 h-4 text-[#C59B43]" />
            {paying
              ? 'Processing Booking & Payment...'
              : `Confirm & Pay $${quote ? quote.finalAmount.toFixed(2) : '0.00'}`}
          </button>
          <p className="text-[11px] text-center text-slate-500 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
            Backend-verified pricing &amp; idempotent payment protection
          </p>
        </div>
      </div>
    </div>
  );
}
