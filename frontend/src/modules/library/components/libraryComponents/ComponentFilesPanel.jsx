import React from "react";
import { libraryApi } from "../../api.js";
import { useToast } from "../../../../core/notifications/ToastContext";
import { filenameOf, formatFileSize } from "../../utils/libraryFormat.js";
import ComponentImage from "../common/ComponentImage.jsx";

/** Images and attachments of a component. Clicking one downloads it through the authenticated route. */
export default function ComponentFilesPanel({ images = [], attachments = [] }) {
  const toast = useToast();

  const downloadFile = async (file) => {
    try {
      const response = await libraryApi.getFileBlob(filenameOf(file.url));
      const link = document.createElement("a");
      link.href = URL.createObjectURL(response.data);
      link.download = file.file_name;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      toast.error(`Could not download ${file.file_name}.`);
    }
  };

  if (images.length === 0 && attachments.length === 0) return null;

  return (
    <div className="border border-slate-200 rounded-xl p-4 space-y-3">
      <h3 className="text-xs font-bold text-slate-700">Images and attachments</h3>
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((image) => (
            <button key={image._id} onClick={() => downloadFile(image)} title={`Download ${image.file_name}`}>
              <ComponentImage imageUrl={image.url} alt={image.file_name} className="w-20 h-20 rounded-lg border border-slate-200" />
            </button>
          ))}
        </div>
      )}
      <ul className="divide-y divide-slate-100">
        {attachments.map((file) => (
          <li key={file._id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 truncate font-semibold text-slate-700">{file.file_name}</span>
            <button onClick={() => downloadFile(file)} className="shrink-0 font-semibold text-indigo-700 hover:underline">
              Download ({formatFileSize(file.file_size)})
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
