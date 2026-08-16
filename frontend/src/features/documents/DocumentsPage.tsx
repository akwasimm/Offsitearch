import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ChevronRight,
  Copy,
  Download,
  File as FileIcon,
  FileText,
  Folder,
  FolderPlus,
  Pencil,
  RefreshCw,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getProject, getProjects } from '../../api/projects';
import {
  createDocumentFolder,
  deleteDocument,
  downloadDocument,
  getDocument,
  getDocumentTree,
  getDocuments,
  shareDocument,
  updateDocumentMetadata,
  uploadDocument,
  uploadDocumentVersion,
} from '../../api/documents';
import { canAccess, formatFileSize } from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';
import type { DocumentAccessLevel, DocumentItem, FolderNode } from '../../lib/types';

const inputClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const iconBtnClass =
  'rounded-md p-2 text-muted transition hover:bg-surfaceWarm hover:text-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const iconBtnDangerClass =
  'rounded-md p-2 text-muted transition hover:bg-dangerSoft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/40';
const fieldClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const labelClass = 'mb-1 block text-xs font-medium text-muted';

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

function accessBadgeClass(level: DocumentAccessLevel): string {
  switch (level) {
    case 'public':
      return 'bg-emerald-50 text-emerald-700';
    case 'client':
      return 'bg-sky-50 text-sky-700';
    case 'team':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-500';
  }
}

