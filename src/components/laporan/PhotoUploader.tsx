"use client";

import { useState, type ChangeEvent } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { storePhoto } from "@/lib/actions";
import { compressPhoto } from "@/lib/utils/imageCompression";
import { MAX_PHOTOS } from "@/lib/workflow";

interface PhotoUploaderProps {
  photos: string[];
  onChange: (photos: string[]) => void;
  error?: string;
}

/**
 * Pick several photos from the gallery or camera. Each is compressed to ≤ 400 KB in the
 * browser and shown as a thumbnail. Mock mode keeps data URLs; Sheets mode uploads each to
 * the private Drive images folder (max 4 per report).
 */
export function PhotoUploader({ photos, onChange, error }: PhotoUploaderProps) {
  const [busy, setBusy] = useState(0);
  const [problem, setProblem] = useState<string>();
  const left = MAX_PHOTOS - photos.length;

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length === 0) return;
    setProblem(files.length > left ? `Hanya ${left} gambar lagi boleh ditambah; selebihnya diabaikan.` : undefined);
    const take = files.slice(0, left);
    setBusy(take.length);
    const added: string[] = [];
    for (const file of take) {
      try {
        added.push(await storePhoto(await compressPhoto(file)));
      } catch (e) {
        setProblem((e as Error).message);
      }
      setBusy((n) => n - 1);
    }
    onChange([...photos, ...added]);
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-semibold">
        Gambar aktiviti <span className="font-normal text-muted">({photos.length}/{MAX_PHOTOS}, dimampatkan ≤ 400 KB)</span>
      </legend>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((src, i) => (
          <li key={i} className="relative aspect-square overflow-hidden rounded-2xl bg-input">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL thumbnails, not optimisable */}
            <img src={src} alt={`Gambar aktiviti ${i + 1}`} className="size-full object-cover" />
            <button
              type="button"
              aria-label={`Buang gambar ${i + 1}`}
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full bg-slate-900/70 text-white focus-visible:outline-3 focus-visible:outline-white"
            >
              <X aria-hidden className="size-5" />
            </button>
          </li>
        ))}
        {Array.from({ length: busy }, (_, i) => (
          <li key={`busy-${i}`} className="flex aspect-square items-center justify-center rounded-2xl bg-input" aria-label="Memampatkan gambar">
            <Loader2 aria-hidden className="size-6 animate-spin text-muted" />
          </li>
        ))}
      </ul>
      {left > 0 && (
        <label className="clay-btn clay-btn-secondary cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary">
          <ImagePlus aria-hidden className="size-5" />
          Tambah gambar (galeri / kamera)
          <input type="file" accept="image/*" multiple onChange={onFiles} className="sr-only" disabled={busy > 0} />
        </label>
      )}
      {(problem || error) && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error ?? problem}
        </p>
      )}
    </fieldset>
  );
}
