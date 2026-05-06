"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/utils/image";

type Props = {
  value?: string | null;
  onChange: (url: string | null) => void;
  recipeId?: string;
};

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export function ImageUpload({ value, onChange, recipeId }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(
    async (file: File) => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        toast.error("Зөвхөн JPG, PNG, WEBP формат дэмждэг");
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        toast.error("Зургийн хэмжээ 5MB-аас хэтрэхгүй байх ёстой");
        return;
      }

      setUploading(true);
      setProgress(10);

      try {
        const compressed = await compressImage(file);
        setProgress(40);

        const id = recipeId ?? crypto.randomUUID();
        const fileName = `${id}-${Date.now()}.webp`;
        const supabase = createClient();

        const progressInterval = setInterval(() => {
          setProgress((p) => Math.min(p + 5, 85));
        }, 200);

        const { error } = await supabase.storage
          .from("recipe-images")
          .upload(fileName, compressed, { cacheControl: "3600", upsert: false });

        clearInterval(progressInterval);

        if (error) {
          toast.error("Зураг илгээхэд алдаа гарлаа");
          return;
        }

        setProgress(100);

        const {
          data: { publicUrl },
        } = supabase.storage.from("recipe-images").getPublicUrl(fileName);

        // Хуучин зургийг устгах (хэрэв байгаа бол)
        if (value) {
          const oldFileName = value.split("/").pop();
          if (oldFileName) {
            await supabase.storage.from("recipe-images").remove([oldFileName]);
          }
        }

        onChange(publicUrl);
        toast.success("Зураг амжилттай нэмэгдлээ");
      } catch {
        toast.error("Зураг боловсруулахад алдаа гарлаа");
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [value, recipeId, onChange],
  );

  const handleDelete = useCallback(async () => {
    if (!value) return;
    const fileName = value.split("/").pop();
    if (fileName) {
      const supabase = createClient();
      await supabase.storage.from("recipe-images").remove([fileName]);
    }
    onChange(null);
    toast.success("Зураг устгагдлаа");
  }, [value, onChange]);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  if (value && !uploading) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-gray-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="Жорын зураг" className="h-[200px] w-full object-cover" loading="lazy" src={value} />
        <div className="absolute inset-0 flex items-center justify-center gap-3 bg-black/40 opacity-0 transition-opacity hover:opacity-100">
          <button
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100"
            onClick={() => inputRef.current?.click()}
            type="button"
          >
            Солих
          </button>
          <button
            className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
            onClick={() => void handleDelete()}
            type="button"
          >
            Устгах
          </button>
        </div>
        <input
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
          }}
          ref={inputRef}
          type="file"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
        isDragging ? "border-orange-400 bg-orange-50" : "border-gray-300 bg-gray-50 hover:border-orange-300 hover:bg-orange-50/50"
      }`}
      onDragLeave={() => setIsDragging(false)}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDrop={handleDrop}
    >
      {uploading ? (
        <div className="space-y-3">
          <div className="text-sm font-medium text-gray-600">Илгээж байна... {progress}%</div>
          <div className="mx-auto h-2 max-w-xs overflow-hidden rounded-full bg-gray-200">
            <div className="h-full bg-orange-500 transition-all duration-200" style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <span className="text-4xl">🖼️</span>
          <p className="text-sm font-medium text-gray-700">Зураг чирж эсвэл дарж нэмнэ</p>
          <p className="text-xs text-gray-400">JPG, PNG, WEBP — Max 5MB</p>
          <button
            className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
            onClick={() => inputRef.current?.click()}
            type="button"
          >
            Файл сонгох
          </button>
        </div>
      )}
      <input
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
        }}
        ref={inputRef}
        type="file"
      />
    </div>
  );
}
