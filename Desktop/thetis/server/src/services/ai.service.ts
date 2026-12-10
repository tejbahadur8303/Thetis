import { integrationStatus } from '../config/env';

export interface JobMatchAnalysisInput {
  resumeText: string;
  jobDescription: string;
}

export interface JobMatchAnalysisResult {
  configured: boolean;
  provider?: string;
  message?: string;
  analysis?: {
    summary: string;
    matchedSkills: string[];
    missingSkills: string[];
    relevantExperience: string[];
    resumeSuggestions: string[];
    interviewTopics: string[];
  };
}

/**
 * Future-ready configurable AI provider service.
 * When AI_PROVIDER and AI_API_KEY are not set, returns an informative setup state
 * instead of fabricating AI output.
 */
export async function analyzeJobMatch(_input: JobMatchAnalysisInput): Promise<JobMatchAnalysisResult> {
  if (!integrationStatus.ai) {
    return {
      configured: false,
      message:
        'AI Job Match Analyzer is ready for configuration. Set AI_PROVIDER, AI_API_KEY, and AI_MODEL in server/.env to enable live resume-to-job analysis.',
    };
  }

  return {
    configured: true,
    provider: process.env.AI_PROVIDER,
    message: 'AI provider configured. Connect your preferred provider SDK adapter in server/src/services/ai.service.ts.',
  };
}
