import { NextFunction, Request, Response } from 'express';
import { integrationStatus } from '../config/env';
import { analyzeJobMatch } from '../services/ai.service';

export function getIntegrationsStatus(_req: Request, res: Response): void {
  res.json({
    success: true,
    data: {
      cloudinary: {
        configured: integrationStatus.cloudinary,
        description: integrationStatus.cloudinary
          ? 'Connected to Cloudinary private authenticated storage'
          : 'Using secure local authenticated file vault. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET for cloud object storage.',
      },
      email: {
        configured: integrationStatus.email,
        description: integrationStatus.email
          ? 'SMTP email notifications active'
          : 'Email delivery is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env.',
      },
      aiJobMatch: {
        configured: integrationStatus.ai,
        description: integrationStatus.ai
          ? 'AI provider configured'
          : 'AI Job Match Analyzer is ready to connect. Set AI_PROVIDER and AI_API_KEY in server/.env.',
      },
      googleCalendar: {
        configured: integrationStatus.googleOAuth,
        description: integrationStatus.googleOAuth
          ? 'Google OAuth credentials present'
          : 'Google Calendar & Gmail OAuth sync are planned modules. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET when enabling OAuth.',
      },
      chromeExtension: {
        configured: true,
        description: 'Ready for authenticated REST quick-capture via POST /api/applications.',
      },
    },
  });
}

export async function runAiJobMatch(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { resumeText = '', jobDescription = '' } = req.body as {
      resumeText?: string;
      jobDescription?: string;
    };
    const result = await analyzeJobMatch({ resumeText, jobDescription });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
