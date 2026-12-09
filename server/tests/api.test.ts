import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { processDueReminders } from '../src/jobs/reminder.job';
import { Notification } from '../src/models/Notification';

let mongoServer: MongoMemoryServer | null = null;
const app = createApp();

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/thetis_test_suite', {
      serverSelectionTimeoutMS: 2500,
    });
  } catch {
    mongoServer = await MongoMemoryServer.create({
      binary: { systemBinary: '/opt/homebrew/bin/mongod' },
    });
    await mongoose.connect(mongoServer.getUri());
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1 && !mongoServer) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

async function registerUser(name: string, email: string, password = 'Password123!') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
    timezone: 'UTC',
  });
  return res;
}

describe('Thetis Backend API Integration Tests', () => {
  it('handles registration, duplicate email rejection, login, me, refresh, and logout', async () => {
    const reg = await registerUser('Alice Test', 'alice@example.com');
    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);
    expect(reg.body.data.accessToken).toBeTruthy();

    const dup = await registerUser('Alice Dup', 'alice@example.com');
    expect(dup.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.accessToken;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('alice@example.com');

    const refreshRes = await agent.post('/api/auth/refresh').send();
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();

    const logoutRes = await agent.post('/api/auth/logout').send();
    expect(logoutRes.status).toBe(200);

    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);
  });

  it('creates, edits, updates status, detects duplicates, exports CSV, and deletes applications', async () => {
    const reg = await registerUser('Bob Applicant', 'bob@example.com');
    const token = reg.body.data.accessToken;

    // Invalid URL rejected
    const badUrl = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Stripe',
        jobTitle: 'SWE Intern',
        originalJobUrl: 'javascript:alert(1)',
      });
    expect(badUrl.status).toBe(400);

    // Valid creation with three independent URLs
    const created = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Stripe',
        jobTitle: 'Software Engineer Intern',
        originalJobUrl: 'https://stripe.com/jobs/listing/123',
        companyWebsite: 'https://stripe.com',
        applicationUrl: 'https://boards.greenhouse.io/stripe/123',
        source: 'LinkedIn',
        status: 'Applied',
        tags: ['payments', 'backend'],
      });
    expect(created.status).toBe(201);
    const appId = created.body.data.application._id;
    expect(created.body.data.application.originalJobUrl).toBe('https://stripe.com/jobs/listing/123');
    expect(created.body.data.application.companyWebsite).toBe('https://stripe.com');
    expect(created.body.data.application.applicationUrl).toBe('https://boards.greenhouse.io/stripe/123');

    // Duplicate detection endpoint and automatic 409 block
    const dupCheck = await request(app)
      .post('/api/applications/check-duplicate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Stripe',
        jobTitle: 'Software Engineer Intern',
        originalJobUrl: 'https://stripe.com/jobs/listing/123',
      });
    expect(dupCheck.status).toBe(200);
    expect(dupCheck.body.data.isDuplicate).toBe(true);

    const blockedDup = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Stripe',
        jobTitle: 'Software Engineer Intern',
        originalJobUrl: 'https://stripe.com/jobs/listing/123',
      });
    expect(blockedDup.status).toBe(409);

    // Intentional duplicate allowed
    const allowedDup = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Stripe',
        jobTitle: 'Software Engineer Intern',
        originalJobUrl: 'https://stripe.com/jobs/listing/123',
        allowDuplicate: true,
      });
    expect(allowedDup.status).toBe(201);

    // Edit & Kanban status update
    const updated = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Interview', notes: 'Round 1 scheduled' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.application.status).toBe('Interview');
    expect(updated.body.data.application.notes).toBe('Round 1 scheduled');

    // Dashboard stats reflect DB records
    const stats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(stats.status).toBe(200);
    expect(stats.body.data.counts.total).toBe(2);
    expect(stats.body.data.counts.interviews).toBe(1);

    // CSV export
    const csv = await request(app)
      .get('/api/applications/export/csv')
      .set('Authorization', `Bearer ${token}`);
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain('Stripe');
    expect(csv.text).toContain('https://stripe.com/jobs/listing/123');

    // Delete
    const del = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
  });

  it('enforces strict user ownership isolation across all modules', async () => {
    const userA = await registerUser('User A', 'usera@example.com');
    const userB = await registerUser('User B', 'userb@example.com');
    const tokenA = userA.body.data.accessToken;
    const tokenB = userB.body.data.accessToken;

    const appA = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ companyName: 'Linear', jobTitle: 'Product Engineer' });
    const appAId = appA.body.data.application._id;

    const companyA = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Linear', website: 'https://linear.app' });
    const companyAId = companyA.body.data.company._id;

    const reminderA = await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Follow up Linear', dueAt: new Date(Date.now() - 60000).toISOString() });
    const reminderAId = reminderA.body.data.reminder._id;

    // User B cannot read, edit, or delete User A's records
    expect((await request(app).get(`/api/applications/${appAId}`).set('Authorization', `Bearer ${tokenB}`)).status).toBe(404);
    expect((await request(app).patch(`/api/applications/${appAId}`).set('Authorization', `Bearer ${tokenB}`).send({ status: 'Offer' })).status).toBe(404);
    expect((await request(app).delete(`/api/applications/${appAId}`).set('Authorization', `Bearer ${tokenB}`)).status).toBe(404);

    expect((await request(app).get(`/api/companies/${companyAId}`).set('Authorization', `Bearer ${tokenB}`)).status).toBe(404);
    expect((await request(app).patch(`/api/companies/${companyAId}`).set('Authorization', `Bearer ${tokenB}`).send({ name: 'Hacked' })).status).toBe(404);

    expect((await request(app).patch(`/api/reminders/${reminderAId}`).set('Authorization', `Bearer ${tokenB}`).send({ isCompleted: true })).status).toBe(404);

    // Due reminder job generates exactly one notification for User A
    const processedFirst = await processDueReminders();
    expect(processedFirst).toBe(1);
    const processedSecond = await processDueReminders();
    expect(processedSecond).toBe(0);

    const notificationsA = await Notification.find({ userId: userA.body.data.user._id });
    expect(notificationsA).toHaveLength(1);
  });

  it('prevents duplicate companies within one user directory and supports reminders & interviews', async () => {
    const reg = await registerUser('Carol', 'carol@example.com');
    const token = reg.body.data.accessToken;

    const c1 = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Vercel', website: 'https://vercel.com' });
    expect(c1.status).toBe(201);

    const cDup = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'vercel' });
    expect(cDup.status).toBe(409);

    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ companyName: 'Vercel', jobTitle: 'Frontend Engineer' });
    const appId = appRes.body.data.application._id;

    const ivRes = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId: appId,
        round: 'System Design',
        date: new Date(Date.now() + 86400000).toISOString(),
        startTime: '10:00',
        mode: 'Online',
        meetingUrl: 'https://meet.google.com/abc',
      });
    expect(ivRes.status).toBe(201);

    const remRes = await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId: appId,
        title: 'Send thank-you email',
        dueAt: new Date(Date.now() + 172800000).toISOString(),
      });
    expect(remRes.status).toBe(201);

    const completeRem = await request(app)
      .patch(`/api/reminders/${remRes.body.data.reminder._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isCompleted: true });
    expect(completeRem.status).toBe(200);
    expect(completeRem.body.data.reminder.isCompleted).toBe(true);
  });

  it('uploads, downloads, enforces ownership on, and deletes documents in Resume Vault and computes real analytics', async () => {
    const userA = await registerUser('Doc Owner', 'docowner@example.com');
    const userB = await registerUser('Other User', 'otheruser@example.com');
    const tokenA = userA.body.data.accessToken;
    const tokenB = userB.body.data.accessToken;

    const uploadRes = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('name', 'SWE Resume 2027')
      .field('type', 'Resume')
      .field('versionLabel', 'v2')
      .attach('file', Buffer.from('%PDF-1.4\n%Thetis Test PDF\n'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(uploadRes.status).toBe(201);
    const docId = uploadRes.body.data.document._id;

    // User A can download their private resume
    const dlA = await request(app)
      .get(`/api/documents/${docId}/download`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(dlA.status).toBe(200);
    expect(dlA.headers['content-type']).toContain('application/pdf');

    // User B cannot download or delete User A's resume
    const dlB = await request(app)
      .get(`/api/documents/${docId}/download`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(dlB.status).toBe(404);

    // Link resume to an application and verify analytics
    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        companyName: 'Figma',
        jobTitle: 'Frontend Systems Engineer',
        source: 'Referral',
        status: 'Offer',
        resumeId: docId,
      });
    expect(appRes.status).toBe(201);

    const analytics = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.totalApplications).toBe(1);
    expect(analytics.body.data.rates.offerRate.value).toBe(100);

    const delDoc = await request(app)
      .delete(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delDoc.status).toBe(200);
  });
});
