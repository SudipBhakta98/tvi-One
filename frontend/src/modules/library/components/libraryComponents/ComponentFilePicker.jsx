import React, { useEffect, useMemo } from "react";
import { Paperclip, Upload, X } from "lucide-react";
import { MAX_FILES_PER_FIELD } from "../../constants/libraryFiles.js";
import { formatFileSize } from "../../utils/libraryFormat.js";
import ComponentImage from "../common/ComponentImage.jsx";

/** Saved and newly picked files of one field, with add and remove. */
export default function ComponentFilePicker({ label, accept, isImage, savedFiles, newFiles, onAdd, onRemoveSaved, onRemoveNew }) {
  const previewUrls = useMemo(() => (isImage ? newFiles.map((file) => URL.createObjectURL(file)) : []), [isImage, newFiles]);
  useEffect(() => () => previewUrls.forEach((url) => URL.revokeObjectURL(url)), [previewUrls]);

  const rows = [
    ...savedFiles.map((file) => ({
      key: file._id || file.url,
      name: file.file_name,
      size: file.file_size,
      previewUrl: file.url,
      remove: () => onRemoveSaved(file),
    })),
    ...newFiles.map((file, index) => ({
      key: `${file.name}-${index}`,
      name: file.name,
      size: file.size,
      previewUrl: previewUrls[index],
      remove: () => onRemoveNew(index),
    })),
  ];

  const handlePick = (event) => {
    onAdd([...event.target.files]);
    event.target.value = "";
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-black text-slate-800">{label}</span>
        <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-black text-slate-800 hover:bg-slate-100 cursor-pointer focus-within:ring-2 focus-within:ring-indigo-300">
          <Upload size={14} /> Add files
          <input type="file" multiple accept={accept} onChange={handlePick} className="sr-only" />
        </label>
      </div>
      {rows.length === 0 && <p className="text-xs text-slate-400">Up to {MAX_FILES_PER_FIELD} files.</p>}
      <ul className="space-y-1.5">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
            {isImage ? (
              <ComponentImage imageUrl={row.previewUrl} alt={row.name} className="w-10 h-10 rounded-md shrink-0" />
            ) : (
              <Paperclip size={16} className="text-slate-400 shrink-0" />
            )}
            <span className="flex-1 min-w-0 truncate text-xs font-semibold text-slate-700">{row.name}</span>
            {row.size > 0 && <span className="text-xs text-slate-400">{formatFileSize(row.size)}</span>}
            <button type="button" onClick={row.remove} aria-label={`Remove ${row.name}`} className="p-1 text-rose-600 hover:bg-rose-50 rounded">
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
