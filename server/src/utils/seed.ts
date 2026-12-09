import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Application } from '../models/Application';
import { Company } from '../models/Company';
import { Interview } from '../models/Interview';
import { Reminder } from '../models/Reminder';
import { User } from '../models/User';

async function seed() {
  await connectDatabase();

  const email = 'alex.rivera@example.com';
  let user = await User.findOne({ email });

  if (!user) {
    const passwordHash = await bcrypt.hash('ThetisDemo123!', 12);
    user = await User.create({
      name: 'Alex Rivera',
      email,
      passwordHash,
      timezone: 'America/New_York',
      preferences: {
        preferredRoles: ['Software Engineer Intern', 'Full-Stack Engineer'],
        preferredLocations: ['San Francisco', 'New York', 'Remote'],
        preferredWorkMode: 'Hybrid',
        theme: 'system',
      },
    });
  }

  const existingApps = await Application.countDocuments({ userId: user._id });
  if (existingApps > 0) {
    console.log('Demo data already exists for', email);
    await disconnectDatabase();
    return;
  }

  const companies = await Company.insertMany([
    {
      userId: user._id,
      name: 'Linear',
      normalizedName: 'linear',
      website: 'https://linear.app',
      careersPage: 'https://linear.app/careers',
      linkedIn: 'https://www.linkedin.com/company/linearapp/',
      location: 'San Francisco, CA',
      industry: 'Developer Tools',
      description: 'Purpose-built tool for planning and building software products.',
      isFavorite: true,
    },
    {
      userId: user._id,
      name: 'Vercel',
      normalizedName: 'vercel',
      website: 'https://vercel.com',
      careersPage: 'https://vercel.com/careers',
      linkedIn: 'https://www.linkedin.com/company/vercel/',
      location: 'Remote',
      industry: 'Cloud Infrastructure',
      description: 'Frontend cloud platform for building and deploying web applications.',
      isFavorite: true,
    },
    {
      userId: user._id,
      name: 'Stripe',
      normalizedName: 'stripe',
      website: 'https://stripe.com',
      careersPage: 'https://stripe.com/jobs',
      linkedIn: 'https://www.linkedin.com/company/stripe/',
      location: 'San Francisco, CA',
      industry: 'Fintech',
      description: 'Financial infrastructure platform for the internet.',
      isFavorite: false,
    },
    {
      userId: user._id,
      name: 'Figma',
      normalizedName: 'figma',
      website: 'https://figma.com',
      careersPage: 'https://www.figma.com/careers/',
      location: 'New York, NY',
      industry: 'Design Software',
      description: 'Collaborative interface design platform.',
    },
  ]);

  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400000);
  const daysFromNow = (d: number) => new Date(now + d * 86400000);

  const apps = await Application.insertMany([
    {
      userId: user._id,
      companyId: companies[0]._id,
      companyName: 'Linear',
      jobTitle: 'Product Engineering Intern',
      jobType: 'Internship',
      workMode: 'Remote',
      location: 'Remote (US)',
      salary: 9500,
      currency: 'USD',
      source: 'Company Careers Page',
      originalJobUrl: 'https://linear.app/careers',
      companyWebsite: 'https://linear.app',
      applicationUrl: 'https://linear.app/careers',
      appliedAt: daysAgo(12),
      firstResponseAt: daysAgo(7),
      status: 'Interview',
      priority: 'High',
      isFavorite: true,
      tags: ['typescript', 'react', 'product'],
      notes: 'Focus on keyboard accessibility and crisp UI polish.',
      statusHistory: [
        { status: 'Applied', changedAt: daysAgo(12) },
        { status: 'Interview', changedAt: daysAgo(7) },
      ],
    },
    {
      userId: user._id,
      companyId: companies[1]._id,
      companyName: 'Vercel',
      jobTitle: 'Software Engineer, Next.js',
      jobType: 'Full-time',
      workMode: 'Remote',
      location: 'Remote',
      salary: 165000,
      currency: 'USD',
      source: 'YC Work at a Startup',
      originalJobUrl: 'https://vercel.com/careers',
      companyWebsite: 'https://vercel.com',
      applicationUrl: 'https://vercel.com/careers',
      appliedAt: daysAgo(8),
      firstResponseAt: daysAgo(4),
      status: 'Assessment',
      deadline: daysFromNow(3),
      priority: 'High',
      tags: ['nextjs', 'edge', 'typescript'],
      notes: 'Take-home architecture assessment due in 3 days.',
      statusHistory: [
        { status: 'Applied', changedAt: daysAgo(8) },
        { status: 'Assessment', changedAt: daysAgo(4) },
      ],
    },
    {
      userId: user._id,
      companyId: companies[2]._id,
      companyName: 'Stripe',
      jobTitle: 'Backend Engineer, New Grad',
      jobType: 'Full-time',
      workMode: 'Hybrid',
      location: 'San Francisco, CA',
      salary: 160000,
      currency: 'USD',
      source: 'LinkedIn',
      originalJobUrl: 'https://stripe.com/jobs',
      companyWebsite: 'https://stripe.com',
      applicationUrl: 'https://stripe.com/jobs',
      appliedAt: daysAgo(18),
      status: 'Applied',
      priority: 'Medium',
      tags: ['payments', 'distributed-systems'],
      statusHistory: [{ status: 'Applied', changedAt: daysAgo(18) }],
    },
    {
      userId: user._id,
      companyId: companies[3]._id,
      companyName: 'Figma',
      jobTitle: 'Frontend Systems Engineer',
      jobType: 'Full-time',
      workMode: 'Hybrid',
      location: 'New York, NY',
      source: 'Referral',
      originalJobUrl: 'https://www.figma.com/careers/',
      companyWebsite: 'https://figma.com',
      applicationUrl: 'https://www.figma.com/careers/',
      status: 'Wishlist',
      deadline: daysFromNow(10),
      priority: 'Medium',
      tags: ['webgl', 'canvas', 'design-systems'],
      statusHistory: [{ status: 'Wishlist', changedAt: daysAgo(2) }],
    },
  ]);

  await Interview.create({
    userId: user._id,
    applicationId: apps[0]._id,
    companyName: 'Linear',
    position: 'Product Engineering Intern',
    round: 'Technical Architecture & UI Pairing',
    date: daysFromNow(2),
    startTime: '14:00',
    endTime: '15:00',
    timezone: 'America/New_York',
    mode: 'Online',
    meetingUrl: 'https://meet.google.com/example-linear',
    interviewer: 'Jordan Lee (Staff Engineer)',
    notes: 'Review optimistic UI updates and keyboard shortcut handling.',
    result: 'Scheduled',
  });

  await Reminder.insertMany([
    {
      userId: user._id,
      applicationId: apps[1]._id,
      title: 'Submit Vercel take-home assessment',
      description: 'Double-check test coverage and README before submitting.',
      type: 'Assignment submission',
      dueAt: daysFromNow(2),
      timezone: 'America/New_York',
      priority: 'High',
      isCompleted: false,
    },
    {
      userId: user._id,
      applicationId: apps[2]._id,
      title: 'Follow up with Stripe university recruiting',
      description: 'Send polite status check two weeks post-application.',
      type: 'Application follow-up',
      dueAt: daysFromNow(1),
      timezone: 'America/New_York',
      priority: 'Medium',
      isCompleted: false,
    },
  ]);

  console.log('Seeded demo user and sample workspace:', email, '/ ThetisDemo123!');
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
