const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { z } = require('zod');
const User = require('../models/User');
const Tourist = require('../models/Tourist');
const Guide = require('../models/Guide');
const Driver = require('../models/Driver');
const env = require('../config/env');
const { ROLES } = require('../config/constants');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { authLimiter } = require('../middleware/rateLimiter');
const { encryptText } = require('../utils/encryption');
const { syncLeadToGoogleSheets } = require('../utils/googleSheets');
const { logAudit } = require('../utils/audit');
const {
  createAndDispatchNotification,
  sendEmailIfConfigured,
  sendSmsIfConfigured,
} = require('../utils/notify');

async function getRoleProfile(user) {
  if (user.role === ROLES.TOURIST) {
    return Tourist.findOne({ userId: user._id });
  }
  if (user.role === ROLES.GUIDE) {
    return Guide.findOne({ userId: user._id });
  }
  if (user.role === ROLES.DRIVER) {
    return Driver.findOne({ userId: user._id }).populate('assignedVehicleId');
  }
  return null;
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/[^0-9]/g, '');
}

function hashOtp(userId, otp) {
  return crypto.createHash('sha256').update(`${String(userId)}:${String(otp)}`).digest('hex');
}

const router = express.Router();

function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, sv: user.sessionVersion },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function setAuthCookie(res, token) {
  res.cookie('ic_token', token, {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  countryOfResidence: z.string().min(2).max(100),
  nationality: z.string().min(2).max(100),
  callingCode: z.string().min(1).max(10),
  phone: z.string().min(4).max(25),
  preferredLanguage: z.string().min(2).max(50).optional(),
  defaultTravelersCount: z.number().int().min(1).max(30).optional(),
  preferredDestinations: z.array(z.string()).optional(),
  hotelPreference: z.enum(['budget', 'economy', 'premium', 'luxury', 'five_star']).optional(),
  budgetRange: z
    .object({
      min: z.number().min(0).optional(),
      max: z.number().min(0).optional(),
      currency: z.string().optional(),
    })
    .optional(),
  emergencyContact: z
    .object({
      name: z.string().optional(),
      relationship: z.string().optional(),
      callingCode: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
    })
    .optional(),
});

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const verificationToken = crypto.randomBytes(24).toString('hex');

    const user = await User.create({
      fullName: data.fullName,
      email: data.email.toLowerCase(),
      passwordHash,
      role: ROLES.TOURIST,
      callingCode: data.callingCode,
      phone: data.phone,
      preferredLanguage: data.preferredLanguage || 'English',
      emailVerified: false,
      verificationToken,
      verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const tourist = await Tourist.create({
      userId: user._id,
      fullName: data.fullName,
      countryOfResidence: data.countryOfResidence,
      nationality: data.nationality,
      callingCode: data.callingCode,
      phone: data.phone,
      preferredLanguage: data.preferredLanguage || 'English',
      defaultTravelersCount: data.defaultTravelersCount || 2,
      preferredDestinations: data.preferredDestinations || ['Delhi', 'Agra', 'Jaipur'],
      hotelPreference: data.hotelPreference || 'premium',
      budgetRange: data.budgetRange || { min: 1200, max: 5000, currency: 'USD' },
      emergencyContact: data.emergencyContact || {},
    });

    const token = signAccessToken(user);
    setAuthCookie(res, token);

    await createAndDispatchNotification({
      io: req.app.get('io'),
      userId: user._id,
      userEmail: user.email,
      title: 'Welcome to IndiaCompanion',
      message: `Your international tourist account is ready. Please verify your email (${user.email}).`,
      type: 'registration',
      link: '/dashboard',
      sendEmail: true,
    });

    await syncLeadToGoogleSheets({
      leadId: `REG-${user._id.toString().slice(-6).toUpperCase()}`,
      leadType: 'tourist_registration',
      fullName: data.fullName,
      email: user.email,
      phone: `${data.callingCode} ${data.phone}`.trim(),
      country: data.countryOfResidence,
      interests: data.preferredDestinations || [],
      submittedAt: new Date().toISOString(),
    });

    await logAudit({
      req,
      actor: user,
      action: 'TOURIST_REGISTERED',
      resourceType: 'User',
      resourceId: user._id,
      details: { countryOfResidence: data.countryOfResidence, nationality: data.nationality },
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: user.toSafeJSON(),
      tourist,
      ...(env.NODE_ENV !== 'production' ? { devVerificationToken: verificationToken } : {}),
    });
  })
);

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password', 401);
    }
    if (!user.isActive) {
      throw new AppError('Account is suspended. Contact IndiaCompanion support.', 403);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken(user);
    setAuthCookie(res, token);

    const roleProfile = await getRoleProfile(user);

    await logAudit({
      req,
      actor: user,
      action: 'USER_LOGIN',
      resourceType: 'User',
      resourceId: user._id,
    });

    res.json({
      success: true,
      token,
      user: user.toSafeJSON(),
      roleProfile,
    });
  })
);

