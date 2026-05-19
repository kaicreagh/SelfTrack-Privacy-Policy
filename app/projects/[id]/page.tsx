'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface Project {
  id: string;
  title: string;
  scripts: Script[];
}

interface Script {
  id: string;
  filename: string;
  status: string;
  pageCount: number;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  processing: 'Processing...',
  done: 'Done',
  error: 'Error',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10',
  processing: 'text-[#00D4D4] border-[#00D4D4]/30 bg-[#00D4D4]/10',
  done: 'text-green-400 border-green-400/30 bg-green-400/10',
  error: 'text-red-400 border-red-400/30 bg-red-400/10',
};

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const fetchProject = useCallback(async () => {
    const res = await fetch(`/api/projects/${id}`);
    if (res.status === 401) { router.push('/login'); return; }
    if (!res.ok) return;
    const data = await res.json();
    setProject(data);
    setLoading(false);
  }, [id, router]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  // Poll while any script is processing
  useEffect(() => {
    if (!project) return;
    const hasProcessing = project.scripts.some((s) => s.status === 'processing');
    if (hasProcessing) {
      pollRef.current = setTimeout(() => fetchProject(), 3000);
    }
    return () => { if (pollRef.current) clearTimeout(pollRef.current); };
  }, [project, fetchProject]);

  async function uploadFile(file: File) {
    if (file.type !== 'application/pdf') {
      setUploadError('Only PDF files please.');
      return;
    }
    setUploadError('');
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('projectId', id);
      const res = await fetch('/api/scripts/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) { setUploadError(data.error || 'Upload failed'); return; }

      // Auto-start breakdown
      await fetch(`/api/scripts/${data.scriptId}/breakdown`, { method: 'POST' });
      fetchProject();
    } catch {
      setUploadError('Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-[#00D4D4] animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-white/50">Project not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <nav className="border-b border-white/10 px-6 py-4">
        <div className="mx-auto max-w-6xl flex items-center gap-3">
          <Link href="/dashboard" className="text-white/50 hover:text-white transition-colors text-sm">
            Dashboard
          </Link>
          <span className="text-white/20">/</span>
          <span className="text-sm font-medium">{project.title}</span>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="text-3xl font-bold mb-2">{project.title}</h1>
        <p className="text-white/50 text-sm mb-8">Upload a screenplay PDF to start the breakdown.</p>

        {/* Upload zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-colors mb-8 ${
            dragOver ? 'border-[#00D4D4] bg-[#00D4D4]/5' : 'border-white/10 hover:border-white/20'
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadFile(f); }}
          />
          <div className="text-4xl mb-4">📄</div>
          {uploading ? (
            <p className="text-[#00D4D4] animate-pulse font-medium">Uploading and processing...</p>
          ) : (
            <>
              <p className="font-medium mb-1">Drop your screenplay PDF here</p>
              <p className="text-sm text-white/40">or click to browse — PDF only, max 50MB</p>
            </>
          )}
        </div>

        {uploadError && (
          <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {uploadError}
          </div>
        )}

        {/* Scripts list */}
        <div className="space-y-4">
          {project.scripts.map((script) => (
            <div key={script.id} className="rounded-xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{script.filename}</p>
                  <p className="text-sm text-white/40 mt-0.5">
                    {script.pageCount} pages · {new Date(script.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3 ml-4">
                  <span className={`rounded-full border px-3 py-1 text-xs font-medium ${STATUS_COLORS[script.status] || ''}`}>
                    {STATUS_LABELS[script.status] || script.status}
                  </span>
                  {script.status === 'done' && (
                    <Link
                      href={`/projects/${id}/breakdown?scriptId=${script.id}`}
                      className="rounded-lg bg-[#00D4D4] px-4 py-2 text-sm font-semibold text-black hover:bg-[#00bfbf] transition-colors"
                    >
                      View breakdown
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
