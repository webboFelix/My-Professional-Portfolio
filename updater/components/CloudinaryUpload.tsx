"use client";

import { useState, useRef, useEffect } from "react";
import axios from "axios";
import {
  X,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  FileText,
  CheckCircle,
} from "lucide-react";

interface CloudinaryUploadProps {
  onUpload: (
    url: string,
    publicId?: string,
    duration?: number,
    thumbnail?: string,
    document?: { previewUrl: string; extension: string; size: number },
  ) => void;
  resourceType: "image" | "video" | "markdown" | "document" | "writeup";
  label?: string;
  initialPreview?: string;
}

export default function CloudinaryUpload({
  onUpload,
  resourceType,
  label,
  initialPreview,
}: CloudinaryUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const callbackRef = useRef(onUpload);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(initialPreview || null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
  } | null>(null);
  const [uploadData, setUploadData] = useState<{
    url: string;
    publicId?: string;
    duration?: number;
    thumbnail?: string;
    previewUrl?: string;
    extension?: string;
    size?: number;
  } | null>(null);

  // Keep callback ref up to date
  useEffect(() => {
    callbackRef.current = onUpload;
  }, [onUpload]);

  const uploadFile = async (file: File) => {
    if (uploading) return;

    if (resourceType === "image" && !file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }
    if (resourceType === "video" && !file.type.startsWith("video/")) {
      setError("Please select a video file");
      return;
    }
    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    if (
      (resourceType === "markdown" && extension !== "md") ||
      (["document", "writeup"].includes(resourceType) &&
        !["md", "pdf", "ppt", "pptx"].includes(extension))
    ) {
      setError(
        ["document", "writeup"].includes(resourceType)
          ? "Choose a .md, .pdf, .ppt or .pptx file."
          : "Please select a Markdown (.md) file.",
      );
      return;
    }
    const maxDocumentSize =
      Number(process.env.NEXT_PUBLIC_DOCUMENT_MAX_FILE_SIZE_MB) || 25;
    if (
      ["document", "writeup"].includes(resourceType) &&
      file.size > maxDocumentSize * 1024 * 1024
    ) {
      setError(`Files must be ${maxDocumentSize} MB or smaller.`);
      return;
    }

    setUploading(true);
    setError(null);
    setProgress(0);
    setSelectedFile({ name: file.name, size: file.size });

    const formData = new FormData();
    if (resourceType === "image") {
      formData.append("image", file);
    } else if (resourceType === "video") {
      formData.append("video", file);
    } else if (resourceType === "markdown") {
      formData.append("markdown", file);
    } else if (resourceType === "document" || resourceType === "writeup") {
      formData.append("file", file);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    try {
      const endpoint =
        resourceType === "document"
          ? "/api/upload/documents"
          : resourceType === "writeup"
            ? "/api/upload/writeup"
            : `/api/upload/${resourceType}`;
      const response = await axios.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
        signal: controller.signal,
        onUploadProgress: (event) => {
          const total = event.total || file.size;
          setProgress(Math.min(100, Math.round((event.loaded / total) * 100)));
        },
      });
      const { url, publicId, previewUrl } = response.data;

      if (["markdown", "document", "writeup"].includes(resourceType)) {
        setPreview(file.name);
      } else {
        setPreview(url);
      }

      // Store upload data
      const data = {
        url,
        publicId,
        duration: response.data.duration,
        thumbnail: response.data.thumbnailUrl,
        previewUrl,
        extension,
        size: file.size,
      };
      setUploadData(data);

      // Reset file input using ref
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      callbackRef.current(
        data.url,
        data.publicId,
        data.duration,
        data.thumbnail,
        ["document", "writeup"].includes(resourceType)
          ? { previewUrl: data.previewUrl || data.url, extension, size: file.size }
          : undefined,
      );
    } catch (err: unknown) {
      if (axios.isCancel(err) || (err as { code?: string }).code === "ERR_CANCELED") {
        setError("Upload cancelled.");
        return;
      }
      const axiosErr = err as {
        response?: { data?: { error?: string } };
        code?: string;
      };
      const msg =
        axiosErr.response?.data?.error || "Upload failed. Check backend.";
      setError(msg);
    } finally {
      abortControllerRef.current = null;
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  };

  const clear = () => {
    abortControllerRef.current?.abort();
    setPreview(null);
    setError(null);
    setUploadData(null);
    setSelectedFile(null);
    setProgress(0);
    callbackRef.current("");
  };

  const formatSize = (size: number) =>
    size < 1024 * 1024
      ? `${(size / 1024).toFixed(0)} KB`
      : `${(size / (1024 * 1024)).toFixed(2)} MB`;

  const getAccept = () => {
    if (resourceType === "image") return "image/*";
    if (resourceType === "video") return "video/*";
    if (resourceType === "markdown") return ".md,text/markdown";
    if (resourceType === "document" || resourceType === "writeup")
      return ".md,.pdf,.ppt,.pptx,text/markdown,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation";
    return "";
  };

  const getIcon = () => {
    if (resourceType === "image")
      return <ImageIcon size={40} className="text-gray-500" aria-hidden="true" />;
    if (resourceType === "video")
      return <FileVideo size={40} className="text-gray-500" />;
    if (resourceType === "markdown")
      return <FileText size={40} className="text-gray-500" />;
    if (resourceType === "document" || resourceType === "writeup")
      return <FileText size={40} className="text-gray-500" />;
    return null;
  };

  const getPreviewText = () => {
    if (resourceType === "image") return "PNG, JPG, WebP";
    if (resourceType === "video") return "MP4, WebM, MOV";
    if (resourceType === "markdown") return "Markdown (.md) files only";
    if (resourceType === "document" || resourceType === "writeup")
      return "Markdown, PDF and PowerPoint (.md, .pdf, .ppt, .pptx) · max 25 MB";
    return "";
  };

  return (
    <div className="space-y-3">
      {label && (
        <label className="block text-sm font-medium text-gray-200">
          {label}
        </label>
      )}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`upload-surface transition ${
          dragOver
            ? "border-cyan-400 bg-cyan-500/10 shadow-lg shadow-cyan-500/10"
            : "border-dashed border-white/20 bg-white/[0.02] hover:border-cyan-500/40 hover:bg-white/[0.05]"
        }`}
      >
        {preview ? (
          <div className="relative inline-block w-full">
            <div className="relative">
              {resourceType === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt="Preview"
                  className="upload-preview upload-image-preview"
                />
              ) : resourceType === "video" ? (
                <video src={preview} controls className="upload-preview" />
              ) : (
                <div className="mx-auto flex max-w-sm items-center gap-3 rounded-lg bg-green-500/10 p-4 text-green-400">
                  <FileText size={24} />
                  <span className="text-sm font-medium">{preview}</span>
                </div>
              )}
              {uploadData && (
                <div className="mt-2 flex items-center gap-2 rounded-lg bg-green-500/20 px-4 py-2 text-green-400">
                  <CheckCircle size={20} />
                  <span className="text-sm font-medium">
                    Upload successful
                    {uploadData.extension
                      ? ` · .${uploadData.extension} · ${formatSize(uploadData.size || 0)}`
                      : ""}
                  </span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={clear}
              className="absolute right-3 top-3 rounded-full bg-red-600 p-2 text-white shadow-lg transition hover:bg-red-700"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <label className="block cursor-pointer">
            <input
              ref={fileInputRef}
              type="file"
              accept={getAccept()}
              onChange={handleFileChange}
              className="hidden"
              disabled={uploading}
            />
            <div className="flex flex-col items-center gap-3">
              {uploading ? (
                <Loader2 size={40} className="animate-spin text-cyan-400" />
              ) : (
                getIcon()
              )}
              <div className="text-center">
                <p className="text-sm font-medium text-gray-300">
                  {uploading
                    ? `Uploading ${selectedFile?.name || "file"}...`
                    : `Drop ${resourceType} here or click to browse`}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {selectedFile && uploading
                    ? `${formatSize(selectedFile.size)} · ${progress}%`
                    : getPreviewText()}
                </p>
                {uploading && (
                  <div
                    className="mt-3 h-2 w-64 max-w-full overflow-hidden rounded-full bg-white/10"
                    role="progressbar"
                    aria-label="Upload progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                  >
                    <div
                      className="h-full rounded-full bg-cyan-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </label>
        )}
      </div>
      {uploading && (
        <button
          type="button"
          onClick={() => abortControllerRef.current?.abort()}
          className="rounded-lg border border-red-500/30 px-3 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
        >
          Cancel upload
        </button>
      )}
      {error && <p className="text-sm font-medium text-red-400">{error}</p>}
    </div>
  );
}
