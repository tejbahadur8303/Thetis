import { useMutation, useQuery } from '@tanstack/react-query';
import { Calendar, Chrome, Mail, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Textarea';
import { apiRequest } from '@/services/api';

interface AiResult {
  configured: boolean;
  provider?: string;
  message?: string;
}

export function SupportPage() {
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [aiResult, setAiResult] = useState<AiResult | null>(null);

  const { data: statusData } = useQuery({
    queryKey: ['integrations', 'status'],
    queryFn: () =>
      apiRequest<Record<string, { configured: boolean; description: string }>>(
        '/integrations/status'
      ),
  });

  const aiMutation = useMutation({
    mutationFn: () =>
      apiRequest<AiResult>('/integrations/ai-match', {
        method: 'POST',
        body: JSON.stringify({ resumeText, jobDescription }),
      }),
    onSuccess: (res) => setAiResult(res),
  });

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    aiMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Help, Support &amp; Integrations
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Keyboard shortcuts, data privacy details, and configurable future modules.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <Chrome className="h-5 w-5 text-brand-600" />
            <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              API Ready
            </Badge>
          </div>
          <h2 className="mt-3 text-sm font-semibold">Chrome Extension Quick-Capture</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Authenticated endpoints (`POST /api/applications` &amp; `POST /api/applications/check-duplicate`)
            are ready for browser extension capture from LinkedIn, Wellfound, YC, Internshala, and
            company career pages.
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <Mail className="h-5 w-5 text-brand-600" />
            <Badge
              className={
                statusData?.email?.configured
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              }
            >
              {statusData?.email?.configured ? 'Active' : 'Setup Required'}
            </Badge>
          </div>
          <h2 className="mt-3 text-sm font-semibold">Email &amp; Gmail Sync</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configure SMTP credentials for reminder emails, and Google OAuth credentials when
            enabling consent-based interview &amp; status suggestion parsing.
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <Calendar className="h-5 w-5 text-brand-600" />
            <Badge
              className={
                statusData?.googleCalendar?.configured
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              }
            >
              {statusData?.googleCalendar?.configured ? 'Active' : 'Setup Required'}
            </Badge>
          </div>
          <h2 className="mt-3 text-sm font-semibold">Google Calendar Sync</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Planned two-way sync for interviews and online assessments. Set GOOGLE_CLIENT_ID and
            GOOGLE_CLIENT_SECRET in server/.env when enabling OAuth.
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-600" />
            <h2 className="text-sm font-semibold">AI Job Match Analyzer (Configurable Provider)</h2>
          </div>
          <Badge
            className={
              statusData?.aiJobMatch?.configured
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
            }
          >
            {statusData?.aiJobMatch?.configured ? 'Provider Configured' : 'Setup Required'}
          </Badge>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Textarea
                label="Resume Text"
                placeholder="Paste your resume text..."
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
              />
              <Textarea
                label="Target Job Description"
                placeholder="Paste the job description..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
            </div>
            <Button type="submit" isLoading={aiMutation.isPending}>
              Check Analyzer / Run Match
            </Button>
          </form>

          {aiResult && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-semibold">
                {aiResult.configured ? `Provider: ${aiResult.provider}` : 'Setup Required'}
              </p>
              <p className="mt-1 text-xs">{aiResult.message}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
