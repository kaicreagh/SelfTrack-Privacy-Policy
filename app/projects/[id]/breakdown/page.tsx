'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

interface Element {
  id: string;
  category: string;
  name: string;
  color: string;
}

interface Scene {
  id: string;
  sceneNumber: string;
  heading: string;
  location: string;
  timeOfDay: string;
  rawText: string;
  elements: Element[];
}

interface Script {
  id: string;
  filename: string;
  status: string;
  pageCount: number;
  scenes: Scene[];
}

const CATEGORIES = [
  { key: 'characters', label: 'Characters', color: '#FF6B6B' },
  { key: 'props', label: 'Props', color: '#FFD93D' },
  { key: 'setDecoration', label: 'Set Decoration', color: '#6BCB77' },
  { key: 'specialEffects', label: 'Special Effects', color: '#FF9F43' },
  { key: 'makeup', label: 'Makeup', color: '#C77DFF' },
  { key: 'costumes', label: 'Costumes', color: '#4ECDC4' },
] as const;

type CategoryKey = (typeof CATEGORIES)[number]['key'];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

function ElementChip({
  element,
  onDelete,
  onEdit,
}: {
  element: Element;
  onDelete: () => void;
  onEdit: (name: string, category: CategoryKey) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(element.name);
  const [category, setCategory] = useState<CategoryKey>(element.category as CategoryKey);

  function save() {
    if (name.trim()) onEdit(name.trim(), category);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-black p-2">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
          className="flex-1 bg-transparent text-xs text-white focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as CategoryKey)}
          className="bg-transparent text-xs text-white/50 focus:outline-none"
        >
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key} className="bg-black">{c.label}</option>
          ))}
        </select>
        <button onClick={save} className="text-[#00D4D4] text-xs">Save</button>
        <button onClick={() => setEditing(false)} className="text-white/30 text-xs">×</button>
      </div>
    );
  }

  return (
    <div
      className="group flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
      style={{ background: element.color + '20', color: element.color, border: `1px solid ${element.color}40` }}
    >
      <span className="cursor-pointer" onClick={() => setEditing(true)}>{element.name}</span>
      <button
        onClick={() => setEditing(true)}
        className="opacity-0 group-hover:opacity-70 hover:opacity-100 transition-opacity"
      >
        ✏️
      </button>
      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-70 hover:opacity-100 transition-opacity"
      >
        ×
      </button>
    </div>
  );
}

function BreakdownContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const scriptId = searchParams.get('scriptId') || '';
  const router = useRouter();

  const [script, setScript] = useState<Script | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedScene, setSelectedScene] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [newElementName, setNewElementName] = useState('');
  const [newElementCategory, setNewElementCategory] = useState<CategoryKey>('props');
  const [exporting, setExporting] = useState(false);

  const fetchScript = useCallback(async () => {
    const res = await fetch(`/api/scripts/${scriptId}/breakdown`);
    if (res.status === 401) { router.push('/login'); return; }
    if (!res.ok) return;
    const data = await res.json();
    setScript(data);
    setLoading(false);
    if (!selectedScene && data.scenes?.length > 0) {
      setSelectedScene(data.scenes[0].id);
    }
  }, [scriptId, router, selectedScene]);

  useEffect(() => {
    if (scriptId) fetchScript();
  }, [fetchScript, scriptId]);

  const activeScene = script?.scenes.find((s) => s.id === selectedScene) || null;

  async function deleteElement(elementId: string) {
    await fetch(`/api/elements/${elementId}`, { method: 'DELETE' });
    setScript((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map((s) => ({
          ...s,
          elements: s.elements.filter((e) => e.id !== elementId),
        })),
      };
    });
  }

  async function editElement(elementId: string, name: string, category: CategoryKey) {
    const color = CATEGORY_MAP[category]?.color || '#00D4D4';
    await fetch(`/api/elements/${elementId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, category, color }),
    });
    setScript((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map((s) => ({
          ...s,
          elements: s.elements.map((e) =>
            e.id === elementId ? { ...e, name, category, color } : e
          ),
        })),
      };
    });
  }

  async function addElement(sceneId: string) {
    if (!newElementName.trim()) return;
    const color = CATEGORY_MAP[newElementCategory]?.color || '#00D4D4';
    const res = await fetch(`/api/scenes/${sceneId}/elements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newElementName.trim(), category: newElementCategory, color }),
    });
    if (!res.ok) return;
    const el = await res.json();
    setScript((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.id === sceneId ? { ...s, elements: [...s.elements, el] } : s
        ),
      };
    });
    setNewElementName('');
  }

  async function exportBreakdown(format: 'excel' | 'pdf') {
    setExporting(true);
    try {
      const res = await fetch(`/api/scripts/${scriptId}/export?format=${format}`);
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'excel' ? 'breakdown.xlsx' : 'breakdown_highlighted.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-[#00D4D4] animate-pulse">Loading breakdown...</div>
      </div>
    );
  }

  if (!script) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-white/50">Script not found.</p>
      </div>
    );
  }

  const filteredElements =
    filterCategory === 'all'
      ? activeScene?.elements || []
      : (activeScene?.elements || []).filter((e) => e.category === filterCategory);

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Nav */}
      <nav className="border-b border-white/10 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm">
            <Link href="/dashboard" className="text-white/50 hover:text-white transition-colors">Dashboard</Link>
            <span className="text-white/20">/</span>
            <Link href={`/projects/${id}`} className="text-white/50 hover:text-white transition-colors">Project</Link>
            <span className="text-white/20">/</span>
            <span className="font-medium truncate max-w-[200px]">{script.filename}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportBreakdown('excel')}
              disabled={exporting}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:border-white/30 transition-colors disabled:opacity-50"
            >
              Export Excel
            </button>
            <button
              onClick={() => exportBreakdown('pdf')}
              disabled={exporting}
              className="rounded-lg bg-[#00D4D4] px-4 py-2 text-sm font-semibold text-black hover:bg-[#00bfbf] transition-colors disabled:opacity-50"
            >
              Export PDF
            </button>
          </div>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden">
        {/* Scene list sidebar */}
        <div className="w-64 flex-shrink-0 border-r border-white/10 overflow-y-auto">
          <div className="p-4 border-b border-white/10">
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider">
              Scenes ({script.scenes.length})
            </p>
          </div>
          <div>
            {script.scenes.map((scene) => (
              <button
                key={scene.id}
                onClick={() => setSelectedScene(scene.id)}
                className={`w-full text-left px-4 py-3 border-b border-white/5 transition-colors ${
                  selectedScene === scene.id
                    ? 'bg-[#00D4D4]/10 border-l-2 border-[#00D4D4]'
                    : 'hover:bg-white/5'
                }`}
              >
                <p className="text-xs text-[#00D4D4] font-medium mb-0.5">#{scene.sceneNumber}</p>
                <p className="text-xs text-white/70 truncate">{scene.heading || scene.location}</p>
                <p className="text-xs text-white/30 mt-0.5">{scene.elements.length} elements</p>
              </button>
            ))}
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-y-auto">
          {activeScene ? (
            <div className="p-6 max-w-4xl">
              {/* Scene header */}
              <div className="mb-6">
                <h2 className="text-xl font-bold mb-1">{activeScene.heading}</h2>
                <div className="flex items-center gap-3 text-sm text-white/50">
                  <span>{activeScene.location}</span>
                  {activeScene.timeOfDay && (
                    <>
                      <span>·</span>
                      <span>{activeScene.timeOfDay}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Raw text */}
              <details className="mb-6">
                <summary className="cursor-pointer text-sm text-white/40 hover:text-white/60 transition-colors">
                  Show scene text
                </summary>
                <pre className="mt-3 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-white/60 whitespace-pre-wrap font-mono leading-relaxed overflow-x-auto">
                  {activeScene.rawText}
                </pre>
              </details>

              {/* Category filter */}
              <div className="flex gap-2 flex-wrap mb-4">
                <button
                  onClick={() => setFilterCategory('all')}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    filterCategory === 'all'
                      ? 'bg-white text-black'
                      : 'border border-white/20 text-white/60 hover:text-white'
                  }`}
                >
                  All
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    onClick={() => setFilterCategory(cat.key)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      filterCategory === cat.key
                        ? 'text-black'
                        : 'border text-white/60 hover:text-white'
                    }`}
                    style={
                      filterCategory === cat.key
                        ? { background: cat.color, borderColor: cat.color }
                        : { borderColor: cat.color + '40', color: cat.color }
                    }
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Elements */}
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 mb-4 min-h-[120px]">
                {filteredElements.length === 0 ? (
                  <p className="text-sm text-white/30 text-center py-4">No elements in this category.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {filteredElements.map((el) => (
                      <ElementChip
                        key={el.id}
                        element={el}
                        onDelete={() => deleteElement(el.id)}
                        onEdit={(name, category) => editElement(el.id, name, category)}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Add element */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add element..."
                  value={newElementName}
                  onChange={(e) => setNewElementName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') addElement(activeScene.id); }}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/30 focus:border-[#00D4D4] focus:outline-none transition-colors"
                />
                <select
                  value={newElementCategory}
                  onChange={(e) => setNewElementCategory(e.target.value as CategoryKey)}
                  className="rounded-lg border border-white/10 bg-black px-3 py-2 text-sm text-white focus:border-[#00D4D4] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
                <button
                  onClick={() => addElement(activeScene.id)}
                  disabled={!newElementName.trim()}
                  className="rounded-lg bg-[#00D4D4] px-4 py-2 text-sm font-semibold text-black hover:bg-[#00bfbf] disabled:opacity-50 transition-colors"
                >
                  Add
                </button>
              </div>

              {/* Category breakdown */}
              <div className="mt-8 grid sm:grid-cols-2 gap-4">
                {CATEGORIES.map((cat) => {
                  const items = activeScene.elements.filter((e) => e.category === cat.key);
                  return (
                    <div key={cat.key} className="rounded-xl border border-white/10 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: cat.color }} />
                        <span className="text-xs font-semibold text-white/70">{cat.label}</span>
                        <span className="ml-auto text-xs text-white/30">{items.length}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((el) => (
                          <span
                            key={el.id}
                            className="rounded-full px-2.5 py-0.5 text-xs"
                            style={{ background: cat.color + '20', color: cat.color }}
                          >
                            {el.name}
                          </span>
                        ))}
                        {items.length === 0 && (
                          <span className="text-xs text-white/20">None identified</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-white/30">Select a scene from the sidebar.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BreakdownPage() {
  return (
    <Suspense>
      <BreakdownContent />
    </Suspense>
  );
}
