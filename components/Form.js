"use client";
import Image from "next/image";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FiUpload, FiImage, FiFileText, FiVideo, FiX } from "react-icons/fi";
import { techStack } from "@/Data/techStack";
import { db, storage } from "@/shared/firebaseConfig";

/** Uploads a file to Firebase Storage and returns its metadata and download URL. */
async function uploadProjectAsset(file, path) {
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(
    storageRef,
    file,
    file.type ? { contentType: file.type } : undefined
  );
  const url = await getDownloadURL(snapshot.ref);
  return { name: file.name, url, storagePath: path };
}

/** Compresses an image in the browser to a compact JPEG data URL for Firestore fallback. */
async function compressImageToDataUrl(file, maxWidth = 960, quality = 0.78) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not read image "${file.name}".`));
      el.src = objectUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context is unavailable.");
    ctx.drawImage(img, 0, 0, width, height);

    return { name: file.name, url: canvas.toDataURL("image/jpeg", quality) };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function isStorageUnavailableError(err) {
  const code = err?.code || "";
  return (
    code === "storage/unknown" ||
    code === "storage/bucket-not-found" ||
    code === "storage/project-not-found" ||
    code === "storage/unauthorized"
  );
}

/** Uploads an image to Storage, falling back to a compressed data URL if Storage isn't enabled. */
async function uploadImageWithFallback(file, path) {
  try {
    return await uploadProjectAsset(file, path);
  } catch (err) {
    if (isStorageUnavailableError(err)) {
      return await compressImageToDataUrl(file);
    }
    throw err;
  }
}

const initialFormState = {
  projectName: "",
  description: "",
  appDemoUrl: "",
  figmaUrl: "",
  youtubeUrl: "",
  githubUrl: "",
  portfolioUrl: "",
};

const inputClassName =
  "w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20";

export default function Form() {
  const router = useRouter();
  const { data: session } = useSession();
  const [formData, setFormData] = useState(initialFormState);
  const [selectedTech, setSelectedTech] = useState([]);
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [images, setImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [video, setVideo] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    };
  }, [thumbnailPreview]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (submitted) setSubmitted(false);
    if (error) setError(null);
  };

  const handleTechToggle = (techName) => {
    setSelectedTech((prev) =>
      prev.includes(techName)
        ? prev.filter((item) => item !== techName)
        : [...prev, techName]
    );
    if (submitted) setSubmitted(false);
    if (error) setError(null);
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    setThumbnail(file);
    setThumbnailPreview(file ? URL.createObjectURL(file) : null);
    if (submitted) setSubmitted(false);
    if (error) setError(null);
  };

  const clearThumbnail = () => {
    if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    setThumbnail(null);
    setThumbnailPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSubmitted(false);

    try {
      const projectId = Date.now().toString();
      const basePath = `projects/${projectId}`;

      const uploadBinaryOrExplain = async (file, path) => {
        try {
          return await uploadProjectAsset(file, path);
        } catch (err) {
          if (isStorageUnavailableError(err)) {
            throw new Error(
              'Firebase Storage is not enabled on project "viziproject" yet. Enable Storage in Firebase Console to upload files or videos, or submit with only a thumbnail/images.'
            );
          }
          throw err;
        }
      };

      const [uploadedThumbnail, uploadedImages, uploadedFiles, uploadedVideo] =
        await Promise.all([
          thumbnail
            ? uploadImageWithFallback(
                thumbnail,
                `${basePath}/thumbnail/${thumbnail.name}`
              )
            : Promise.resolve(null),
          Promise.all(
            images.map((img, index) =>
              uploadImageWithFallback(
                img,
                `${basePath}/images/${index}-${img.name}`
              )
            )
          ),
          Promise.all(
            files.map((file, index) =>
              uploadBinaryOrExplain(
                file,
                `${basePath}/files/${index}-${file.name}`
              )
            )
          ),
          video
            ? uploadBinaryOrExplain(video, `${basePath}/video/${video.name}`)
            : Promise.resolve(null),
        ]);

      const inlineImageBytes = [uploadedThumbnail, ...uploadedImages]
        .filter((item) => item?.url?.startsWith("data:"))
        .reduce((sum, item) => sum + item.url.length, 0);

      if (inlineImageBytes > 750000) {
        throw new Error(
          "Selected images exceed Firestore fallback limit (~750 KB). Enable Firebase Storage in Firebase Console or upload fewer/smaller images."
        );
      }

      await setDoc(doc(db, "ViziProjects", projectId), {
        ...formData,
        techStack: selectedTech,
        thumbnail: uploadedThumbnail,
        images: uploadedImages,
        files: uploadedFiles,
        video: uploadedVideo,
        userEmail: session?.user?.email || null,
        userName: session?.user?.name || null,
        userImage: session?.user?.image || null,
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      router.push("/profile");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save project to Firebase."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto my-6 max-w-2xl rounded-2xl border border-white/10 bg-slate-900/75 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Create Project</h1>
        <p className="mt-1 text-sm text-slate-400">
          Add your project details, thumbnail, tech stack, links, and media files.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="projectName"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Project Name <span className="text-rose-400">*</span>
          </label>
          <input
            id="projectName"
            name="projectName"
            type="text"
            required
            value={formData.projectName}
            onChange={handleInputChange}
            placeholder="Enter project name"
            className={inputClassName}
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Project Description <span className="text-rose-400">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            required
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Describe your project..."
            className={inputClassName}
          />
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-slate-200">
            Project Thumbnail
          </span>
          {thumbnailPreview ? (
            <div className="relative overflow-hidden rounded-xl border border-white/15 bg-slate-950/70">
              <div className="relative h-48 w-full">
                <Image
                  src={thumbnailPreview}
                  alt="Thumbnail preview"
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="flex items-center justify-between border-t border-white/10 px-3.5 py-2 text-xs text-slate-300">
                <span className="truncate">{thumbnail?.name}</span>
                <button
                  type="button"
                  onClick={clearThumbnail}
                  className="inline-flex cursor-pointer items-center gap-1 text-rose-400 hover:text-rose-300"
                >
                  <FiX />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="upload-thumbnail"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/30 bg-slate-950/50 p-5 text-center transition-colors hover:border-cyan-400/70 hover:bg-cyan-500/5"
            >
              <FiImage className="mb-1.5 text-2xl text-cyan-400" />
              <span className="text-sm font-medium text-slate-200">
                Add Project Thumbnail
              </span>
              <span className="mt-0.5 text-xs text-slate-400">
                Recommended 16:9 cover image (PNG, JPG, WebP)
              </span>
              <input
                id="upload-thumbnail"
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="hidden"
              />
            </label>
          )}
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-slate-200">
            Select Technology
          </span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {techStack.map((tech) => {
              const checked = selectedTech.includes(tech.name);
              return (
                <label
                  key={tech.id}
                  htmlFor={`tech-${tech.id}`}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    checked
                      ? "border-cyan-400/70 bg-cyan-500/15 text-cyan-200"
                      : "border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/20 hover:bg-white/5"
                  }`}
                >
                  <input
                    id={`tech-${tech.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleTechToggle(tech.name)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                  <span>{tech.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="appDemoUrl"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              App Demo URL
            </label>
            <input
              id="appDemoUrl"
              name="appDemoUrl"
              type="url"
              value={formData.appDemoUrl}
              onChange={handleInputChange}
              placeholder="https://your-demo-app.com"
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="figmaUrl"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              UI/UX Design URL (Figma)
            </label>
            <input
              id="figmaUrl"
              name="figmaUrl"
              type="url"
              value={formData.figmaUrl}
              onChange={handleInputChange}
              placeholder="https://figma.com/file/..."
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="youtubeUrl"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              YouTube Tutorial URL
            </label>
            <input
              id="youtubeUrl"
              name="youtubeUrl"
              type="url"
              value={formData.youtubeUrl}
              onChange={handleInputChange}
              placeholder="https://youtube.com/watch?v=..."
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="githubUrl"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              GitHub Source Code URL
            </label>
            <input
              id="githubUrl"
              name="githubUrl"
              type="url"
              value={formData.githubUrl}
              onChange={handleInputChange}
              placeholder="https://github.com/username/repo"
              className={inputClassName}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="portfolioUrl"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Portfolio URL
          </label>
          <input
            id="portfolioUrl"
            name="portfolioUrl"
            type="url"
            value={formData.portfolioUrl}
            onChange={handleInputChange}
            placeholder="https://your-portfolio.com"
            className={inputClassName}
          />
        </div>

        <div className="space-y-3 pt-1">
          <span className="block text-sm font-medium text-slate-200">
            Upload Media &amp; Files
          </span>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label
              htmlFor="upload-images"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-slate-950/50 p-4 text-center transition-colors hover:border-cyan-400/60 hover:bg-cyan-500/5"
            >
              <FiImage className="mb-1.5 text-xl text-cyan-400" />
              <span className="text-xs font-medium text-slate-200">
                Gallery Images
              </span>
              <span className="mt-0.5 text-[11px] text-slate-400">
                PNG, JPG, GIF, WebP
              </span>
              <input
                id="upload-images"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setImages(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>

            <label
              htmlFor="upload-files"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-slate-950/50 p-4 text-center transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/5"
            >
              <FiFileText className="mb-1.5 text-xl text-indigo-400" />
              <span className="text-xs font-medium text-slate-200">
                Upload Files
              </span>
              <span className="mt-0.5 text-[11px] text-slate-400">
                PDF, ZIP, Docs, etc.
              </span>
              <input
                id="upload-files"
                type="file"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>

            <label
              htmlFor="upload-video"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-slate-950/50 p-4 text-center transition-colors hover:border-violet-400/60 hover:bg-violet-500/5"
            >
              <FiVideo className="mb-1.5 text-xl text-violet-400" />
              <span className="text-xs font-medium text-slate-200">
                Upload Video
              </span>
              <span className="mt-0.5 text-[11px] text-slate-400">
                MP4, WebM, MOV
              </span>
              <input
                id="upload-video"
                type="file"
                accept="video/*"
                onChange={(e) => setVideo(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          {(images.length > 0 || files.length > 0 || video) && (
            <div className="space-y-1.5 rounded-lg border border-white/10 bg-slate-950/60 p-3 text-xs text-slate-300">
              {images.length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <strong>Images:</strong>{" "}
                    {images.map((img) => img.name).join(", ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setImages([])}
                    aria-label="Clear images"
                    className="cursor-pointer text-slate-400 hover:text-rose-400"
                  >
                    <FiX />
                  </button>
                </div>
              )}
              {files.length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <strong>Files:</strong>{" "}
                    {files.map((f) => f.name).join(", ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles([])}
                    aria-label="Clear files"
                    className="cursor-pointer text-slate-400 hover:text-rose-400"
                  >
                    <FiX />
                  </button>
                </div>
              )}
              {video && (
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <strong>Video:</strong> {video.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setVideo(null)}
                    aria-label="Clear video"
                    className="cursor-pointer text-slate-400 hover:text-rose-400"
                  >
                    <FiX />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <FiUpload />
          <span>{isSubmitting ? "Submitting..." : "Submit Project"}</span>
        </button>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
            {error}
          </p>
        )}

        {submitted && (
          <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
            Project &ldquo;{formData.projectName}&rdquo; submitted with{" "}
            {selectedTech.length > 0 ? selectedTech.join(", ") : "no tech selected"}.
          </p>
        )}
      </form>
    </div>
  );
}
