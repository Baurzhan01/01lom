"use client";

import { useState } from "react";

export default function ImageUploader() {
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [error, setError] = useState("");

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as { url?: string; error?: string };

      if (!res.ok || !data.url) {
        throw new Error(data.error || "Не удалось загрузить файл");
      }

      setImageUrl(data.url);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Ошибка загрузки";
      setError(message);
      console.error(message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} />
      {uploading && <p>Загрузка...</p>}
      {error && <p className="text-red-500">{error}</p>}
      {imageUrl && (
        <div className="flex flex-col gap-2">
          <p>Успешно! Ссылка: {imageUrl}</p>
          <img src={imageUrl} alt="Uploaded" className="max-w-xs rounded" />
        </div>
      )}
    </div>
  );
}
