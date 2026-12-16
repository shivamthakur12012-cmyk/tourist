const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const Stripe = require('stripe');
const Razorpay = require('razorpay');
const Payment = require('../models/Payment');
const Refund = require('../models/Refund');
const Booking = require('../models/Booking');
const BookingService = require('../models/BookingService');
const BookingAddon = require('../models/BookingAddon');
const Invoice = require('../models/Invoice');
const Tourist = require('../models/Tourist');
const { ADMIN_ROLES, ROLES } = require('../config/constants');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { generateInvoiceNumber } = require('../utils/generators');
const { round2 } = require('../utils/pricing');
const { logAudit } = require('../utils/audit');
const { createAndDispatchNotification } = require('../utils/notify');
const env = require('../config/env');

const router = express.Router();

function getStripeClient() {
  return env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;
}

function getRazorpayClient() {
  return env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
    ? new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET })
    : null;
}

// Mark payment verified atomically & keep deliveryStatus strictly separate from paymentStatus
async function finalizeVerifiedPayment({ payment, gatewayPaymentId, signatureVerified, webhookVerified, io, actor }) {
  if (payment.status === 'paid') {
    return { alreadyProcessed: true, payment };
  }

  payment.status = 'paid';
  payment.gatewayPaymentId = gatewayPaymentId || payment.gatewayPaymentId;
  payment.gatewaySignatureVerified = Boolean(signatureVerified);
  if (webhookVerified) payment.webhookVerified = true;
  payment.paidAt = new Date();
  payment.auditHistory.push({
    status: 'paid',
    note: `Verified via ${payment.gateway}`,
  });
  await payment.save();

  const booking = await Booking.findById(payment.bookingId);
  if (!booking) throw new AppError('Booking linked to payment not found', 404);

  if (payment.paymentType === 'initial_booking') {
    booking.pricing.paidAmount = round2((booking.pricing.paidAmount || 0) + payment.amount);
    booking.paymentStatus = 'paid';
    if (booking.bookingStatus === 'pending_payment') {
      booking.bookingStatus = 'confirmed';
    }
    booking.timeline.push({
      event: 'PAYMENT_CONFIRMED',
      description: `Initial payment of ${payment.currency} ${payment.amount} confirmed (${payment.gateway}).`,
      actorId: actor?._id || booking.userId,
      actorRole: actor?.role || 'system',
    });
    await booking.save();

    // Update paymentStatus on BookingService & initial BookingAddons WITHOUT marking delivered!
    await BookingService.updateMany(
      { bookingId: booking._id },
      { $set: { paymentStatus: 'paid' } }
    );
    await BookingAddon.updateMany(
      { bookingId: booking._id, isPostBookingUpgrade: false },
      { $set: { paymentStatus: 'paid' } }
    );

    await Invoice.findOneAndUpdate(
      { bookingId: booking._id, invoiceType: 'initial' },
      {
        $set: {
          paymentId: payment._id,
          paidAmount: booking.pricing.paidAmount,
          paymentStatus: 'paid',
        },
      }
    );
  } else if (payment.paymentType === 'addon_upgrade' && payment.addonIds?.length) {
    const addons = await BookingAddon.find({ _id: { $in: payment.addonIds } });
    let addonSum = 0;
    let addonTax = 0;
    for (const a of addons) {
      a.paymentStatus = 'paid';
      a.touristApprovalStatus = 'approved';
      await a.save();
      addonSum = round2(addonSum + a.unitPrice * a.quantity * a.multiplier);
      addonTax = round2(addonTax + a.taxAmount);
    }
    booking.pricing.addonsTotal = round2(booking.pricing.addonsTotal + addonSum);
    booking.pricing.subtotal = round2(booking.pricing.subtotal + addonSum);
    booking.pricing.taxAmount = round2(booking.pricing.taxAmount + addonTax);
    booking.pricing.finalAmount = round2(booking.pricing.finalAmount + payment.amount);
    booking.pricing.paidAmount = round2(booking.pricing.paidAmount + payment.amount);
    booking.timeline.push({
      event: 'ADDON_UPGRADE_PAID',
      description: `Supplemental add-on payment of ${payment.currency} ${payment.amount} confirmed.`,
      actorId: actor?._id || booking.userId,
      actorRole: actor?.role || 'system',
    });
    await booking.save();

    // Preserve original initial invoice and create supplemental invoice
    const tourist = await Tourist.findById(booking.touristId);
    await Invoice.create({
      invoiceNumber: generateInvoiceNumber(),
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      userId: booking.userId,
      paymentId: payment._id,
      invoiceType: 'addon_supplemental',
      billingDetails: {
        fullName: tourist?.fullName || '',
        countryOfResidence: tourist?.countryOfResidence || '',
        nationality: tourist?.nationality || '',
        phone: tourist ? `${tourist.callingCode} ${tourist.phone}` : '',
      },
      lineItems: addons.map((a) => ({
        label: a.addonNameSnapshot,
        category: a.categorySnapshot,
        quantity: a.quantity * a.multiplier,
        unitPrice: a.unitPrice,
        pricingUnit: a.pricingUnit,
        totalPrice: round2(a.unitPrice * a.quantity * a.multiplier),
      })),
      currency: payment.currency,
      subtotal: addonSum,
      taxRate: booking.pricing.taxRate,
      taxAmount: addonTax,
      discountAmount: 0,
      totalAmount: payment.amount,
      paidAmount: payment.amount,
      paymentStatus: 'paid',
    });
  }

  await createAndDispatchNotification({
    io,
    userId: booking.userId,
    bookingId: booking._id,
    bookingCode: booking.bookingCode,
    title: 'Booking Payment Confirmed',
    message: `Payment of ${payment.currency} ${payment.amount} received for booking ${booking.bookingCode}.`,
    type: 'payment',
    link: `/dashboard?booking=${booking.bookingCode}`,
    sendEmail: true,
  });

  if (io) {
    io.to(`booking:${booking._id}`).emit('booking:confirmed', {
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      paymentStatus: 'paid',
      bookingStatus: booking.bookingStatus,
    });
  }

  return { alreadyProcessed: false, payment, booking };
}