const otpRequestSchema = z.object({
  callingCode: z.string().min(1).max(10),
  phone: z.string().min(4).max(25),
});

router.post(
  '/otp/request',
  authLimiter,
  validateBody(otpRequestSchema),
  asyncHandler(async (req, res) => {
    const callingCode = req.body.callingCode.trim();
    const normalizedPhone = normalizePhoneDigits(req.body.phone);
    if (normalizedPhone.length < 4) {
      throw new AppError('Please enter a valid mobile number.', 400);
    }

    const user = await User.findOne({
      callingCode,
      phone: { $in: [normalizedPhone, req.body.phone.trim()] },
    });
    if (!user) {
      throw new AppError(
        'No account is registered with this mobile number. Please register first or sign in with email.',
        404
      );
    }
    if (!user.isActive) {
      throw new AppError('Account is suspended. Contact IndiaCompanion support.', 403);
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    user.otpHash = hashOtp(user._id, otp);
    user.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    user.otpAttempts = 0;
    await user.save();

    const fullNumber = `${callingCode}${normalizedPhone}`;
    const smsRes = await sendSmsIfConfigured({
      to: fullNumber,
      body: `Your IndiaCompanion sign-in OTP is ${otp}. Valid for 5 minutes. Do not share this code.`,
    });

    if (!smsRes.sent && env.NODE_ENV === 'production') {
      throw new AppError(
        'SMS gateway (Twilio) is not configured. Configure TWILIO_* environment variables or use Email sign in.',
        503
      );
    }

    await logAudit({
      req,
      actor: user,
      action: 'OTP_REQUESTED',
      resourceType: 'User',
      resourceId: user._id,
      details: { callingCode, deliveryMode: smsRes.sent ? 'twilio_sms' : 'dev_preview' },
    });

    res.json({
      success: true,
      message: smsRes.sent
        ? `6-digit OTP sent via SMS to ${callingCode} ${normalizedPhone}.`
        : 'Twilio SMS is not configured in .env; generated 6-digit Dev Preview OTP.',
      deliveryMode: smsRes.sent ? 'twilio_sms' : 'dev_preview',
      expiresInSeconds: 300,
      ...(smsRes.sent || env.NODE_ENV === 'production' ? {} : { devOtp: otp }),
    });
  })
);

const otpVerifySchema = z.object({
  callingCode: z.string().min(1).max(10),
  phone: z.string().min(4).max(25),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

router.post(
  '/otp/verify',
  authLimiter,
  validateBody(otpVerifySchema),
  asyncHandler(async (req, res) => {
    const callingCode = req.body.callingCode.trim();
    const normalizedPhone = normalizePhoneDigits(req.body.phone);

    const user = await User.findOne({
      callingCode,
      phone: { $in: [normalizedPhone, req.body.phone.trim()] },
    }).select('+otpHash +otpExpiresAt +otpAttempts');

    if (!user || !user.otpHash || !user.otpExpiresAt) {
      throw new AppError('No active OTP found for this mobile number. Request a new OTP.', 400);
    }
    if (!user.isActive) {
      throw new AppError('Account is suspended. Contact IndiaCompanion support.', 403);
    }
    if (user.otpExpiresAt <= new Date()) {
      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      user.otpAttempts = 0;
      await user.save();
      throw new AppError('OTP has expired. Please request a new code.', 400);
    }
    if ((user.otpAttempts || 0) >= 5) {
      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      await user.save();
      throw new AppError('Too many invalid OTP attempts. Please request a new OTP.', 429);
    }

    const expectedHash = hashOtp(user._id, req.body.otp);
    const match = crypto.timingSafeEqual(
      Buffer.from(user.otpHash, 'hex'),
      Buffer.from(expectedHash, 'hex')
    );

    if (!match) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();
      throw new AppError('Invalid OTP code.', 401);
    }

    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    user.phoneVerified = true;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken(user);
    setAuthCookie(res, token);
    const roleProfile = await getRoleProfile(user);

    await logAudit({
      req,
      actor: user,
      action: 'USER_LOGIN_OTP',
      resourceType: 'User',
      resourceId: user._id,
    });

    res.json({
      success: true,
      token,
      user: user.toSafeJSON(),
      roleProfile,
    });
  })
);

router.post('/logout', (req, res) => {
  res.clearCookie('ic_token');
  res.json({ success: true, message: 'Logged out successfully' });
});

router.post(
  '/logout-all',
  authenticate,
  asyncHandler(async (req, res) => {
    req.user.sessionVersion += 1;
    await req.user.save();
    res.clearCookie('ic_token');
    res.json({ success: true, message: 'All active sessions invalidated.' });
  })
);

router.post(
  '/verify-email',
  validateBody(z.object({ token: z.string().min(10) })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({
      verificationToken: req.body.token,
      verificationExpires: { $gt: new Date() },
    }).select('+verificationToken +verificationExpires');

    if (!user) {
      throw new AppError('Invalid or expired verification token', 400);
    }
    user.emailVerified = true;
    user.verificationToken = undefined;
    user.verificationExpires = undefined;
    await user.save();

    res.json({ success: true, message: 'Email verified successfully.' });
  })
);

router.post(
  '/forgot-password',
  authLimiter,
  validateBody(z.object({ email: z.string().email() })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });
    if (user) {
      const resetToken = crypto.randomBytes(24).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      await sendEmailIfConfigured({
        to: user.email,
        subject: '[IndiaCompanion] Password Reset Request',
        text: `Use this reset token within 60 minutes: ${resetToken}`,
        html: `<p>Use this reset token within 60 minutes: <strong>${resetToken}</strong></p>`,
      });

      return res.json({
        success: true,
        message: 'If that email exists, password reset instructions have been issued.',
        ...(env.NODE_ENV !== 'production' ? { devResetToken: resetToken } : {}),
      });
    }
    res.json({
      success: true,
      message: 'If that email exists, password reset instructions have been issued.',
    });
  })
);

