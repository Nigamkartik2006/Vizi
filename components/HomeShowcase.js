"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import {
  FiArrowRight,
  FiExternalLink,
  FiGithub,
  FiLayers,
  FiUser,
  FiZap,
} from "react-icons/fi";
import { db } from "@/shared/firebaseConfig";
import { sampleProjects } from "@/Data/sampleProjects";
import { techStack } from "@/Data/techStack";

function getProjectThumbnail(project) {
  if (project.thumbnailUrl) return project.thumbnailUrl;
  if (typeof project.thumbnail === "string") return project.thumbnail;
  if (project.thumbnail?.url) return project.thumbnail.url;
  const firstImg = project.images?.[0];
  return typeof firstImg === "string" ? firstImg : firstImg?.url || null;
}

export default function HomeShowcase() {
  const [selectedTech, setSelectedTech] = useState("All");
  const [communityProjects, setCommunityProjects] = useState([]);

  useEffect(() => {
    let active = true;
    const communityQuery = query(collection(db, "ViziProjects"), limit(12));

    getDocs(communityQuery)
      .then((snapshot) => {
        if (!active) return;
        const items = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setCommunityProjects(items);
      })
      .catch(() => {
        // Keep curated showcase visible even if Firestore read rules restrict anonymous reads.
      });

    return () => {
      active = false;
    };
  }, []);

  const allProjects = [...communityProjects, ...sampleProjects];
  const visibleProjects =
    selectedTech === "All"
      ? allProjects
      : allProjects.filter(
          (project) =>
            Array.isArray(project.techStack) &&
            project.techStack.includes(selectedTech)
        );

  const filterOptions = ["All", ...techStack.map((item) => item.name)];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-300 backdrop-blur-md">
          <FiZap className="text-cyan-400" />
          <span>Discover &amp; Showcase Next-Gen Builds</span>
        </span>

        <h1 className="mt-5 bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
          Where Creators Share Cool Projects
        </h1>

        <p className="mt-4 text-base text-slate-400 sm:text-lg">
          Explore standout apps, experiments, and UI systems from builders around
          the web — or publish your own build with live thumbnails and media.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/create-project"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:opacity-90"
          >
            <span>Submit a Project</span>
            <FiArrowRight />
          </Link>
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-medium text-slate-200 backdrop-blur-md transition-colors hover:bg-white/10"
          >
            <FiUser className="text-cyan-400" />
            <span>View My Profile</span>
          </Link>
        </div>
      </section>

      <section className="mt-14">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <FiLayers className="text-lg text-cyan-400" />
            <h2 className="text-xl font-semibold text-white">
              Featured Projects
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {filterOptions.map((tech) => {
              const active = selectedTech === tech;
              return (
                <button
                  key={tech}
                  type="button"
                  onClick={() => setSelectedTech(tech)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                    active
                      ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/20"
                      : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200"
                  }`}
                >
                  {tech}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProjects.map((project) => {
            const thumb = getProjectThumbnail(project);
            const author = project.authorName || project.userName || "Creator";

            return (
              <article
                key={project.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/65 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/40 hover:shadow-xl hover:shadow-cyan-500/10"
              >
                <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-slate-950">
                  {thumb ? (
                    <Image
                      src={thumb}
                      alt={project.projectName || "Project thumbnail"}
                      fill
                      unoptimized={thumb.startsWith("data:")}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950/60 to-cyan-950/40 text-xs font-medium text-slate-400">
                      No Thumbnail
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <h3 className="text-lg font-semibold text-white group-hover:text-cyan-300 transition-colors">
                      {project.projectName || "Untitled Project"}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">
                      {project.description}
                    </p>
                  </div>

                  {Array.isArray(project.techStack) &&
                    project.techStack.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {project.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}

                  <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
                    <span className="truncate">By {author}</span>

                    <div className="flex items-center gap-2">
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.projectName} GitHub`}
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <FiGithub />
                        </a>
                      )}
                      {project.appDemoUrl && (
                        <a
                          href={project.appDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.projectName} Live Demo`}
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-cyan-300"
                        >
                          <FiExternalLink />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
