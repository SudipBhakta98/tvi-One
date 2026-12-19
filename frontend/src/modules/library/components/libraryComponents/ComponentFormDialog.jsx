import React, { useState } from "react";
import { X, AlertCircle } from "lucide-react";
import { libraryApi } from "../../api.js";
import { useToast } from "../../../../core/notifications/ToastContext";
import FormField, { INPUT_CLASS } from "../common/FormField.jsx";
import ComponentFilePicker from "./ComponentFilePicker.jsx";
import {
  ATTACHMENT_ACCEPT,
  DIMENSION_KEYS,
  DIMENSION_UNIT,
  IMAGE_ACCEPT,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  MAX_FILES_PER_FIELD,
  WEIGHT_UNIT,
} from "../../constants/libraryFiles.js";

// Create (no `component` prop) or edit (with `component`) a library component. Mounted only while open.

const TEXT_FIELDS = [
  ["componentNumber", "Component Number *", "CMP-0001"],
  ["componentName", "Component Name *", "Mounting Bracket"],
];

const SPEC_FIELDS = [
  ["material_type", "Material", "CRCA steel"],
  ["finish", "Finish", "Powder coated"],
];

const FILE_FIELDS = [
  { name: "image", label: "Images", accept: IMAGE_ACCEPT, isImage: true },
  { name: "attachments", label: "Attachments", accept: ATTACHMENT_ACCEPT, isImage: false },
];

const toFormState = (component) => ({
  componentNumber: component?.componentNumber ?? "",
  componentName: component?.componentName ?? "",
  description: component?.description ?? "",
  material_type: component?.material_type ?? "",
  finish: component?.finish ?? "",
  specifications: component?.specifications ?? "",
  weight: component?.weight || "",
  dimensions: Object.fromEntries(DIMENSION_KEYS.map((key) => [key, component?.dimensions?.[key] || ""])),
});

// Components saved before multiple images only have imageUrl
const toSavedFiles = (component) => {
  const images = component?.image ?? [];
  const legacyCover = !images.length && component?.imageUrl;
  return {
    image: legacyCover ? [{ url: component.imageUrl, file_name: "Current image" }] : images,
    attachments: component?.attachments ?? [],
  };
};

export default function ComponentFormDialog({ component, onClose, onSuccess }) {
  const toast = useToast();
  const isEdit = Boolean(component);

  const [formData, setFormData] = useState(() => toFormState(component));
  const [savedFiles, setSavedFiles] = useState(() => toSavedFiles(component));
  const [newFiles, setNewFiles] = useState({ image: [], attachments: [] });
  const [removedFileIds, setRemovedFileIds] = useState([]);
  const [isLegacyCoverRemoved, setIsLegacyCoverRemoved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDimensionChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, dimensions: { ...prev.dimensions, [name]: value } }));
  };

  const addFiles = (field, picked) => {
    const totalCount = savedFiles[field].length + newFiles[field].length + picked.length;
    if (totalCount > MAX_FILES_PER_FIELD) return setErrorMessage(`Up to ${MAX_FILES_PER_FIELD} files are allowed.`);
    if (picked.some((file) => file.size > MAX_FILE_SIZE_BYTES)) {
      return setErrorMessage(`Each file must be ${MAX_FILE_SIZE_MB} MB or smaller.`);
    }
    setErrorMessage(null);
    setNewFiles((prev) => ({ ...prev, [field]: [...prev[field], ...picked] }));
  };

  const removeSavedFile = (field, removed) => {
    if (removed._id) setRemovedFileIds((prev) => [...prev, removed._id]);
    else setIsLegacyCoverRemoved(true);
    setSavedFiles((prev) => ({ ...prev, [field]: prev[field].filter((file) => file !== removed) }));
  };

  const removeNewFile = (field, removedIndex) =>
    setNewFiles((prev) => ({ ...prev, [field]: prev[field].filter((_, index) => index !== removedIndex) }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!formData.componentNumber.trim()) return setErrorMessage("Component Number is required.");
    if (!formData.componentName.trim()) return setErrorMessage("Component Name is required.");

    try {
      setLoading(true);
      const fields = { ...formData };
      if (isEdit) fields.removeFileIds = removedFileIds;
      if (isLegacyCoverRemoved) fields.imageUrl = "";

      const response = isEdit
        ? await libraryApi.update(component._id, fields, newFiles)
        : await libraryApi.create(fields, newFiles);

      toast.success(response.data?.message || "Component saved successfully.");
      onSuccess?.(response.data.data);
      onClose();
    } catch (err) {
      const message = err.response?.data?.message || "Failed to save component.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">{isEdit ? "Edit Component" : "Add Component"}</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {isEdit ? "Update the component details." : "Create the component first, then add its suppliers."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {errorMessage && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
              <AlertCircle className="text-rose-600 mt-0.5 shrink-0" size={20} />
              <h3 className="text-sm font-black text-rose-900">{errorMessage}</h3>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {TEXT_FIELDS.map(([name, label, placeholder]) => (
                  <FormField key={name} label={label}>
                    <input
                      name={name}
                      value={formData[name]}
                      onChange={handleChange}
                      placeholder={placeholder}
                      className={`${INPUT_CLASS} bg-white ${name === "componentNumber" ? "font-mono" : ""}`}
                      required
                    />
                  </FormField>
                ))}
                <FormField label="Description" className="md:col-span-2">
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Usage notes..."
                    className={`${INPUT_CLASS} bg-white resize-none`}
                  />
                </FormField>
                {SPEC_FIELDS.map(([name, label, placeholder]) => (
                  <FormField key={name} label={label}>
                    <input name={name} value={formData[name]} onChange={handleChange} placeholder={placeholder} className={`${INPUT_CLASS} bg-white`} />
                  </FormField>
                ))}
                <FormField label="Specifications" className="md:col-span-2">
                  <textarea
                    name="specifications"
                    value={formData.specifications}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Grade, thickness, tolerances..."
                    className={`${INPUT_CLASS} bg-white resize-none`}
                  />
                </FormField>
                <div className="md:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-3">
                  {DIMENSION_KEYS.map((key) => (
                    <FormField key={key} label={`${key[0].toUpperCase()}${key.slice(1)} (${DIMENSION_UNIT})`}>
                      <input type="number" min="0" step="any" name={key} value={formData.dimensions[key]} onChange={handleDimensionChange} className={`${INPUT_CLASS} bg-white`} />
                    </FormField>
                  ))}
                  <FormField label={`Weight (${WEIGHT_UNIT})`}>
                    <input type="number" min="0" step="any" name="weight" value={formData.weight} onChange={handleChange} className={`${INPUT_CLASS} bg-white`} />
                  </FormField>
                </div>
            </div>

            {FILE_FIELDS.map(({ name, ...fieldProps }) => (
              <ComponentFilePicker
                key={name}
                {...fieldProps}
                savedFiles={savedFiles[name]}
                newFiles={newFiles[name]}
                onAdd={(picked) => addFiles(name, picked)}
                onRemoveSaved={(file) => removeSavedFile(name, file)}
                onRemoveNew={(index) => removeNewFile(name, index)}
              />
            ))}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-black text-slate-800 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-emerald-600 px-7 py-3 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {loading ? "Saving..." : isEdit ? "Save Changes" : "Create Component"}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