router.post(
  '/reset-password',
  authLimiter,
  validateBody(
    z.object({
      token: z.string().min(10),
      newPassword: z.string().min(8).max(100),
    })
  ),
  asyncHandler(async (req, res) => {
    const hashed = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      throw new AppError('Invalid or expired reset token', 400);
    }

    user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.sessionVersion += 1;
    await user.save();

    res.json({ success: true, message: 'Password reset successful. Please sign in.' });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    let roleProfile = null;
    if (req.user.role === ROLES.TOURIST) {
      roleProfile = await Tourist.findOne({ userId: req.user._id });
    } else if (req.user.role === ROLES.GUIDE) {
      roleProfile = await Guide.findOne({ userId: req.user._id });
    } else if (req.user.role === ROLES.DRIVER) {
      roleProfile = await Driver.findOne({ userId: req.user._id }).populate('assignedVehicleId');
    }

    res.json({
      success: true,
      user: req.user.toSafeJSON(),
      roleProfile,
    });
  })
);

router.put(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const allowedUserFields = ['fullName', 'callingCode', 'phone', 'preferredLanguage', 'avatar'];
    for (const key of allowedUserFields) {
      if (req.body[key] !== undefined) {
        req.user[key] = req.body[key];
      }
    }
    await req.user.save();

    let roleProfile = null;
    if (req.user.role === ROLES.TOURIST) {
      const tourist = await Tourist.findOne({ userId: req.user._id });
      if (tourist) {
        const allowedTourist = [
          'fullName',
          'countryOfResidence',
          'nationality',
          'callingCode',
          'phone',
          'preferredLanguage',
          'defaultTravelersCount',
          'preferredDestinations',
          'hotelPreference',
          'budgetRange',
          'emergencyContact',
        ];
        for (const key of allowedTourist) {
          if (req.body[key] !== undefined) {
            tourist[key] = req.body[key];
          }
        }
        // Sensitive passport number only stored encrypted with last4 visible
        if (req.body.passportNumber) {
          const clean = String(req.body.passportNumber).trim();
          tourist.passportEncrypted = encryptText(clean);
          tourist.passportLast4 = clean.slice(-4);
          if (req.body.passportNationality) tourist.passportNationality = req.body.passportNationality;
          if (req.body.passportExpiryDate) tourist.passportExpiryDate = req.body.passportExpiryDate;
        }
        await tourist.save();
        roleProfile = tourist;
      }
    }

    res.json({
      success: true,
      user: req.user.toSafeJSON(),
      roleProfile,
    });
  })
);

module.exports = router;
