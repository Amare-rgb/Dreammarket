"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, LoaderCircle, Video } from "lucide-react";
import { api } from "@/lib/api";
import { launchVideoEditor } from "@/lib/launchers";

export default function VideoProjectHandoffPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id || "";
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [name, setName] = useState("");
  const [fileUrl, setFileUrl] = useState("");

  useEffect(() => {
    if (!id) return;

    // "new" → create + save the project on DreamMar first, then open Clipchamp
    if (id === "new") {
      let active = true;
      api
        .post("/api/projects", {
          type: "video",
          name: "Untitled video project",
          content: "{}",
        })
        .then((res) => {
          const newId = res.data?.project?.id;
          if (!active) return;
          if (newId) {
            router.replace(`/projects/video/${newId}`);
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
        if (!p || p.type !== "video") {
          setStatus("error");
          return;
        }
        setName(p.name);
        setFileUrl(p.fileUrl || "");
        setStatus("ready");
        launchVideoEditor();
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
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#EB6D3D]">
          {status === "loading" ? (
            <LoaderCircle className="h-7 w-7 animate-spin" />
          ) : (
            <Video size={26} />
          )}
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-slate-900">
          {status === "error" ? "Project not found" : "Opening Clipchamp"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {status === "loading" && "Saving your project on DreamMar…"}
          {status === "ready" &&
            `"${name}" is saved on DreamMar.${fileUrl ? " Download your video below, then import it into Clipchamp to continue editing." : " Open Clipchamp to start editing."}`}
          {status === "error" &&
            "This video project doesn't exist or you don't have access to it."}
        </p>
        {status === "ready" && fileUrl && (
          <a
            href={fileUrl}
            download
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#EB6D3D] hover:underline"
          >
            <ExternalLink size={14} /> Download saved video
          </a>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {status !== "loading" && (
            <button
              type="button"
              onClick={launchVideoEditor}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EB6D3D] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#cf5427]"
            >
              <ExternalLink size={15} /> Open clipchamp.com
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
