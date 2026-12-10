import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuickAddModal } from '@/components/applications/QuickAddModal';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { isSafeExternalUrl } from '@/utils/format';

function renderWithProviders(ui: React.ReactNode) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('Thetis Frontend Forms & Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ success: false, error: { message: 'Unauthorized' } }),
      })
    );
  });

  it('validates external URLs safely against XSS schemes', () => {
    expect(isSafeExternalUrl('https://linear.app/careers')).toBe(true);
    expect(isSafeExternalUrl('http://localhost:3000')).toBe(true);
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeExternalUrl('data:text/html,<script>')).toBe(false);
    expect(isSafeExternalUrl('')).toBe(false);
  });

  it('shows validation errors on LoginPage when submitting empty fields', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });

  it('validates matching passwords on RegisterPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />);

    await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
    await user.type(screen.getByLabelText(/^email/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('validates QuickAddModal mandatory fields and checks duplicates before saving', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/auth/refresh')) {
        return Promise.resolve({
          ok: false,
          status: 401,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ success: false }),
        });
      }
      if (url.includes('/applications/check-duplicate')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ success: true, data: { isDuplicate: false, matches: [] } }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 201,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({
          success: true,
          data: { application: { _id: 'app1', companyName: 'Linear', jobTitle: 'SWE Intern' } },
        }),
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const onClose = vi.fn();
    renderWithProviders(<QuickAddModal open={true} onClose={onClose} />);

    // Submitting blank shows mandatory errors
    await user.click(screen.getByRole('button', { name: /save application/i }));
    expect(await screen.findByText(/company name is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/role \/ job title is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/company/i), 'Linear');
    await user.type(screen.getByLabelText(/role \/ job title/i), 'SWE Intern');
    await user.type(screen.getByLabelText(/original job listing url/i), 'https://linear.app/careers');

    await user.click(screen.getByRole('button', { name: /save application/i }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });
});
