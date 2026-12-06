"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Code2, FileCode2, LoaderCircle, Mail, Scissors, Video } from "lucide-react";
import { api } from "@/lib/api";
import { launchVideoEditor, launchVsCode } from "@/lib/launchers";

interface NewsletterIssue {
  id: string;
  subject: string;
  previewText: string | null;
  publishedAt: string;
}

interface SavedProject {
  id: string;
  type: "code" | "video";
  name: string;
  updatedAt: string;
}

function hasAuthToken() {
  if (typeof window === "undefined") return false;
  return !!(
    localStorage.getItem("authToken") ||
    sessionStorage.getItem("authToken") ||
    localStorage.getItem("token")
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function NewsletterArchivePage() {
  const [issues, setIssues] = useState<NewsletterIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const authed = hasAuthToken();
    const id = setTimeout(() => setSignedIn(authed), 0);
    if (!authed) {
      const id2 = setTimeout(() => setProjectsLoading(false), 0);
      return () => {
        clearTimeout(id);
        clearTimeout(id2);
      };
    }
    api
      .get("/api/projects", { params: { limit: 6 } })
      .then((res) => setProjects(res.data?.projects || []))
      .catch(() => setProjects([]))
      .finally(() => setProjectsLoading(false));
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get("/api/media/newsletter/issues")
      .then((res) => {
        if (active) setIssues(res.data?.items || []);
      })
      .catch(() => {
        if (active) setIssues([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#f8fafc]">
      {/* Edit Smarter header — video background */}
      <section className="relative overflow-hidden bg-[#14110E] px-5 py-14 text-center text-white sm:py-16">
        <video
          className="absolute inset-0 h-full w-full object-cover opacity-80"
          src="/banners/edit.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#14110E]/45 via-[#14110E]/30 to-[#14110E]/60" />
        <div className="relative">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-200/90">
          Weekly Newsletter
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Edit Smarter
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">
          Media industry news, video releases, and the articles everyone is
          reading — delivered to your inbox every week.
        </p>
        <Link
          href="/articles"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-[#14110E] shadow-lg transition hover:bg-amber-50"
        >
          <Mail size={16} /> Subscribe on Articles page
        </Link>

        {/* Smart Edit tools: VS Edit (vscode.dev) + Video Edit (clipchamp.com) */}
        <div className="mx-auto mt-8 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={launchVsCode}
            className="group flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-5 py-4 text-left backdrop-blur-md transition hover:border-white/30 hover:bg-white/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-md transition group-hover:scale-105">
              <Code2 size={19} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-extrabold text-white">VS Edit</span>
              <span className="block truncate text-[11px] text-white/60">vscode.dev — code editor online</span>
            </span>
          </button>
          <button
            type="button"
            onClick={launchVideoEditor}
            className="group flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-5 py-4 text-left backdrop-blur-md transition hover:border-white/30 hover:bg-white/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EB6D3D] text-white shadow-md transition group-hover:scale-105">
              <Video size={19} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-extrabold text-white">Video Edit</span>
              <span className="block truncate text-[11px] text-white/60">clipchamp.com — video editor online</span>
            </span>
          </button>
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-white/50">
          <Scissors size={12} /> Smart cuts + captions
        </p>
        </div>
      </section>

      {/* Saved projects */}
      <section className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Your Saved Projects</h2>
          <Link
            href="/projects"
            className="text-sm font-bold text-[#1d4ed8] hover:underline"
          >
            View all
          </Link>
        </div>
        {projectsLoading ? (
          <div className="flex justify-center py-10">
            <LoaderCircle className="h-6 w-6 animate-spin text-[#1d4ed8]" />
          </div>
        ) : !signedIn ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            <Link href="/auth/signin" className="font-bold text-[#1d4ed8] hover:underline">
              Sign in
            </Link>{" "}
            to save and edit your code and video projects.
          </p>
        ) : projects.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            No saved projects yet.{" "}
            <Link href="/projects" className="font-bold text-[#1d4ed8] hover:underline">
              Create one
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <li key={p.id}>
                <Link
                  href={p.type === "code" ? `/projects/code/${p.id}` : `/projects/video/${p.id}`}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#1d4ed8]/40 hover:shadow"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      p.type === "code" ? "bg-blue-50 text-[#1d4ed8]" : "bg-orange-50 text-[#EB6D3D]"
                    }`}
                  >
                    {p.type === "code" ? <FileCode2 size={18} /> : <Video size={18} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900 group-hover:text-[#1d4ed8]">
                      {p.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {p.type === "code" ? "Code project" : "Video project"} · {formatShortDate(p.updatedAt)}
                    </p>
                  </div>
                  <ArrowRight size={16} className="shrink-0 text-slate-300 transition group-hover:text-[#1d4ed8]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Archive */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h2 className="text-xl font-bold text-slate-900">Past Newsletters</h2>
        {loading ? (
          <div className="flex justify-center py-16">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#1d4ed8]" />
          </div>
        ) : issues.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No newsletters published yet. Check back soon!
          </p>
        ) : (
          <ul className="mt-6 space-y-4">
            {issues.map((issue) => (
              <li key={issue.id}>
                <Link
                  href={`/newsletter/${issue.id}`}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#1d4ed8]/40 hover:shadow"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#1d4ed8]">
                      {formatDate(issue.publishedAt)}
                    </p>
                    <h3 className="mt-1 truncate text-base font-bold text-slate-900 group-hover:text-[#1d4ed8]">
                      {issue.subject}
                    </h3>
                    {issue.previewText && (
                      <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                        {issue.previewText}
                      </p>
                    )}
                  </div>
                  <ArrowRight
                    size={18}
                    className="shrink-0 text-slate-300 transition group-hover:text-[#1d4ed8]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
