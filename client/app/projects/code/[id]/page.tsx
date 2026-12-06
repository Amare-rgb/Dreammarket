"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Code2, ExternalLink, LoaderCircle } from "lucide-react";
import { api } from "@/lib/api";
import { launchVsCode } from "@/lib/launchers";

export default function CodeProjectHandoffPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id || "";
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [name, setName] = useState("");

  useEffect(() => {
    if (!id) return;

    // "new" → create + save the project on DreamMar first, then open vscode.dev
    if (id === "new") {
      let active = true;
      api
        .post("/api/projects", {
          type: "code",
          name: "Untitled code project",
          content: "",
          language: "plaintext",
        })
        .then((res) => {
          const newId = res.data?.project?.id;
          if (!active) return;
          if (newId) {
            router.replace(`/projects/code/${newId}`);
          } else {
            setStatus("error");
          }
        })
        .catch(() => {
          if (active) setStatus("error");
        });
      return () => {
        active = false;
      };
    }

    let active = true;
    api
      .get(`/api/projects/${id}`)
      .then((res) => {
        if (!active) return;
        const p = res.data?.project;
        if (!p || p.type !== "code") {
          setStatus("error");
          return;
        }
        setName(p.name);
        if (p.content) {
          void navigator.clipboard?.writeText(p.content).catch(() => {});
        }
        setStatus("ready");
        launchVsCode();
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [id, router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 text-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
          {status === "loading" ? (
            <LoaderCircle className="h-7 w-7 animate-spin" />
          ) : (
            <Code2 size={26} />
          )}
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-slate-900">
          {status === "error" ? "Project not found" : "Opening VS Code Online"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {status === "loading" && "Saving your project on DreamMar…"}
          {status === "ready" &&
            `"${name}" is saved on DreamMar. Your code was copied to the clipboard — paste it into vscode.dev to continue editing.`}
          {status === "error" &&
            "This code project doesn't exist or you don't have access to it."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {status !== "loading" && (
            <button
              type="button"
              onClick={launchVsCode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#1e40af]"
            >
              <ExternalLink size={15} /> Open vscode.dev
            </button>
          )}
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <ArrowLeft size={15} /> Back to projects
          </Link>
        </div>
      </div>
    </main>
  );
}
