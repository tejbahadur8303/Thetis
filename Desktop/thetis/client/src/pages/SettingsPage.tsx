import { useMutation, useQuery } from '@tanstack/react-query';
import { Download, Shield, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { apiDownload, apiRequest } from '@/services/api';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
  const [preferredRoles, setPreferredRoles] = useState(
    (user?.preferences?.preferredRoles || []).join(', ')
  );
  const [preferredLocations, setPreferredLocations] = useState(
    (user?.preferences?.preferredLocations || []).join(', ')
  );
  const [preferredWorkMode, setPreferredWorkMode] = useState(
    user?.preferences?.preferredWorkMode || 'Any'
  );
  const [emailReminders, setEmailReminders] = useState(
    Boolean(user?.notificationSettings?.emailReminders)
  );
  const [inAppReminders, setInAppReminders] = useState(
    user?.notificationSettings?.inAppReminders !== false
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const { data: integrations } = useQuery({
    queryKey: ['integrations', 'status'],
    queryFn: () =>
      apiRequest<Record<string, { configured: boolean; description: string }>>(
        '/integrations/status'
      ),
  });

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEmail(user.email);
    setAvatar(user.avatar || '');
    setTimezone(user.timezone || 'UTC');
    setPreferredRoles((user.preferences?.preferredRoles || []).join(', '));
    setPreferredLocations((user.preferences?.preferredLocations || []).join(', '));
    setPreferredWorkMode(user.preferences?.preferredWorkMode || 'Any');
    setEmailReminders(Boolean(user.notificationSettings?.emailReminders));
    setInAppReminders(user.notificationSettings?.inAppReminders !== false);
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ user: typeof user }>('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          email,
          avatar,
          timezone,
          preferences: {
            preferredRoles: preferredRoles
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            preferredLocations: preferredLocations
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            preferredWorkMode,
            theme,
          },
          notificationSettings: {
            emailReminders,
            inAppReminders,
          },
        }),
      }),
    onSuccess: (res) => {
      if (res.user) setUser(res.user);
      toast({ title: 'Preferences saved', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Failed to update profile',
        description: err instanceof Error ? err.message : 'Check your input',
        variant: 'error',
      });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: () =>
      apiRequest('/users/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      toast({ title: 'Password updated successfully', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Password change failed',
        description: err instanceof Error ? err.message : 'Check current password',
        variant: 'error',
      });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiRequest('/users/account', { method: 'DELETE' }),
    onSuccess: async () => {
      await logout();
      toast({ title: 'Account deleted', variant: 'info' });
      navigate('/');
    },
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    profileMutation.mutate();
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({ title: 'New password must be at least 8 characters', variant: 'error' });
      return;
    }
    passwordMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings &amp; Preferences
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Manage your personal profile, career targets, appearance, security, and data exports.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile & Career Preferences */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">Profile &amp; Career Preferences</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input
                label="Profile Image URL"
                type="url"
                placeholder="https://..."
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
                <Select
                  label="Preferred Work Mode"
                  value={preferredWorkMode}
                  onChange={(e) =>
                    setPreferredWorkMode(e.target.value as 'Remote' | 'Hybrid' | 'On-site' | 'Any')
                  }
                >
                  <option value="Any">Any</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </Select>
              </div>
              <Input
                label="Preferred Job Roles (comma-separated)"
                placeholder="Software Engineer Intern, Frontend Engineer"
                value={preferredRoles}
                onChange={(e) => setPreferredRoles(e.target.value)}
              />
              <Input
                label="Preferred Locations (comma-separated)"
                placeholder="San Francisco, New York, Remote"
                value={preferredLocations}
                onChange={(e) => setPreferredLocations(e.target.value)}
              />

              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Notifications &amp; Theme
                </p>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={inAppReminders}
                    onChange={(e) => setInAppReminders(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  In-app reminder alerts
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={emailReminders}
                    onChange={(e) => setEmailReminders(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  Email reminder notifications (when SMTP is configured)
                </label>
                <Select
                  label="Theme Preference"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}
                >
                  <option value="system">System default</option>
                  <option value="light">Light mode</option>
                  <option value="dark">Dark mode</option>
                </Select>
              </div>

              <Button type="submit" isLoading={profileMutation.isPending}>
                Save Preferences
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Security, Exports, Integrations */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Shield className="h-4 w-4 text-brand-600" /> Account Security
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <Input
                  label="Current Password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <Input
                  label="New Password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <Button type="submit" isLoading={passwordMutation.isPending}>
                  Change Password
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">External Service Status</h2>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {integrations &&
                Object.entries(integrations).map(([key, val]) => (
                  <div key={key} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold capitalize text-slate-900 dark:text-white">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </p>
                      <p className="text-slate-500">{val.description}</p>
                    </div>
                    <Badge
                      className={
                        val.configured
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }
                    >
                      {val.configured ? 'Configured' : 'Setup Needed'}
                    </Badge>
                  </div>
                ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">Data Export &amp; Account Deletion</h2>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => void apiDownload('/users/export', 'thetis-export.json')}
              >
                <Download className="h-4 w-4" /> Export All Data (JSON)
              </Button>
              <Button variant="danger" onClick={() => setDeleteConfirmOpen(true)}>
                <Trash2 className="h-4 w-4" /> Delete Account
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={() => deleteAccountMutation.mutate()}
        title="Delete your Thetis account?"
        message="This permanently removes your user account, applications, companies, interviews, reminders, and uploaded documents."
        confirmLabel="Delete My Account"
        isLoading={deleteAccountMutation.isPending}
      />
    </div>
  );
}
