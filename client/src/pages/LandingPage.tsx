import {
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  Kanban,
  Link2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ThetisLogo } from '@/components/ui/Logo';
import { useAuth } from '@/context/AuthContext';

const FEATURES = [
  {
    icon: Briefcase,
    title: 'Centralized Application Log',
    description:
      'Track every role, status, salary, recruiter contact, resume version, and notes in table, card, or Kanban view.',
  },
  {
    icon: Link2,
    title: 'Three Independent Links',
    description:
      'Keep the original job listing URL, company website, and application portal URL separate — never lose a posting again.',
  },
  {
    icon: Kanban,
    title: 'Drag-and-Drop Pipeline',
    description:
      'Move applications across Wishlist, Applied, Assessment, Interview, Offer, Rejected, and Withdrawn with instant persistence.',
  },
  {
    icon: Calendar,
    title: 'Interview & Calendar Tracker',
    description:
      'Organize upcoming technical rounds, online assessments, and deadlines across monthly, weekly, daily, and agenda views.',
  },
  {
    icon: Bell,
    title: 'Smart Follow-Up Reminders',
    description:
      'Schedule follow-ups and assignment deadlines with timezone-aware notifications and snooze controls.',
  },
  {
    icon: FileText,
    title: 'Private Resume Vault',
    description:
      'Store PDF and DOCX resumes and cover letters privately, and track exactly which version went to each employer.',
  },
  {
    icon: Building2,
    title: 'Company Directory',
    description:
      'Save target companies with careers pages, LinkedIn/Glassdoor links, notes, and full application history.',
  },
  {
    icon: BarChart3,
    title: 'Honest Search Analytics',
    description:
      'Measure interview conversion, response times, and platform performance from your actual records — plus CSV export.',
  },
];

const FAQS = [
  {
    q: 'Is Thetis a job board or marketplace?',
    a: 'No. Thetis is a private personal career-management workspace. You discover roles on LinkedIn, Wellfound, YC, Internshala, or company career sites, and organize all of them in Thetis.',
  },
  {
    q: 'Does Thetis keep my original job listing URL?',
    a: 'Yes. Every application stores three distinct URLs: the original job listing, the company website, and the application submission page, each with its own launch button.',
  },
  {
    q: 'Can other users see my applications or resumes?',
    a: 'Never. Every record and uploaded document is isolated to your authenticated account with server-side ownership checks and private download routes.',
  },
  {
    q: 'Can I export my application history?',
    a: 'Yes. You can export your applications to CSV from Analytics or export your entire workspace as JSON from Settings at any time.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-dvh bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* 1. Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Thetis Home">
            <ThetisLogo />
          </Link>
          <nav aria-label="Landing Navigation" className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white">
              How It Works
            </a>
            <a href="#faq" className="hover:text-slate-900 dark:hover:text-white">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to="/app/dashboard">
                <Button size="sm">Open Workspace</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Start Tracking Applications</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* 2. Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300">
              <Sparkles className="h-3.5 w-3.5" />
              Personal Career &amp; Application Workspace — Not a Job Marketplace
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
              Stop Losing Track of Opportunities.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              Manage every job application, company, interview, and deadline from one intelligent
              workspace. Organize opportunities you discover across any career site without messy
              spreadsheets.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={isAuthenticated ? '/app/dashboard' : '/register'}>
                <Button size="lg">
                  Start Tracking Applications
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#features">
                <Button variant="outline" size="lg">
                  Explore Features
                </Button>
              </a>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Your career journey, under control. • Every opportunity. One organized workspace.
            </p>
          </div>

          {/* 3. Product Dashboard Preview */}
          <div className="mt-14 rounded-2xl border border-slate-200 bg-slate-50 p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Workspace Preview
                </span>
                <span className="text-xs text-slate-500">Pipeline Overview</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Total Tracked', val: 'Pipeline' },
                  { label: 'Active Stages', val: 'Kanban' },
                  { label: 'Scheduled Rounds', val: 'Calendar' },
                  { label: 'Resume Versions', val: 'Vault' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <p className="text-xs text-slate-500">{item.label}</p>
                    <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                      {item.val}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                  <p className="text-xs font-semibold text-brand-700 dark:text-brand-400">
                    1. Original Job URL
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Preserved verbatim so you can revisit the exact job description before interviews.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                  <p className="text-xs font-semibold text-brand-700 dark:text-brand-400">
                    2. Resume Version Used
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Linked directly from your private Resume Vault for every submitted application.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
                  <p className="text-xs font-semibold text-brand-700 dark:text-brand-400">
                    3. Follow-Up Reminders
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Timezone-aware due alerts for assessments, recruiter check-ins, and deadlines.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Problem and Solution */}
        <section className="border-y border-slate-200/80 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-rose-200/80 bg-white p-6 dark:border-rose-900/60 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                The Job Search Fragmentation Problem
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li>• Bookmarked links scattered across browsers and spreadsheets</li>
                <li>• Forgetting which resume version was submitted to which role</li>
                <li>• Expired job postings with no saved job description</li>
                <li>• Missed online assessment deadlines or follow-up windows</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-emerald-200/80 bg-white p-6 dark:border-emerald-900/60 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                The Thetis Solution
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  One structured workspace for every application and company
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Dedicated storage for original listing, company, and portal URLs
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Connected interview schedule, reminders, and resume vault
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Private by default with complete user data isolation
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 5. Feature Showcase */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Built for Serious Internship &amp; Job Searches
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Every module works together so nothing slips through the cracks.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-xl border border-slate-200/90 bg-white p-5 transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. How It Works */}
        <section id="how-it-works" className="border-y border-slate-200/80 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              How Thetis Works
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Capture Opportunities Anywhere',
                  desc: 'Find a role on LinkedIn, Wellfound, YC, Internshala, or a company careers page and log it in seconds with Quick Add.',
                },
                {
                  step: '02',
                  title: 'Track Stages, Resumes & Interviews',
                  desc: 'Link the exact resume you submitted, drag cards across your Kanban pipeline, and log every interview round.',
                },
                {
                  step: '03',
                  title: 'Follow Up & Measure Progress',
                  desc: 'Stay ahead of assessments and follow-ups with scheduled reminders and real conversion analytics.',
                },
              ].map((item) => (
                <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                  <span className="text-xs font-bold tracking-widest text-brand-700 dark:text-brand-400">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Benefits for Students and Professionals */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                For Students &amp; Fresh Graduates
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Stay calm during high-volume internship and new-grad recruiting seasons. Track
                application deadlines, online assessments, and tailored resumes across dozens of
                companies without losing focus.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                For Experienced Professionals
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Manage targeted roles, recruiter contacts, multi-round interviews, compensation
                notes, and referral pipelines in one private, distraction-free workspace.
              </p>
            </div>
          </div>
        </section>

        {/* 8. FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-4">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.q}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 9. Call to Action */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="rounded-2xl bg-brand-900 px-6 py-12 text-center text-white shadow-lg dark:bg-brand-950">
            <ShieldCheck className="mx-auto h-8 w-8 text-brand-300" />
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
              Take control of your job search today.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-brand-100">
              Create your private Thetis workspace in seconds and never lose track of an opportunity
              again.
            </p>
            <div className="mt-6">
              <Link to={isAuthenticated ? '/app/dashboard' : '/register'}>
                <Button size="lg" className="bg-white text-brand-900 hover:bg-slate-100">
                  Start Tracking Applications
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <footer className="border-t border-slate-200/80 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <ThetisLogo size={22} />
          <p>Thetis — Personal Career &amp; Job Application Management Workspace.</p>
        </div>
      </footer>
    </div>
  );
}
