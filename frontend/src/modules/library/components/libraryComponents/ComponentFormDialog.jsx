import React, { useEffect, useMemo, useState } from "react";
import { X, AlertCircle, ImagePlus } from "lucide-react";
import { libraryApi } from "../../api.js";
import { useToast } from "../../../../core/notifications/ToastContext";
import FormField, { INPUT_CLASS } from "../common/FormField.jsx";
import ComponentImage from "../common/ComponentImage.jsx";

// Create (no `component` prop) or edit (with `component`) a library component. Mounted only while open.

const TEXT_FIELDS = [
  ["componentNumber", "Component Number *", "CMP-0001"],
  ["componentName", "Component Name *", "Mounting Bracket"],
];

const toFormState = (component) => ({
  componentNumber: component?.componentNumber ?? "",
  componentName: component?.componentName ?? "",
  description: component?.description ?? "",
  imageUrl: component?.imageUrl ?? "",
});

export default function ComponentFormDialog({ component, onClose, onSuccess }) {
  const toast = useToast();
  const isEdit = Boolean(component);

  const [formData, setFormData] = useState(() => toFormState(component));
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const pickedImageUrl = useMemo(() => (imageFile ? URL.createObjectURL(imageFile) : null), [imageFile]);
  useEffect(() => () => pickedImageUrl && URL.revokeObjectURL(pickedImageUrl), [pickedImageUrl]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const clearImage = () => {
    setImageFile(null);
    setFormData((prev) => ({ ...prev, imageUrl: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!formData.componentNumber.trim()) return setErrorMessage("Component Number is required.");
    if (!formData.componentName.trim()) return setErrorMessage("Component Name is required.");

    try {
      setLoading(true);
      const imageUrl = imageFile ? (await libraryApi.uploadFiles([imageFile])).data.imageUrl : formData.imageUrl;
      const payload = { ...formData, imageUrl };

      const response = isEdit
        ? await libraryApi.update(component._id, payload)
        : await libraryApi.create(payload);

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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5 content-start">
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
                    rows={4}
                    placeholder="Material, dimensions, usage notes..."
                    className={`${INPUT_CLASS} bg-white resize-none`}
                  />
                </FormField>
              </div>

              <FormField label="Component Image">
                <div className="space-y-3">
                  <div className="aspect-square w-full rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                    {pickedImageUrl ? (
                      <img src={pickedImageUrl} alt="Selected component" className="w-full h-full object-cover" />
                    ) : (
                      <ComponentImage imageUrl={formData.imageUrl} alt="Component" className="w-full h-full" />
                    )}
                  </div>
                  <div className="flex gap-2">
                    <span className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-black text-slate-800 hover:bg-slate-100 cursor-pointer">
                      <ImagePlus size={14} /> {pickedImageUrl || formData.imageUrl ? "Change" : "Upload"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => setImageFile(event.target.files?.[0] || null)}
                      />
                    </span>
                    {(pickedImageUrl || formData.imageUrl) && (
                      <button
                        type="button"
                        onClick={clearImage}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700 hover:bg-rose-100"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </FormField>
            </div>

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
