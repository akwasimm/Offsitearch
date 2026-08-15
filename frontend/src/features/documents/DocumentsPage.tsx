import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  Copy,
  Download,
  File as FileIcon,
  FileText,
  Folder,
  FolderPlus,
  Loader2,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getProjects } from '../../api/projects';
import {
  createDocumentFolder,
  deleteDocument,
  downloadDocument,
  getDocument,
  getDocumentTree,
  getDocuments,
  shareDocument,
  uploadDocument,
  uploadDocumentVersion,
} from '../../api/documents';
import { canAccess, formatFileSize } from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';
import type { FolderNode } from '../../lib/types';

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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  });

  const uploadMutation = useMutation({
    mutationFn: (payload: { file: File; folder_id: number | null; project_id: number | null; description: string; tags: string }) =>
      uploadDocument(payload.file, {
        folder_id: payload.folder_id,
        project_id: payload.project_id,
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Documents</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Versioned file store — folders, tags, and client share links.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFolder(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm font-medium text-text transition hover:bg-gray-50"
          >
            <FolderPlus className="h-4 w-4" />
            New folder
          </button>
          <button
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark"
          >
            <Upload className="h-4 w-4" />
            Upload
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, tag…"
            className="w-72 rounded-lg border border-gray-200 bg-card py-2 pl-9 pr-3 text-sm text-text focus:border-primary focus:outline-none"
          />
        </label>
        <select
          value={projectId}
          onChange={(e) => {
            setProjectId(e.target.value === '' ? '' : Number(e.target.value));
            setFolderId(null);
          }}
          className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
        >
          <option value="">All projects</option>
          {projects.data?.items.map((p) => (
            <option key={p.id} value={p.id}>
              {p.project_code} · {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="rounded-xl border border-gray-200 bg-card p-3">
          <button
            onClick={() => setFolderId(null)}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              folderId === null ? 'bg-primary text-white' : 'text-text hover:bg-gray-50'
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
            <p className="flex items-center gap-1 text-sm text-text-secondary">
              <Folder className="h-4 w-4" />
              {activeFolder.name}
            </p>
          )}

          {docs.isPending ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
            </div>
          ) : (docs.data?.items ?? []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-text-secondary">
              No documents found. Upload one to get started.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/60 text-left text-xs uppercase tracking-wide text-text-secondary">
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-3 py-3 font-semibold">Type</th>
                    <th className="px-3 py-3 font-semibold">Version</th>
                    <th className="px-3 py-3 font-semibold">Uploaded by</th>
                    <th className="px-3 py-3 font-semibold">Tags</th>
                    <th className="px-3 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {docs.data?.items.map((doc) => (
                    <tr key={doc.id} className="border-b border-gray-100">
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelected(doc.id)}
                          className="flex items-center gap-2 text-left"
                        >
                          <FileIcon className="h-4 w-4 shrink-0 text-primary" />
                          <span className="font-medium text-text hover:text-primary">{doc.name}</span>
                        </button>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {doc.description ?? formatFileSize(doc.file_size)}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-text-secondary">
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs uppercase">
                          {doc.file_type ?? 'file'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-text-secondary">v{doc.version}</td>
                      <td className="px-3 py-3 text-text-secondary">{doc.uploader_name ?? '—'}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(doc.tags ?? []).slice(0, 2).map((tag) => (
                            <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-text-secondary">
                              {tag}
                            </span>
                          ))}
                          {(doc.tags?.length ?? 0) > 2 && (
                            <span className="text-xs text-text-secondary">
                              +{doc.tags!.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => downloadDocument(doc.id)}
                            title="Download"
                            className="rounded-lg p-2 text-text-secondary transition hover:bg-gray-100 hover:text-primary"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setSelected(doc.id)}
                            title="Version history"
                            className="rounded-lg p-2 text-text-secondary transition hover:bg-gray-100 hover:text-primary"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          {canDelete && (
                            <button
                              onClick={() => deleteMutation.mutate(doc.id)}
                              title="Delete"
                              className="rounded-lg p-2 text-text-secondary transition hover:bg-red-50 hover:text-red-600"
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
            className={`flex w-full items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${
              activeId === node.id ? 'bg-primary text-white' : 'text-text hover:bg-gray-50'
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
  onSubmit: (payload: { file: File; folder_id: number | null; project_id: number | null; description: string; tags: string }) => void;
  pending: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [folder, setFolder] = useState<number | ''>(folderId ?? '');
  const [project, setProject] = useState<number | ''>('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">Upload document</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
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
                description,
                tags,
              });
            }
          }}
          className="mt-4 space-y-3"
        >
          <label className="block cursor-pointer rounded-lg border-2 border-dashed border-gray-200 px-4 py-6 text-center transition hover:border-primary/40">
            <Upload className="mx-auto h-6 w-6 text-text-secondary" />
            <p className="mt-2 text-sm font-medium text-text">{file ? file.name : 'Choose a file'}</p>
            <p className="mt-0.5 text-xs text-text-secondary">{file ? formatFileSize(file.size) : 'PDF, DWG, images…'}</p>
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={folder}
              onChange={(e) => setFolder(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              <option value="">No folder</option>
              {folderId !== null && <option value={folderId}>Current folder</option>}
            </select>
            <select
              value={project}
              onChange={(e) => setProject(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                </option>
              ))}
            </select>
          </div>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags, comma separated (optional)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || !file}
              className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
            >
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-xl bg-card p-6 shadow-xl">
        <h2 className="text-lg font-bold text-text">New folder</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onSubmit({ name: name.trim(), parent_id: parentId });
          }}
          className="mt-4 space-y-3"
        >
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Folder name"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || !name.trim()}
              className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
            >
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-card shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-text">{doc.data?.name ?? '…'}</h2>
            <p className="text-sm text-text-secondary">
              v{doc.data?.version} · {doc.data?.file_type?.toUpperCase() ?? 'File'} ·{' '}
              {formatFileSize(doc.data?.file_size ?? null)}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
          {doc.data?.description && (
            <p className="text-sm text-text-secondary">{doc.data.description}</p>
          )}
          {doc.data?.tags && doc.data.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {doc.data.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-text-secondary">
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-text">Version history</h3>
            <ul className="mt-2 space-y-2">
              {doc.data?.versions.map((v) => (
                <li key={v.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-text">Version {v.version}</p>
                    <p className="text-xs text-text-secondary">
                      {v.notes ?? 'No notes'} ·{' '}
                      {v.uploaded_at ? new Date(v.uploaded_at).toLocaleString('en-IN') : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => downloadDocument(id)}
                    title="Download this version"
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-gray-100 hover:text-primary"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            {doc.data?.versions.length === 0 && (
              <p className="text-sm text-text-secondary">No versions yet.</p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-text">Upload new version</h3>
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
              className="mt-2 flex gap-2"
            >
              <input name="versionNotes" placeholder="What changed? (optional)" className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none" />
              <input name="newVersion" type="file" className="text-sm" />
              <button
                type="submit"
                disabled={versionMutation.isPending}
                className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-text transition hover:bg-gray-200 disabled:opacity-50"
              >
                Upload
              </button>
            </form>
          </div>

          {canShare && (
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Share2 className="h-4 w-4 text-text-secondary" />
                <button
                  onClick={() => shareMutation.mutate()}
                  disabled={shareMutation.isPending || !!shareMutation.data}
                  className="rounded-lg bg-secondary px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
                >
                  {shareMutation.data ? 'Shared' : 'Create share link'}
                </button>
              </div>
              {shareLink && (
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg border border-gray-200 bg-card px-2 py-1.5 text-xs text-text-secondary">
                    {shareLink}
                  </code>
                  <button
                    onClick={copyShare}
                    title="Copy link"
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-gray-100"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  {copied && <span className="text-xs text-emerald-600">Copied!</span>}
                </div>
              )}
              <p className="mt-1.5 text-xs text-text-secondary">
                Link expires in 7 days and can be opened by clients without logging in.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-gray-200 px-6 py-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
