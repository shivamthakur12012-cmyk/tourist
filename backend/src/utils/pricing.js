const env = require('../config/env');

const PROMO_CODES = {
  WELCOME10: { type: 'percent', value: 10, maxDiscount: 350, label: 'International Welcome 10%' },
  GOLDENTRIANGLE: { type: 'fixed', value: 75, label: 'Golden Triangle \$75 Credit' },
};

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function computeDaysBetween(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(1, days);
}

function computeServiceBasePrice(service, durationDays, travelersCount) {
  if (service.pricingUnit === 'per_person') {
    return round2(service.basePrice * travelersCount);
  }
  if (service.pricingUnit === 'per_day') {
    return round2(service.basePrice * durationDays);
  }
  return round2(service.basePrice);
}

function computeAddonMultiplier(pricingUnit, durationDays, travelersCount) {
  switch (pricingUnit) {
    case 'per_person':
      return travelersCount;
    case 'per_day':
      return durationDays;
    case 'per_night':
      return Math.max(1, durationDays - 1);
    case 'per_vehicle':
    case 'per_booking':
    case 'per_hour':
    default:
      return 1;
  }
}

/**
 * Authoritative backend price calculator.
 * Never accepts prices from client payloads.
 */
function calculateBookingQuote({
  service,
  addonsCatalog,
  selectedAddons = [],
  travelStartDate,
  travelEndDate,
  travelersCount = 2,
  discountCode = '',
  taxRate = env.DEFAULT_TAX_RATE,
}) {
  const durationDays = computeDaysBetween(travelStartDate, travelEndDate);
  const travelers = Math.max(1, Math.min(30, Number(travelersCount) || 1));

  const mainPackagePrice = computeServiceBasePrice(service, durationDays, travelers);

  const catalogById = new Map(addonsCatalog.map((a) => [String(a._id), a]));
  const seenOnePerBooking = new Set();
  const resolvedAddons = [];
  let addonsTotal = 0;

  for (const item of selectedAddons) {
    const addonId = String(item.addonId || item._id || '');
    const addon = catalogById.get(addonId);
    if (!addon) {
      const err = new Error(`Optional add-on not found: ${addonId}`);
      err.statusCode = 400;
      throw err;
    }
    if (!addon.isActive || !addon.isAvailable) {
      const err = new Error(`Optional add-on "${addon.name}" is currently unavailable.`);
      err.statusCode = 400;
      throw err;
    }
    if (!addon.applicableServices.includes(service.code)) {
      const err = new Error(
        `Add-on "${addon.name}" is not applicable to service ${service.name}.`
      );
      err.statusCode = 400;
      throw err;
    }
    if (addon.isOnePerBooking) {
      if (seenOnePerBooking.has(addonId)) {
        const err = new Error(`Duplicate one-per-booking add-on "${addon.name}" is not allowed.`);
        err.statusCode = 400;
        throw err;
      }
      seenOnePerBooking.add(addonId);
    }

    const qty = addon.isOnePerBooking
      ? 1
      : Math.max(1, Math.min(addon.maxQuantity || 10, Number(item.quantity) || 1));

    // Prevent charging for items explicitly marked as included in main package features
    const alreadyIncluded = (service.features || []).some(
      (f) => f.trim().toLowerCase() === addon.name.trim().toLowerCase()
    );
    if (alreadyIncluded) {
      const err = new Error(
        `"${addon.name}" is already included in ${service.name} and cannot be billed separately.`
      );
      err.statusCode = 400;
      throw err;
    }

    const multiplier = computeAddonMultiplier(addon.pricingUnit, durationDays, travelers);
    const lineSubtotal = round2(addon.price * qty * multiplier);
    addonsTotal = round2(addonsTotal + lineSubtotal);

    resolvedAddons.push({
      addon,
      quantity: qty,
      multiplier,
      unitPrice: addon.price,
      pricingUnit: addon.pricingUnit,
      lineSubtotal,
    });
  }

  const subtotal = round2(mainPackagePrice + addonsTotal);

  let discountAmount = 0;
  let appliedDiscountCode = '';
  const code = String(discountCode || '').trim().toUpperCase();
  if (code && PROMO_CODES[code]) {
    const promo = PROMO_CODES[code];
    appliedDiscountCode = code;
    if (promo.type === 'percent') {
      discountAmount = Math.min(
        promo.maxDiscount || subtotal,
        round2((subtotal * promo.value) / 100)
      );
    } else {
      discountAmount = Math.min(subtotal, promo.value);
    }
  }

  const taxableBase = Math.max(0, round2(subtotal - discountAmount));
  const taxAmount = round2(taxableBase * taxRate);
  const finalAmount = round2(taxableBase + taxAmount);

  // Distribute tax proportionally onto resolvedAddons for line-level auditability
  const resolvedAddonsWithTax = resolvedAddons.map((r) => {
    const proportion = subtotal > 0 ? r.lineSubtotal / subtotal : 0;
    const itemDiscount = round2(discountAmount * proportion);
    const itemTax = round2((r.lineSubtotal - itemDiscount) * taxRate);
    const itemFinal = round2(r.lineSubtotal - itemDiscount + itemTax);
    return {
      ...r,
      discountAmount: itemDiscount,
      taxAmount: itemTax,
      finalAmount: itemFinal,
    };
  });

  return {
    durationDays,
    travelersCount: travelers,
    currency: service.currency || env.DEFAULT_CURRENCY,
    mainPackagePrice,
    addonsTotal,
    subtotal,
    taxRate,
    taxAmount,
    discountCode: appliedDiscountCode,
    discountAmount,
    finalAmount,
    resolvedAddons: resolvedAddonsWithTax,
  };
}

module.exports = {
  calculateBookingQuote,
  computeDaysBetween,
  round2,
  PROMO_CODES,
};