const ACCESS_LEVEL_OPTIONS: DocumentAccessLevel[] = ['private', 'team', 'client', 'public'];

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canDelete = canAccess(user?.role, 'admin');
  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState<number | ''>('');
  const [folderId, setFolderId] = useState<number | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showFolder, setShowFolder] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DocumentItem | null>(null);
  const [editDoc, setEditDoc] = useState<DocumentItem | null>(null);

  const projects = useQuery({
    queryKey: ['projects-options'],
    queryFn: () => getProjects({ page_size: 100 }),
  });

  const tree = useQuery({
    queryKey: ['document-tree', projectId],
    queryFn: () => getDocumentTree(projectId === '' ? undefined : Number(projectId)),
  });

  const docs = useQuery({
    queryKey: ['documents', folderId, projectId, search],
    queryFn: () =>
      getDocuments({
        folder_id: folderId ?? undefined,
        project_id: projectId === '' ? undefined : Number(projectId),
        q: search || undefined,
        page_size: 100,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDocument(id),
    onSuccess: () => {
      setPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const editMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: {
        name?: string;
        description?: string;
        tags?: string[];
        access_level?: string;
        shared_with_client?: boolean;
      };
    }) => updateDocumentMetadata(id, payload),
    onSuccess: () => {
      setEditDoc(null);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (payload: { file: File; folder_id: number | null; project_id: number | null; phase_id: number | null; description: string; tags: string }) =>
      uploadDocument(payload.file, {
        folder_id: payload.folder_id,
        project_id: payload.project_id,
        phase_id: payload.phase_id,
        description: payload.description,
        tags: payload.tags,
      }),
  });

  const folderMutation = useMutation({
    mutationFn: (payload: { name: string; parent_id: number | null }) =>
      createDocumentFolder(payload),
  });

  function findFolder(nodes: FolderNode[], target: number): FolderNode | null {
    for (const node of nodes) {
      if (node.id === target) return node;
      const found = findFolder(node.children, target);
      if (found) return found;
    }
    return null;
  }

  const activeFolder = folderId === null ? null : findFolder(tree.data ?? [], folderId);
  const total = docs.data?.total ?? 0;
  const filtersActive = Boolean(search || projectId !== '');

  function clearFilters() {
    setSearch('');
    setProjectId('');
    setFolderId(null);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Documents</h1>
          <p className="mt-1 text-sm text-muted">
            Versioned file store — folders, tags, and client share links.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => setShowFolder(true)} className={secondaryBtnClass}>
            <FolderPlus className="h-4 w-4" />
            New folder
          </button>
          <button onClick={() => setShowUpload(true)} className={primaryBtnClass}>
            <Upload className="h-4 w-4" />
            Upload
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, tag…"
            className={`${inputClass} w-72 pl-9`}
          />
        </label>
        <select
          value={projectId}
          onChange={(e) => {
            setProjectId(e.target.value === '' ? '' : Number(e.target.value));
            setFolderId(null);
          }}
          className={inputClass}
        >
          <option value="">All projects</option>
          {projects.data?.items.map((p) => (
            <option key={p.id} value={p.id}>
              {p.project_code} · {p.name}
            </option>
          ))}
        </select>
        {filtersActive && (
          <button onClick={clearFilters} className={secondaryBtnClass}>
            <X className="h-4 w-4" />
            Clear filters
          </button>
        )}
        {!docs.isPending && docs.data && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink">
            {total} {total === 1 ? 'document' : 'documents'}
          </span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-lg border border-border bg-surface p-3 shadow-card">
          <button
            onClick={() => setFolderId(null)}
            className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              folderId === null ? 'bg-navy text-white' : 'text-ink hover:bg-surfaceWarm'
            }`}
          >
            <Folder className="h-4 w-4" />
            All documents
          </button>
          <div className="mt-2 space-y-0.5">
            <FolderBranch
              nodes={tree.data ?? []}
              depth={0}
              activeId={folderId}
              onSelect={setFolderId}
            />
          </div>
        </aside>

        <div className="space-y-3">
          {activeFolder && (
            <p className="flex items-center gap-1 text-sm text-muted">
              <Folder className="h-4 w-4" />
              {activeFolder.name}
            </p>
          )}

          {docs.isPending ? (
            <div className="overflow-hidden rounded-lg border border-border bg-surface">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-none border-b border-border last:border-b-0" />
              ))}
            </div>
          ) : docs.isError ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-16 text-center">
              <AlertCircle className="h-6 w-6 text-danger" />
              <p className="text-sm font-medium text-ink">Documents couldn't be loaded.</p>
              <button onClick={() => docs.refetch()} className={secondaryBtnClass}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          ) : (docs.data?.items ?? []).length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-16 text-center">
              <Upload className="h-8 w-8 text-border" />
              <p className="text-sm font-medium text-ink">No documents found.</p>
              <p className="text-xs text-muted">Upload one to get started.</p>
              <button onClick={() => setShowUpload(true)} className={`${primaryBtnClass} mt-3`}>
                <Upload className="h-4 w-4" />
                Upload
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border bg-surface">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-paper/60 text-left text-[11px] uppercase tracking-wide text-muted">
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-3 py-3 font-semibold">Type</th>
                    <th className="px-3 py-3 font-semibold">Version</th>
                    <th className="px-3 py-3 font-semibold">Uploaded by</th>
                    <th className="px-3 py-3 font-semibold">Access</th>
                    <th className="px-3 py-3 font-semibold">Tags</th>
                    <th className="px-3 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {docs.data?.items.map((doc) => (
                    <tr key={doc.id} className="divide-x-0 border-b border-border last:border-b-0 hover:bg-surfaceWarm">
                      <td className="px-4 py-3">
                        <button onClick={() => setSelected(doc.id)} className="flex items-center gap-2 text-left">
                          <FileIcon className="h-4 w-4 shrink-0 text-navy" />
                          <span className="font-medium text-ink hover:text-navy">{doc.name}</span>
                        </button>
                        <p className="mt-0.5 text-xs text-muted">
                          {doc.description ?? formatFileSize(doc.file_size)}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium uppercase text-muted">
                          {doc.file_type ?? 'file'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-muted">v{doc.version}</td>
                      <td className="px-3 py-3 text-muted">{doc.uploader_name ?? '—'}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${accessBadgeClass(doc.access_level)}`}>
                            {doc.access_level}
                          </span>
                          {doc.shared_with_client && (
                            <span className="inline-flex rounded-full bg-orange/10 px-2.5 py-0.5 text-xs font-medium text-orangeDark">
                              client
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(doc.tags ?? []).slice(0, 2).map((tag) => (
                            <span key={tag} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-muted">
                              {tag}
                            </span>
                          ))}
                          {(doc.tags?.length ?? 0) > 2 && (
                            <span className="text-xs text-muted">+{doc.tags!.length - 2}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1">
                          {canAccess(user?.role, 'project_lead') || doc.uploaded_by === user?.id ? (
                            <button onClick={() => setEditDoc(doc)} title="Edit metadata" className={iconBtnClass}>
                              <Pencil className="h-4 w-4" />
                            </button>
                          ) : (
                            <span className="w-9" />
                          )}
                          <button onClick={() => downloadDocument(doc.id)} title="Download" className={iconBtnClass}>
                            <Download className="h-4 w-4" />
                          </button>
                          <button onClick={() => setSelected(doc.id)} title="Version history" className={iconBtnClass}>
                            <FileText className="h-4 w-4" />
                          </button>
                          {canDelete && (
                            <button
                              onClick={() => setPendingDelete(doc)}
                              title="Delete"
                              className={iconBtnDangerClass}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showUpload && (
        <UploadModal
          folderId={folderId}
          projects={(projects.data?.items ?? []).map((p) => ({ id: p.id, code: p.project_code }))}
          onClose={() => setShowUpload(false)}
          onSubmit={(payload) =>
            uploadMutation.mutate(payload, {
              onSuccess: () => {
                setShowUpload(false);
                queryClient.invalidateQueries({ queryKey: ['documents'] });
              },
            })
          }
          pending={uploadMutation.isPending}
        />
      )}

      {showFolder && (
        <NewFolderModal
          parentId={folderId}
          onClose={() => setShowFolder(false)}
          onSubmit={(payload) =>
            folderMutation.mutate(payload, {
              onSuccess: () => {
                setShowFolder(false);
                queryClient.invalidateQueries({ queryKey: ['document-tree'] });
              },
            })
          }
          pending={folderMutation.isPending}
        />
      )}

      {selected !== null && (
        <DocumentDetailModal id={selected} onClose={() => setSelected(null)} />
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
          <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-overlay">
            <h2 className="text-lg font-semibold tracking-tight text-ink">Delete document</h2>
            <p className="mt-2 text-sm text-muted">
              Delete <span className="font-medium text-ink">{pendingDelete.name}</span>? This removes the file and
              its version history. This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setPendingDelete(null)} className={secondaryBtnClass}>
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(pendingDelete.id)}
                disabled={deleteMutation.isPending}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-danger px-4 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editDoc && (
        <EditDocumentModal
          doc={editDoc}
          onClose={() => setEditDoc(null)}
          onSubmit={(payload) =>
            editMutation.mutate({
              id: editDoc.id,
              payload: {
                name: payload.name,
                description: payload.description,
                tags: payload.tags,
                access_level: payload.access_level,
                shared_with_client: payload.shared_with_client,
              },
            })
          }
          pending={editMutation.isPending}
          error={editMutation.error as { response?: { data?: { detail?: string } } } | null}
        />
      )}
    </div>
  );
}

function FolderBranch({
  nodes,
  depth,
  activeId,
  onSelect,
}: {
  nodes: FolderNode[];
  depth: number;
  activeId: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <>
      {nodes.map((node) => (
        <div key={node.id} style={{ paddingLeft: depth * 12 }}>
          <button
            onClick={() => onSelect(node.id)}
            className={`flex w-full items-center gap-1.5 rounded-md px-3 py-2 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeId === node.id ? 'bg-navy text-white' : 'text-ink hover:bg-surfaceWarm'
            }`}
          >
            <Folder className="h-4 w-4 shrink-0" />
            <span className="truncate">{node.name}</span>
            {node.children.length > 0 && <ChevronRight className="ml-auto h-3 w-3 opacity-50" />}
          </button>
          {node.children.length > 0 && (
            <FolderBranch nodes={node.children} depth={depth + 1} activeId={activeId} onSelect={onSelect} />
          )}
        </div>
      ))}
    </>
  );
}

function UploadModal({
  folderId,
  projects,
  onClose,
  onSubmit,
  pending,
}: {
  folderId: number | null;
  projects: { id: number; code: string }[];
  onClose: () => void;
  onSubmit: (payload: { file: File; folder_id: number | null; project_id: number | null; phase_id: number | null; description: string; tags: string }) => void;
  pending: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [folder, setFolder] = useState<number | ''>(folderId ?? '');
  const [project, setProject] = useState<number | ''>('');
  const [phase, setPhase] = useState<number | ''>('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  const phases = useQuery({
    queryKey: ['upload-phases', project],
    queryFn: () => getProject(Number(project)),
    enabled: project !== '',
    select: (p) => p.phases,
  });

  const phaseOptions = project === '' ? [] : phases.data ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Upload document</h2>
          <button onClick={onClose} className={iconBtnClass}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (file) {
              onSubmit({
                file,
                folder_id: folder === '' ? null : Number(folder),
                project_id: project === '' ? null : Number(project),
                phase_id: phase === '' ? null : Number(phase),
                description,
                tags,
              });
            }
          }}
          className="mt-4 space-y-4"
        >
          <label className="block cursor-pointer rounded-lg border-2 border-dashed border-border px-4 py-6 text-center transition hover:border-primary/40">
            <Upload className="mx-auto h-6 w-6 text-muted" />
            <p className="mt-2 text-sm font-medium text-ink">{file ? file.name : 'Choose a file'}</p>
            <p className="mt-0.5 text-xs text-muted">{file ? formatFileSize(file.size) : 'PDF, DWG, images…'}</p>
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={labelClass}>Folder</span>
              <select
                value={folder}
                onChange={(e) => setFolder(e.target.value === '' ? '' : Number(e.target.value))}
                className={fieldClass}
              >
                <option value="">No folder</option>
                {folderId !== null && <option value={folderId}>Current folder</option>}
              </select>
            </label>
            <label className="block">
              <span className={labelClass}>Project</span>
              <select
                value={project}
                onChange={(e) => {
                  setProject(e.target.value === '' ? '' : Number(e.target.value));
                  setPhase('');
                }}
                className={fieldClass}
              >
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className={labelClass}>Phase (optional)</span>
            <select
              value={phase}
              onChange={(e) => setPhase(e.target.value === '' ? '' : Number(e.target.value))}
              disabled={project === ''}
              className={`${fieldClass} disabled:opacity-50`}
            >
              <option value="">No phase</option>
              {phaseOptions.map((ph) => (
                <option key={ph.id} value={ph.id}>
                  {ph.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Description (optional)</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description"
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Tags (optional)</span>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Comma separated"
              className={fieldClass}
            />
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={pending || !file} className={primaryBtnClass}>
              {pending ? 'Uploading…' : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NewFolderModal({
  parentId,
  onClose,
  onSubmit,
  pending,
}: {
  parentId: number | null;
  onClose: () => void;
  onSubmit: (payload: { name: string; parent_id: number | null }) => void;
  pending: boolean;
}) {
  const [name, setName] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-overlay">
        <h2 className="text-lg font-semibold tracking-tight text-ink">New folder</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onSubmit({ name: name.trim(), parent_id: parentId });
          }}
          className="mt-4 space-y-4"
        >
          <label className="block">
            <span className={labelClass}>Folder name</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Folder name"
              className={fieldClass}
            />
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={pending || !name.trim()} className={primaryBtnClass}>
              {pending ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DocumentDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canShare = canAccess(user?.role, 'project_lead');
  const [copied, setCopied] = useState(false);

  const doc = useQuery({
    queryKey: ['document', id],
    queryFn: () => getDocument(id),
  });

  const canEdit =
    canAccess(user?.role, 'project_lead') || (doc.data?.uploaded_by ?? null) === user?.id;

  const versionMutation = useMutation({
    mutationFn: ({ file, notes }: { file: File; notes: string }) => uploadDocumentVersion(id, file, notes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['document', id] }),
  });

  const shareMutation = useMutation({
    mutationFn: () => shareDocument(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document', id] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  async function copyShare() {
    if (!shareMutation.data) return;
    const link = `${window.location.origin}/api/v1${shareMutation.data.share_link}`;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const shareLink = shareMutation.data?.share_link
    ? `${window.location.origin}/api/v1${shareMutation.data.share_link}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-overlay">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">{doc.data?.name ?? '…'}</h2>
            <p className="text-sm text-muted">
              v{doc.data?.version} · {doc.data?.file_type?.toUpperCase() ?? 'File'} ·{' '}
              {formatFileSize(doc.data?.file_size ?? null)}
            </p>
          </div>
          <button onClick={onClose} className={iconBtnClass}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
          {doc.data?.description && <p className="text-sm text-muted">{doc.data.description}</p>}
          {doc.data?.tags && doc.data.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {doc.data.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-muted">
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-ink">Version history</h3>
            <ul className="mt-2 space-y-2">
              {doc.data?.versions.map((v) => (
                <li key={v.id} className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-ink">Version {v.version}</p>
                    <p className="text-xs text-muted">
                      {v.notes ?? 'No notes'} ·{' '}
                      {v.uploaded_at ? new Date(v.uploaded_at).toLocaleString('en-IN') : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => downloadDocument(id)}
                    title="Download this version"
                    className={iconBtnClass}
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            {doc.data?.versions.length === 0 && (
              <p className="text-sm text-muted">No versions yet.</p>
            )}
          </div>

          {canEdit && (
            <div>
              <h3 className="text-sm font-semibold text-ink">Upload new version</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const input = (e.target as HTMLFormElement).elements.namedItem('newVersion') as HTMLInputElement;
                  const notesInput = (e.target as HTMLFormElement).elements.namedItem('versionNotes') as HTMLInputElement;
                  const file = input.files?.[0];
                  if (file) {
                    versionMutation.mutate({ file, notes: notesInput.value });
                  }
                }}
                className="mt-2 flex flex-wrap gap-2"
              >
                <input
                  name="versionNotes"
                  placeholder="What changed? (optional)"
                  className={`${fieldClass} h-10 flex-1`}
                />
                <input name="newVersion" type="file" className="text-sm text-ink" />
                <button
                  type="submit"
                  disabled={versionMutation.isPending}
                  className={secondaryBtnClass}
                >
                  Upload
                </button>
              </form>
            </div>
          )}

          {canShare && (
            <div className="rounded-lg bg-surfaceWarm p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Share2 className="h-4 w-4 text-muted" />
                <button
                  onClick={() => shareMutation.mutate()}
                  disabled={shareMutation.isPending || !!shareMutation.data}
                  className={primaryBtnClass}
                >
                  {shareMutation.data ? 'Shared' : 'Create share link'}
                </button>
              </div>
              {shareLink && (
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-md border border-border bg-surface px-2 py-1.5 text-xs text-muted">
                    {shareLink}
                  </code>
                  <button onClick={copyShare} title="Copy link" className={iconBtnClass}>
                    <Copy className="h-4 w-4" />
                  </button>
                  {copied && <span className="text-xs text-success">Copied!</span>}
                </div>
              )}
              <p className="mt-1.5 text-xs text-muted">
                Link expires in 7 days and can be opened by clients without logging in.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-border px-6 py-3">
          <button onClick={onClose} className={secondaryBtnClass}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function EditDocumentModal({
  doc,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  doc: DocumentItem;
  onClose: () => void;
  onSubmit: (payload: {
    name?: string;
    description?: string;
    tags?: string[];
    access_level?: string;
    shared_with_client?: boolean;
  }) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [name, setName] = useState(doc.name);
  const [description, setDescription] = useState(doc.description ?? '');
  const [tags, setTags] = useState((doc.tags ?? []).join(', '));
  const [accessLevel, setAccessLevel] = useState<DocumentAccessLevel>(doc.access_level);
  const [sharedWithClient, setSharedWithClient] = useState(doc.shared_with_client);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name,
      description: description || undefined,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      access_level: accessLevel,
      shared_with_client: sharedWithClient,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Edit document</h2>
          <button onClick={onClose} className={iconBtnClass}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <label className="block">
            <span className={labelClass}>Name</span>
            <input required value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Description</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={`${fieldClass} h-auto py-2`}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Tags (comma separated)</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} className={fieldClass} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={labelClass}>Access level</span>
              <select
                value={accessLevel}
                onChange={(e) => setAccessLevel(e.target.value as DocumentAccessLevel)}
                className={fieldClass}
              >
                {ACCESS_LEVEL_OPTIONS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-end gap-2 pb-2">
              <input
                type="checkbox"
                checked={sharedWithClient}
                onChange={(e) => setSharedWithClient(e.target.checked)}
                className="h-4 w-4 accent-orange"
              />
              <span className="text-sm text-ink">Shared with client</span>
            </label>
          </div>
          {error?.response?.data?.detail && (
            <div className="rounded-md border border-danger/30 bg-dangerSoft px-3 py-2.5 text-sm text-danger">
              {error.response.data.detail}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryBtnClass}>
              {pending ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
