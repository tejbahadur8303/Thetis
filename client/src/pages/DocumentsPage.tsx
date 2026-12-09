import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  Edit3,
  Eye,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { apiDownload, apiRequest } from '@/services/api';
import { DOCUMENT_TYPES, DocumentRef, DocumentType } from '@/types';
import { formatDate, formatFileSize } from '@/utils/format';

export function DocumentsPage() {
  const [params] = useSearchParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [uploadOpen, setUploadOpen] = useState(params.get('upload') === '1');
  const [renaming, setRenaming] = useState<DocumentRef | null>(null);
  const [deleting, setDeleting] = useState<DocumentRef | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState<DocumentType>('Resume');
  const [versionLabel, setVersionLabel] = useState('v1');

  const [renameValue, setRenameValue] = useState('');
  const [renameVersion, setRenameVersion] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: () => apiRequest<{ items: DocumentRef[] }>('/documents'),
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Select a file first');
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', docName.trim() || file.name);
      formData.append('type', docType);
      formData.append('versionLabel', versionLabel.trim() || 'v1');
      return apiRequest('/documents', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast({ title: 'Document uploaded securely', variant: 'success' });
      setUploadOpen(false);
      setFile(null);
      setDocName('');
      setVersionLabel('v1');
    },
    onError: (err) => {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Check file format and size (PDF/DOCX, max 10MB)',
        variant: 'error',
      });
    },
  });

  const renameMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/documents/${renaming!._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: renameValue.trim(), versionLabel: renameVersion.trim() }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast({ title: 'Document updated', variant: 'success' });
      setRenaming(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/documents/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      setDeleting(null);
      toast({ title: 'Document deleted', variant: 'success' });
    },
  });

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast({ title: 'Please choose a PDF or DOCX file', variant: 'error' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: 'File exceeds 10 MB limit', variant: 'error' });
      return;
    }
    uploadMutation.mutate();
  };

  const docs = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Resume Vault &amp; Documents
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Private storage for resumes, cover letters, certificates, and portfolios (PDF &amp; DOCX).
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <Upload className="h-4 w-4" /> Upload Document
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
      ) : docs.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Your Resume Vault is empty"
          description="Upload PDF or DOCX versions of your resume and cover letters to attach them to applications."
          action={
            <Button onClick={() => setUploadOpen(true)}>
              <Upload className="h-4 w-4" /> Upload First Document
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((doc) => (
            <Card key={doc._id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {doc.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {doc.type} • {doc.versionLabel}
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {doc.fileType}
                  </Badge>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>{formatFileSize(doc.fileSize)}</span>
                  <span>Uploaded {formatDate(doc.createdAt)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Used in {doc.usageCount ?? 0} application(s)
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  {doc.fileType === 'PDF' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void apiDownload(
                          `/documents/${doc._id}/download?inline=true`,
                          `${doc.name}.pdf`,
                          true
                        )
                      }
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void apiDownload(
                        `/documents/${doc._id}/download`,
                        `${doc.name}.${doc.fileType.toLowerCase()}`
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Rename ${doc.name}`}
                    onClick={() => {
                      setRenaming(doc);
                      setRenameValue(doc.name);
                      setRenameVersion(doc.versionLabel);
                    }}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${doc.name}`}
                    onClick={() => setDeleting(doc)}
                    className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Document">
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="doc-file" className="text-sm font-medium text-slate-700 dark:text-slate-200">
              File (PDF or DOCX, max 10 MB)
            </label>
            <input
              id="doc-file"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              required
              onChange={(e) => {
                const selected = e.target.files?.[0] || null;
                setFile(selected);
                if (selected && !docName) {
                  setDocName(selected.name.replace(/\.(pdf|docx)$/i, ''));
                }
              }}
              className="rounded-lg border border-slate-300 p-2 text-sm dark:border-slate-700"
            />
          </div>
          <Input
            label="Document Name"
            placeholder="e.g., SWE Resume — Systems"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Document Type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Input
              label="Version Label"
              placeholder="v1, Summer-2027"
              value={versionLabel}
              onChange={(e) => setVersionLabel(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={uploadMutation.isPending}>
              Upload Securely
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(renaming)} onClose={() => setRenaming(null)} title="Rename Document">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            renameMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Document Name"
            required
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
          />
          <Input
            label="Version Label"
            value={renameVersion}
            onChange={(e) => setRenameVersion(e.target.value)}
          />
          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={() => setRenaming(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={renameMutation.isPending}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        title="Delete document?"
        message={`Permanently delete "${deleting?.name}" from your Resume Vault?`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
