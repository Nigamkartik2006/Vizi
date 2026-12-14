"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { deleteObject, ref } from "firebase/storage";
import {
  FiExternalLink,
  FiFileText,
  FiFolder,
  FiGithub,
  FiTrash2,
  FiVideo,
  FiYoutube,
} from "react-icons/fi";
import { db, storage } from "@/shared/firebaseConfig";

const PROJECT_LINKS = [
  { key: "appDemoUrl", label: "Live Demo", Icon: FiExternalLink },
  { key: "githubUrl", label: "GitHub", Icon: FiGithub },
  { key: "figmaUrl", label: "Figma", Icon: FiExternalLink },
  { key: "youtubeUrl", label: "YouTube", Icon: FiYoutube },
  { key: "portfolioUrl", label: "Portfolio", Icon: FiExternalLink },
];

function getCreatedTimeMs(project) {
  if (typeof project.createdAt?.toMillis === "function") {
    return project.createdAt.toMillis();
  }
  const numericId = Number(project.id);
  return Number.isFinite(numericId) ? numericId : 0;
}

function getStorageTargets(project) {
  const candidates = [
    project.thumbnail,
    ...(Array.isArray(project.images) ? project.images : []),
    ...(Array.isArray(project.files) ? project.files : []),
    project.video,
  ];
  return candidates
    .map((item) => (typeof item === "string" ? item : item?.storagePath || item?.url))
    .filter((target) => Boolean(target) && !target.startsWith("data:"));
}

export default function ProjectList() {
  const { data: session, status } = useSession();
  const userEmail = session?.user?.email || null;
  const [projectsState, setProjectsState] = useState({
    email: null,
    items: [],
    error: null,
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    if (!userEmail) return;

    let isActive = true;

    const projectsQuery = query(
      collection(db, "ViziProjects"),
      where("userEmail", "==", userEmail)
    );

    getDocs(projectsQuery)
      .then((snapshot) => {
        if (!isActive) return;
        const items = snapshot.docs
          .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
          .sort((a, b) => getCreatedTimeMs(b) - getCreatedTimeMs(a));
        setProjectsState({ email: userEmail, items, error: null });
      })
      .catch((err) => {
        if (!isActive) return;
        setProjectsState({
          email: userEmail,
          items: [],
          error:
            err instanceof Error
              ? err.message
              : "Failed to load your submitted projects.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [userEmail]);

  const handleDeleteProject = async (project) => {
    setDeletingId(project.id);
    setDeleteError(null);

    try {
      const storageTargets = getStorageTargets(project);
      if (storageTargets.length > 0) {
        await Promise.allSettled(
          storageTargets.map((target) => deleteObject(ref(storage, target)))
        );
      }

      await deleteDoc(doc(db, "ViziProjects", project.id));

      setProjectsState((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== project.id),
      }));
      setConfirmDeleteId(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Failed to delete project from Firebase."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const loading = Boolean(userEmail && projectsState.email !== userEmail);
  const projects = projectsState.email === userEmail ? projectsState.items : [];
  const error = projectsState.email === userEmail ? projectsState.error : null;

  if (status === "loading" || loading) {
    return (
      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Submitted Projects
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-48 animate-pulse rounded-xl border border-white/10 bg-white/5"
            />
          ))}
        </div>
      </section>
    );
  }

  if (!userEmail) {
    return (
      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-center backdrop-blur-xl">
        <FiFolder className="mx-auto mb-2 text-2xl text-slate-400" />
        <h2 className="text-lg font-semibold text-white">Submitted Projects</h2>
        <p className="mt-1 text-sm text-slate-400">
          Sign in to see the projects you have submitted.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 shadow-xl shadow-black/30 backdrop-blur-xl">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Submitted Projects
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            {projects.length === 1
              ? "1 project submitted"
              : `${projects.length} projects submitted`}
          </p>
        </div>
      </div>

      {(error || deleteError) && (
        <p className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {deleteError || error}
        </p>
      )}

      {!error && projects.length === 0 && (
        <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/40 p-8 text-center">
          <FiFolder className="mx-auto mb-2 text-2xl text-slate-400" />
          <p className="text-sm font-medium text-slate-300">
            You haven&apos;t submitted any projects yet.
          </p>
          <Link
            href="/create-project"
            className="mt-3 inline-flex items-center rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            Create Your First Project
          </Link>
        </div>
      )}

      {!error && projects.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {projects.map((project) => {
            const firstImage = project.thumbnail || project.images?.[0];
            const previewUrl =
              typeof firstImage === "string" ? firstImage : firstImage?.url;
            const links = PROJECT_LINKS.filter(({ key }) => project[key]);
            const isConfirming = confirmDeleteId === project.id;
            const isDeleting = deletingId === project.id;

            return (
              <article
                key={project.id}
                className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 transition-all hover:border-cyan-400/40 hover:shadow-lg hover:shadow-cyan-500/10"
              >
                {previewUrl && (
                  <div className="relative h-48 w-full border-b border-white/10 bg-slate-900">
                    <Image
                      src={previewUrl}
                      alt={project.projectName || "Project preview"}
                      fill
                      unoptimized={previewUrl.startsWith("data:")}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {project.projectName || "Untitled Project"}
                      </h3>
                      {project.description && (
                        <p className="mt-1 line-clamp-3 text-sm text-slate-400">
                          {project.description}
                        </p>
                      )}
                    </div>

                    {!isConfirming ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(project.id)}
                        disabled={Boolean(deletingId)}
                        aria-label={`Delete ${project.projectName || "project"}`}
                        className="shrink-0 cursor-pointer rounded-lg border border-white/10 bg-white/5 p-2 text-slate-400 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-50"
                      >
                        <FiTrash2 className="text-sm" />
                      </button>
                    ) : (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(project)}
                          disabled={isDeleting}
                          className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-500 disabled:opacity-60"
                        >
                          {isDeleting ? "Deleting..." : "Confirm"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                          className="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-slate-300 hover:bg-white/10 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {Array.isArray(project.techStack) &&
                    project.techStack.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {project.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}

                  {links.length > 0 && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      {links.map(({ key, label, Icon }) => (
                        <a
                          key={key}
                          href={project[key]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-cyan-400/40 hover:bg-white/10"
                        >
                          <Icon className="text-cyan-400" />
                          <span>{label}</span>
                        </a>
                      ))}
                    </div>
                  )}

                  {(project.files?.length > 0 || project.video?.url) && (
                    <div className="flex flex-wrap gap-2 border-t border-white/10 pt-2 text-xs text-slate-400">
                      {project.files?.map((file, idx) =>
                        file?.url ? (
                          <a
                            key={`${file.name}-${idx}`}
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-cyan-300"
                          >
                            <FiFileText />
                            <span>{file.name}</span>
                          </a>
                        ) : null
                      )}
                      {project.video?.url && (
                        <a
                          href={project.video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-violet-300"
                        >
                          <FiVideo />
                          <span>{project.video.name || "Project Video"}</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
