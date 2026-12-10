import nodemailer from 'nodemailer';
import { env, integrationStatus } from '../config/env';
import { logger } from '../utils/logger';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!integrationStatus.email) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  reason?: string;
}

export async function sendEmail(to: string, subject: string, text: string, html?: string): Promise<EmailSendResult> {
  const tx = getTransporter();
  if (!tx) {
    return {
      sent: false,
      configured: false,
      reason: 'SMTP email service is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.',
    };
  }
  try {
    await tx.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text,
      html,
    });
    return { sent: true, configured: true };
  } catch (err) {
    logger.warn('Failed to send email', { message: err instanceof Error ? err.message : 'Unknown error' });
    return { sent: false, configured: true, reason: 'Failed to deliver email via SMTP' };
  }
}
