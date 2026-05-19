'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Script {
  id: string;
  filename: string;
  status: string;
  pageCount: number;
  createdAt: string;
}

interface Project {
  id: string;
  title: string;
  createdAt: string;
  scripts: Script[];
}

interface UserInfo {
  user: { id: string; name: string; email: string };
  subscription: { tier: string; status: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-400',
  processing: 'text-[#00D4D4]',
  done: 'text-green-400',
  error: 'text-red-400',
};

export default function DashboardPage() {
  const router = useRouter();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/auth/me').then((r) => r.json()),
      fetch('/api/projects').then((r) => r.json()),
    ]).then(([user, projs]) => {
      if (user.error) { router.push('/login'); return; }
      setUserInfo(user);
      setProjects(Array.isArray(projs) ? projs : []);
      setLoading(false);
    }).catch(() => router.push('/login'));
  }, [router]);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      const project = await res.json();
      setProjects([project, ...projects]);
      setNewTitle('');
    } finally {
      setCreating(false);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-[#00D4D4] animate-pulse">Loading...</div>
      </div>
    );
  }

  const tier = userInfo?.subscription?.tier || 'free';

  return (
    <div className="min-h-screen bg-black">
      {/* Nav */}
      <nav className="border-b border-white/10 px-6 py-4">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-[#00D4D4]">ScriptKai</Link>
          <div className="flex items-center gap-4">
            <Link href="/billing" className="text-sm text-white/50 hover:text-white transition-colors capitalize">
              {tier} plan
            </Link>
            <button
              onClick={logout}
              className="text-sm text-white/50 hover:text-white transition-colors"
            >
              Log out
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Your projects</h1>
            <p className="mt-1 text-white/50 text-sm">Hey {userInfo?.user.name}. Let's break down some scripts.</p>
          </div>
        </div>

        {/* Create project */}
        <form onSubmit={createProject} className="mb-8 flex gap-3">
          <input
            type="text"
            placeholder="New project name..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-white/30 focus:border-[#00D4D4] focus:outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={creating || !newTitle.trim()}
            className="rounded-xl bg-[#00D4D4] px-6 py-3 font-semibold text-black hover:bg-[#00bfbf] disabled:opacity-50 transition-colors"
          >
            {creating ? 'Creating...' : 'New project'}
          </button>
        </form>

        {/* Projects grid */}
        {projects.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-16 text-center">
            <p className="text-4xl mb-4">🎬</p>
            <h2 className="text-xl font-semibold mb-2">No projects yet</h2>
            <p className="text-white/50 text-sm">Create a project above, then upload your first screenplay.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group rounded-2xl border border-white/10 bg-white/5 p-6 hover:border-[#00D4D4]/40 transition-colors"
              >
                <h2 className="text-lg font-semibold mb-2 group-hover:text-[#00D4D4] transition-colors">
                  {project.title}
                </h2>
                <p className="text-white/40 text-sm mb-4">
                  {project.scripts.length} script{project.scripts.length !== 1 ? 's' : ''}
                </p>
                {project.scripts.slice(0, 2).map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs text-white/50 mb-1">
                    <span className="truncate max-w-[180px]">{s.filename}</span>
                    <span className={STATUS_COLORS[s.status] || ''}>{s.status}</span>
                  </div>
                ))}
                <p className="mt-4 text-xs text-white/30">
                  {new Date(project.createdAt).toLocaleDateString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
