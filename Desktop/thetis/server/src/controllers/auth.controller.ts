import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import { env, integrationStatus } from '../config/env';
import { User } from '../models/User';
import { sendEmail } from '../services/email.service';
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../services/token.service';
import { AppError } from '../utils/errors';

const isProd = env.NODE_ENV === 'production';

function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie('thetis_access', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 15 * 60 * 1000,
    path: '/',
  });
  res.cookie('thetis_refresh', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

function clearAuthCookies(res: Response): void {
  res.clearCookie('thetis_access', { path: '/' });
  res.clearCookie('thetis_refresh', { path: '/api/auth' });
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password, timezone } = req.body as {
      name: string;
      email: string;
      password: string;
      timezone: string;
    };

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      timezone: timezone || 'UTC',
    });

    const payload = { userId: String(user._id), email: user.email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    res.status(201).json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as { email: string; password: string };
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const payload = { userId: String(user._id), email: user.email };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    res.json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.user?.userId) {
      await User.findByIdAndUpdate(req.user.userId, { refreshTokenHash: null });
    } else if (req.cookies?.thetis_refresh) {
      try {
        const decoded = verifyRefreshToken(req.cookies.thetis_refresh as string);
        await User.findByIdAndUpdate(decoded.userId, { refreshTokenHash: null });
      } catch {
        // Ignore expired token on logout
      }
    }
    clearAuthCookies(res);
    res.json({ success: true, data: { message: 'Logged out successfully' } });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const refreshToken = (req.cookies?.thetis_refresh as string | undefined) || (req.body?.refreshToken as string | undefined);
    if (!refreshToken) {
      throw new AppError(401, 'Refresh token missing', 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      clearAuthCookies(res);
      throw new AppError(401, 'Session expired. Please sign in again.', 'SESSION_EXPIRED');
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
      clearAuthCookies(res);
      throw new AppError(401, 'Invalid refresh session. Please sign in again.', 'SESSION_EXPIRED');
    }

    const payload = { userId: String(user._id), email: user.email };
    const nextAccessToken = signAccessToken(payload);
    const nextRefreshToken = signRefreshToken(payload);
    user.refreshTokenHash = hashToken(nextRefreshToken);
    await user.save();

    setAuthCookies(res, nextAccessToken, nextRefreshToken);

    res.json({
      success: true,
      data: {
        accessToken: nextAccessToken,
        user: user.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = req.body as { email: string };
    const user = await User.findOne({ email });

    let resetPreviewToken: string | undefined;
    let emailConfigured = integrationStatus.email;

    if (user) {
      const rawToken = generateRandomToken();
      user.resetPasswordTokenHash = hashToken(rawToken);
      user.resetPasswordExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await user.save();

      const resetUrl = `${env.CLIENT_URL}/reset-password?token=${rawToken}`;
      const emailResult = await sendEmail(
        user.email,
        'Reset your Thetis password',
        `Use this link within 1 hour to reset your password: ${resetUrl}`,
        `<p>Click <a href="${resetUrl}">here</a> within 1 hour to reset your Thetis password.</p>`
      );
      emailConfigured = emailResult.configured;

      if (!emailConfigured && env.NODE_ENV !== 'production') {
        resetPreviewToken = rawToken;
      }
    }

    res.json({
      success: true,
      data: {
        message: 'If an account exists for that email, password reset instructions have been prepared.',
        emailConfigured,
        ...(resetPreviewToken ? { devResetToken: resetPreviewToken } : {}),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { token, password } = req.body as { token: string; password: string };
    const tokenHash = hashToken(token);

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError(400, 'Reset token is invalid or has expired', 'INVALID_RESET_TOKEN');
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    user.refreshTokenHash = null;
    await user.save();

    clearAuthCookies(res);

    res.json({
      success: true,
      data: { message: 'Password updated successfully. You can now sign in.' },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.user!.userId);
    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }
    res.json({ success: true, data: { user: user.toJSON() } });
  } catch (err) {
    next(err);
  }
}