// Check configured payment gateways honestly
router.get('/gateway-config', (_req, res) => {
  res.json({
    success: true,
    preferredGateway: env.PAYMENT_GATEWAY,
    stripeConfigured: Boolean(env.STRIPE_SECRET_KEY),
    razorpayConfigured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
    razorpayKeyId: env.RAZORPAY_KEY_ID || null,
    sandboxAvailable: env.NODE_ENV !== 'production',
    note:
      !env.STRIPE_SECRET_KEY && !env.RAZORPAY_KEY_ID
        ? 'No live payment gateway credentials configured in .env. Using explicit Sandbox Test Mode for development.'
        : 'Configured gateway credentials active.',
  });
});

// Initiate Payment (recalculates amount strictly from DB Booking / BookingAddons)
const initiateSchema = z.object({
  bookingId: z.string(),
  paymentType: z.enum(['initial_booking', 'addon_upgrade']).default('initial_booking'),
  addonIds: z.array(z.string()).optional(),
  gateway: z.enum(['stripe', 'razorpay', 'sandbox_card']).optional(),
  idempotencyKey: z.string().min(8),
});

router.post(
  '/initiate',
  authenticate,
  authorize(ROLES.TOURIST, ...ADMIN_ROLES),
  validateBody(initiateSchema),
  asyncHandler(async (req, res) => {
    const { bookingId, paymentType, addonIds, gateway, idempotencyKey } = req.body;

    // Idempotency guard
    const existingPayment = await Payment.findOne({ idempotencyKey });
    if (existingPayment) {
      return res.json({ success: true, payment: existingPayment, idempotentReplay: true });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError('Booking not found', 404);
    if (req.user.role === ROLES.TOURIST && String(booking.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }
    if (booking.bookingStatus === 'cancelled') {
      throw new AppError('Cannot pay for a cancelled booking', 400);
    }

    let amountToCharge = 0;
    let resolvedAddonIds = [];

    if (paymentType === 'initial_booking') {
      if (booking.paymentStatus === 'paid') {
        throw new AppError('Initial booking payment has already been completed.', 409);
      }
      amountToCharge = booking.pricing.finalAmount;
    } else {
      if (!addonIds?.length) {
        throw new AppError('Select at least one approved add-on to pay for.', 400);
      }
      const addons = await BookingAddon.find({
        _id: { $in: addonIds },
        bookingId: booking._id,
        paymentStatus: { $ne: 'paid' },
        touristApprovalStatus: 'approved',
      });
      if (!addons.length) {
        throw new AppError('No unpaid approved add-ons found.', 400);
      }
      amountToCharge = round2(addons.reduce((s, a) => s + a.finalAmount, 0));
      resolvedAddonIds = addons.map((a) => a._id);
    }

    const chosenGateway =
      gateway ||
      (env.STRIPE_SECRET_KEY
        ? 'stripe'
        : env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
        ? 'razorpay'
        : 'sandbox_card');

    let gatewayOrderId = '';
    let clientSecret = null;

    if (chosenGateway === 'stripe') {
      const stripe = getStripeClient();
      if (!stripe) {
        throw new AppError('Stripe is not configured. Set STRIPE_SECRET_KEY in backend .env.', 400);
      }
      const intent = await stripe.paymentIntents.create(
        {
          amount: Math.round(amountToCharge * 100),
          currency: (booking.pricing.currency || 'USD').toLowerCase(),
          metadata: { bookingId: String(booking._id), bookingCode: booking.bookingCode, paymentType },
        },
        { idempotencyKey }
      );
      gatewayOrderId = intent.id;
      clientSecret = intent.client_secret;
    } else if (chosenGateway === 'razorpay') {
      const rzp = getRazorpayClient();
      if (!rzp) {
        throw new AppError(
          'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend .env.',
          400
        );
      }
      const order = await rzp.orders.create({
        amount: Math.round(amountToCharge * 100),
        currency: booking.pricing.currency || 'USD',
        receipt: `${booking.bookingCode}-${Date.now()}`,
      });
      gatewayOrderId = order.id;
    } else {
      if (env.NODE_ENV === 'production') {
        throw new AppError('Sandbox card payments are disabled in production.', 403);
      }
      gatewayOrderId = `sbx_ord_${crypto.randomBytes(8).toString('hex')}`;
    }

    const payment = await Payment.create({
      bookingId: booking._id,
      bookingCode: booking.bookingCode,
      userId: booking.userId,
      paymentType,
      gateway: chosenGateway,
      amount: amountToCharge,
      currency: booking.pricing.currency || 'USD',
      taxBreakdown: {
        subtotal: booking.pricing.subtotal,
        taxRate: booking.pricing.taxRate,
        taxAmount: booking.pricing.taxAmount,
        discountAmount: booking.pricing.discountAmount,
      },
      idempotencyKey,
      gatewayOrderId,
      status: 'initiated',
      addonIds: resolvedAddonIds,
      auditHistory: [{ status: 'initiated', note: `Initiated via ${chosenGateway}` }],
    });

    res.status(201).json({
      success: true,
      payment,
      clientSecret,
      razorpayKeyId: chosenGateway === 'razorpay' ? env.RAZORPAY_KEY_ID : null,
    });
  })
);

// Verify Payment on Backend
const verifySchema = z.object({
  paymentId: z.string(),
  gatewayPaymentId: z.string().optional(),
  gatewayOrderId: z.string().optional(),
  gatewaySignature: z.string().optional(),
  simulateFailure: z.boolean().optional(),
});

router.post(
  '/verify',
  authenticate,
  validateBody(verifySchema),
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.body.paymentId);
    if (!payment) throw new AppError('Payment record not found', 404);
    if (req.user.role === ROLES.TOURIST && String(payment.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }

    if (req.body.simulateFailure) {
      payment.status = 'failed';
      payment.failureReason = 'Simulated payment authorization decline';
      payment.auditHistory.push({ status: 'failed', note: payment.failureReason });
      await payment.save();
      return res.status(402).json({ success: false, message: 'Payment failed', payment });
    }

    let signatureVerified = false;
    let gatewayPaymentId = req.body.gatewayPaymentId || '';

    if (payment.gateway === 'stripe') {
      const stripe = getStripeClient();
      if (!stripe) throw new AppError('Stripe not configured', 400);
      const intent = await stripe.paymentIntents.retrieve(payment.gatewayOrderId);
      if (intent.status !== 'succeeded') {
        throw new AppError(`Stripe PaymentIntent status is ${intent.status}`, 400);
      }
      signatureVerified = true;
      gatewayPaymentId = intent.id;
    } else if (payment.gateway === 'razorpay') {
      if (!env.RAZORPAY_KEY_SECRET) throw new AppError('Razorpay not configured', 400);
      const expected = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${payment.gatewayOrderId}|${req.body.gatewayPaymentId}`)
        .digest('hex');
      if (expected !== req.body.gatewaySignature) {
        payment.status = 'failed';
        payment.failureReason = 'Invalid Razorpay signature';
        await payment.save();
        throw new AppError('Payment signature verification failed', 400);
      }
      signatureVerified = true;
    } else if (payment.gateway === 'sandbox_card') {
      if (env.NODE_ENV === 'production') {
        throw new AppError('Sandbox mode disabled in production', 403);
      }
      signatureVerified = true;
      gatewayPaymentId = gatewayPaymentId || `sbx_pay_${crypto.randomBytes(6).toString('hex')}`;
    }

    const result = await finalizeVerifiedPayment({
      payment,
      gatewayPaymentId,
      signatureVerified,
      webhookVerified: false,
      io: req.app.get('io'),
      actor: req.user,
    });

    await logAudit({
      req,
      action: 'PAYMENT_VERIFIED',
      resourceType: 'Payment',
      resourceId: payment._id,
      bookingId: payment.bookingId,
      details: { amount: payment.amount, gateway: payment.gateway, alreadyProcessed: result.alreadyProcessed },
    });

    res.json({ success: true, ...result });
  })
);

// Webhook endpoints (with signature verification & idempotency)
router.post(
  '/webhook/stripe',
  express.raw({ type: 'application/json' }),
  asyncHandler(async (req, res) => {
    const stripe = getStripeClient();
    if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
      return res.status(400).json({ success: false, message: 'Stripe webhook not configured' });
    }
    const sig = req.headers['stripe-signature'];
    const event = stripe.webhooks.constructEvent(req.body, sig, env.STRIPE_WEBHOOK_SECRET);

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object;
      const payment = await Payment.findOne({ gatewayOrderId: intent.id });
      if (payment) {
        await finalizeVerifiedPayment({
          payment,
          gatewayPaymentId: intent.id,
          signatureVerified: true,
          webhookVerified: true,
          io: req.app.get('io'),
        });
      }
    }
    res.json({ received: true });
  })
);

router.post(
  '/webhook/razorpay',
  asyncHandler(async (req, res) => {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      return res.status(400).json({ success: false, message: 'Razorpay webhook not configured' });
    }
    const sig = req.headers['x-razorpay-signature'];
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (sig !== expected) {
      throw new AppError('Invalid Razorpay webhook signature', 400);
    }

    const orderId = req.body?.payload?.payment?.entity?.order_id;
    const payId = req.body?.payload?.payment?.entity?.id;
    if (req.body.event === 'payment.captured' && orderId) {
      const payment = await Payment.findOne({ gatewayOrderId: orderId });
      if (payment) {
        await finalizeVerifiedPayment({
          payment,
          gatewayPaymentId: payId,
          signatureVerified: true,
          webhookVerified: true,
          io: req.app.get('io'),
        });
      }
    }
    res.json({ received: true });
  })
);

// Refund Processing (Admin)
router.post(
  '/:paymentId/refund',
  authenticate,
  authorize(...ADMIN_ROLES),
  validateBody(z.object({ amount: z.number().positive(), reason: z.string().min(3) })),
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment || !['paid', 'partially_refunded'].includes(payment.status)) {
      throw new AppError('Only paid transactions can be refunded.', 400);
    }

    const existingRefunds = await Refund.find({ paymentId: payment._id, status: 'processed' });
    const refundedSoFar = existingRefunds.reduce((s, r) => s + r.amount, 0);
    if (refundedSoFar + req.body.amount > payment.amount) {
      throw new AppError('Refund amount exceeds remaining refundable balance.', 400);
    }

    let gatewayRefundId = `sbx_ref_${crypto.randomBytes(6).toString('hex')}`;
    if (payment.gateway === 'stripe') {
      const stripe = getStripeClient();
      if (!stripe) throw new AppError('Stripe not configured for refund', 400);
      const r = await stripe.refunds.create({
        payment_intent: payment.gatewayOrderId,
        amount: Math.round(req.body.amount * 100),
      });
      gatewayRefundId = r.id;
    } else if (payment.gateway === 'razorpay') {
      const rzp = getRazorpayClient();
      if (!rzp) throw new AppError('Razorpay not configured for refund', 400);
      const r = await rzp.payments.refund(payment.gatewayPaymentId, {
        amount: Math.round(req.body.amount * 100),
      });
      gatewayRefundId = r.id;
    }

    const refund = await Refund.create({
      paymentId: payment._id,
      bookingId: payment.bookingId,
      bookingCode: payment.bookingCode,
      amount: req.body.amount,
      currency: payment.currency,
      reason: req.body.reason,
      gatewayRefundId,
      status: 'processed',
      processedBy: req.user._id,
      processedAt: new Date(),
    });

    const totalRefunded = round2(refundedSoFar + req.body.amount);
    payment.status = totalRefunded >= payment.amount ? 'refunded' : 'partially_refunded';
    payment.auditHistory.push({
      status: payment.status,
      note: `Refund of ${payment.currency} ${req.body.amount}: ${req.body.reason}`,
    });
    await payment.save();

    const booking = await Booking.findById(payment.bookingId);
    if (booking) {
      booking.paymentStatus = payment.status;
      booking.timeline.push({
        event: 'REFUND_PROCESSED',
        description: `Refund of ${payment.currency} ${req.body.amount} processed (${req.body.reason}).`,
        actorId: req.user._id,
        actorRole: req.user.role,
      });
      await booking.save();
    }

    await logAudit({
      req,
      action: 'REFUND_PROCESSED',
      resourceType: 'Refund',
      resourceId: refund._id,
      bookingId: payment.bookingId,
      details: { amount: req.body.amount, reason: req.body.reason },
    });

    res.status(201).json({ success: true, refund, payment });
  })
);

// List Payments & Invoices
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const filter = ADMIN_ROLES.includes(req.user.role) ? {} : { userId: req.user._id };
    if (req.query.bookingId) filter.bookingId = req.query.bookingId;
    const payments = await Payment.find(filter).sort({ createdAt: -1 }).limit(100);
    const refunds = ADMIN_ROLES.includes(req.user.role)
      ? await Refund.find().sort({ createdAt: -1 }).limit(50)
      : await Refund.find({ bookingId: { $in: payments.map((p) => p.bookingId) } });
    res.json({ success: true, payments, refunds });
  })
);

router.get(
  '/invoices',
  authenticate,
  asyncHandler(async (req, res) => {
    const filter = ADMIN_ROLES.includes(req.user.role) ? {} : { userId: req.user._id };
    if (req.query.bookingId) filter.bookingId = req.query.bookingId;
    const invoices = await Invoice.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, invoices });
  })
);

router.get(
  '/invoices/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new AppError('Invoice not found', 404);
    if (!ADMIN_ROLES.includes(req.user.role) && String(invoice.userId) !== String(req.user._id)) {
      throw new AppError('Forbidden', 403);
    }
    res.json({ success: true, invoice });
  })
);

module.exports = router;
