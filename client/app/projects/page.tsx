"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Code2,
  FileCode2,
  FolderOpen,
  LoaderCircle,
  Plus,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { api } from "@/lib/api";

interface SavedProject {
  id: string;
  type: "code" | "video";
  name: string;
  content: string;
  fileUrl: string | null;
  language: string | null;
  createdAt: string;
  updatedAt: string;
}

type Filter = "all" | "code" | "video";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newType, setNewType] = useState<"code" | "video" | null>(null);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("type");
    if (t === "code" || t === "video") {
      // Defer to satisfy the set-state-in-effect lint rule
      const id = setTimeout(() => setFilter(t), 0);
      return () => clearTimeout(id);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.get("/api/projects", { params: { limit: 200 } });
        if (active) setProjects(res.data?.projects || []);
      } catch (err) {
        if (active) {
          setError(
            (err as { response?: { data?: { error?: string } } })?.response?.data
              ?.error || "Failed to load your projects."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () => (filter === "all" ? projects : projects.filter((p) => p.type === filter)),
    [projects, filter]
  );

  const codeCount = projects.filter((p) => p.type === "code").length;
  const videoCount = projects.filter((p) => p.type === "video").length;

  const removeProject = async (project: SavedProject) => {
    if (!window.confirm(`Delete "${project.name}"? This cannot be undone.`)) return;
    setDeletingId(project.id);
    try {
      await api.delete(`/api/projects/${project.id}`);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
    } catch {
      setError("Failed to delete the project.");
    } finally {
      setDeletingId(null);
    }
  };

  const editorPath = (p: SavedProject) =>
    p.type === "code" ? `/projects/code/${p.id}` : `/projects/video/${p.id}`;

  const openNewDialog = (type: "code" | "video") => {
    setNewType(type);
    setNewName("");
    setCreateError("");
  };

  const createProject = async () => {
    if (!newType || creating) return;
    const name = newName.trim() || (newType === "code" ? "Untitled code project" : "Untitled video project");
    setCreating(true);
    setCreateError("");
    try {
      const res = await api.post("/api/projects", {
        type: newType,
        name,
        content: newType === "video" ? "{}" : "",
        language: newType === "code" ? "plaintext" : undefined,
      });
      const newId = res.data?.project?.id;
      if (!newId) throw new Error("No project id returned");
      setProjects((prev) => [
        {
          id: newId,
          type: newType,
          name,
          content: newType === "video" ? "{}" : "",
          fileUrl: null,
          language: newType === "code" ? "plaintext" : null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setNewType(null);
      router.push(`/projects/${newType}/${newId}`);
    } catch (err) {
      setCreateError(
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error || "Failed to create the project."
      );
    } finally {
      setCreating(false);
    }
  };

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: projects.length },
    { key: "code", label: "Code", count: codeCount },
    { key: "video", label: "Video", count: videoCount },
  ];

  return (
    <main className="min-h-screen bg-[#f8fafc] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#EB6D3D]">
            Edit Smarter
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
            My Projects
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your saved code and video projects — open, edit, or delete them anytime.
          </p>
        </div>

        {/* New project buttons — one on each side */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => openNewDialog("code")}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1d4ed8] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1e40af]"
          >
            <Plus size={16} /> New code project
          </button>
          <button
            type="button"
            onClick={() => openNewDialog("video")}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EB6D3D] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#cf5427]"
          >
            <Plus size={16} /> New video project
          </button>
        </div>

        {/* Filter tabs */}
        <div className="mt-8 flex gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                filter === tab.key
                  ? "bg-[#20283a] text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label} <span className="opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {/* Project grid */}
        {loading ? (
          <div className="flex justify-center py-20">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#EB6D3D]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <FolderOpen size={40} className="mx-auto text-slate-300" />
            <p className="mt-4 text-base font-semibold text-slate-700">
              {projects.length === 0 ? "No saved projects yet" : "Nothing in this category"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {projects.length === 0
                ? "Create a code or video project above and it will be saved to your account."
                : "Try a different filter, or create a new project."}
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <li
                key={p.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#EB6D3D]/50 hover:shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      p.type === "code"
                        ? "bg-blue-50 text-[#1d4ed8]"
                        : "bg-orange-50 text-[#EB6D3D]"
                    }`}
                  >
                    {p.type === "code" ? <FileCode2 size={22} /> : <Video size={22} />}
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeProject(p)}
                    disabled={deletingId === p.id}
                    aria-label={`Delete ${p.name}`}
                    className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                  >
                    {deletingId === p.id ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>

                <h2 className="mt-3 truncate text-base font-bold text-slate-900">
                  {p.name}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {p.type === "code" ? (
                    <span className="inline-flex items-center gap-1">
                      <Code2 size={12} /> {p.language || "plaintext"}
                    </span>
                  ) : (
                    "Video project"
                  )}
                  {" · "}
                  {formatDate(p.updatedAt)}
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <Link
                    href={editorPath(p)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold text-white transition ${
                      p.type === "code"
                        ? "bg-[#1d4ed8] hover:bg-[#1e40af]"
                        : "bg-[#EB6D3D] hover:bg-[#cf5427]"
                    }`}
                  >
                    {p.type === "code" ? <Code2 size={15} /> : <Video size={15} />}
                    {p.type === "code" ? "Open in editor" : "Open editor"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => router.push(editorPath(p))}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 ring-1 ring-slate-200 transition hover:bg-slate-50"
                  >
                    Edit
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* New project dialog */}
      {newType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
          onClick={() => !creating && setNewType(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                New {newType === "code" ? "code" : "video"} project
              </h2>
              <button
                type="button"
                onClick={() => setNewType(null)}
                disabled={creating}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Give your project a name — it will be saved to your account, then the online editor opens.
            </p>
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void createProject();
              }}
              maxLength={120}
              placeholder={newType === "code" ? "e.g. Portfolio website" : "e.g. Product launch video"}
              className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#EB6D3D] focus:ring-1 focus:ring-[#EB6D3D]"
            />
            {createError && (
              <p className="mt-2 text-sm text-red-600">{createError}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewType(null)}
                disabled={creating}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void createProject()}
                disabled={creating}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white transition disabled:opacity-60 ${
                  newType === "code"
                    ? "bg-[#1d4ed8] hover:bg-[#1e40af]"
                    : "bg-[#EB6D3D] hover:bg-[#cf5427]"
                }`}
              >
                {creating && <LoaderCircle size={15} className="animate-spin" />}
                {creating ? "Saving…" : "Create & open editor"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
