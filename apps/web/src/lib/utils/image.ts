import imageCompression from "browser-image-compression";

import { createClient } from "@/lib/supabase/client";

export async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1200,
    useWebWorker: true,
    fileType: "image/webp" as const,
  };
  return await imageCompression(file, options);
}

export function generateFileName(recipeId: string | undefined, originalName: string): string {
  const ext = originalName.split(".").pop() ?? "webp";
  const id = recipeId ?? crypto.randomUUID();
  return `${id}-${Date.now()}.${ext}`;
}

export async function deleteImageByUrl(url: string): Promise<void> {
  if (!url) return;
  const fileName = url.split("/").pop();
  if (!fileName) return;
  const supabase = createClient();
  await supabase.storage.from("recipe-images").remove([fileName]);
}
