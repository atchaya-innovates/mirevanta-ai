"use client";

import * as React from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ImageDropzone({
  value,
  onChange,
  onError,
}: {
  value: string;
  onChange: (url: string) => void;
  onError?: (msg: string) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  const handleFile = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      onError?.("Please choose a JPEG, PNG, WEBP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError?.("Image must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        onError?.(data.error || "Image upload failed.");
        return;
      }
      onChange(data.url);
    } catch {
      onError?.("Could not upload image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {value ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
          <div className="relative h-56 w-full overflow-hidden rounded-xl bg-slate-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Uploaded item preview"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-700">
              Image uploaded and ready
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
              >
                Replace
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => onChange("")}
                disabled={uploading}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all",
            dragging
              ? "border-[#8B5CF6] bg-[#EDE9FE]/55"
              : "border-slate-200 bg-[#FAFAFC] hover:border-[#8B5CF6]/60 hover:bg-[#EDE9FE]/25"
          )}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#7C3AED]">
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : dragging ? (
              <UploadCloud className="h-6 w-6" />
            ) : (
              <ImagePlus className="h-6 w-6" />
            )}
          </div>
          <p className="mt-3 text-sm font-semibold text-[#1E293B]">
            {uploading
              ? "Uploading your image..."
              : "Drag and drop an item photo, or click to browse"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            JPEG, PNG, WEBP, or GIF up to 5 MB (optional, helps AI matching &amp; verification)
          </p>
        </div>
      )}
    </div>
  );
}
