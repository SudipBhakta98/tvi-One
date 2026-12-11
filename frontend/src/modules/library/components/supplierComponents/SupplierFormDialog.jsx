import React, { useState } from "react";
import { X, AlertCircle } from "lucide-react";
import { supplierApi } from "../../api.js";
import { useToast } from "../../../../core/notifications/ToastContext";
import { decimalOnly } from "../../../finance/utils/financeFormat.js";
import FormField, { INPUT_CLASS } from "../common/FormField.jsx";

// Add (no `supplier` prop) or edit (with `supplier`) one supplier entry of a component. Mounted only while open.

const TEXT_FIELDS = [
  ["supplierName", "Supplier Name *", "ABC Industries", "text"],
  ["sapCode", "SAP Code *", "SUP-10045", "text"],
  ["contactPerson", "Contact Person", "Ravi Kumar", "text"],
  ["phone", "Phone", "+91 98450 00000", "tel"],
  ["email", "Email", "sales@abc.com", "email"],
];

const toFormState = (supplier) => ({
  supplierName: supplier?.supplierName ?? "",
  sapCode: supplier?.sapCode ?? "",
  price: supplier ? String(supplier.price) : "",
  contactPerson: supplier?.contactDetails?.contactPerson ?? "",
  phone: supplier?.contactDetails?.phone ?? "",
  email: supplier?.contactDetails?.email ?? "",
});

export default function SupplierFormDialog({ component, supplier, onClose, onSuccess }) {
  const toast = useToast();
  const isEdit = Boolean(supplier);

  const [formData, setFormData] = useState(() => toFormState(supplier));
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: name === "price" ? decimalOnly(value) : value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!formData.supplierName.trim()) return setErrorMessage("Supplier Name is required.");
    if (!formData.sapCode.trim()) return setErrorMessage("SAP Code is required.");
    if (formData.price === "" || Number(formData.price) < 0) {
      return setErrorMessage("Price must be a valid non-negative number.");
    }

    const payload = {
      supplierName: formData.supplierName.trim(),
      sapCode: formData.sapCode.trim(),
      price: Number(formData.price),
      contactDetails: {
        contactPerson: formData.contactPerson.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
      },
    };

    try {
      setLoading(true);
      const response = isEdit
        ? await supplierApi.update(component._id, supplier._id, payload)
        : await supplierApi.add(component._id, payload);

      toast.success(response.data?.message || "Supplier saved successfully.");
      onSuccess?.(response.data.data);
      onClose();
    } catch (err) {
      const message = err.response?.data?.message || "Failed to save supplier.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">{isEdit ? "Edit Supplier" : "Add Supplier"}</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Component <span className="font-mono font-bold">{component.componentNumber}</span> · {component.componentName}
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
              {TEXT_FIELDS.slice(0, 2).map(([name, label, placeholder, type]) => (
                <FormField key={name} label={label}>
                  <input name={name} type={type} value={formData[name]} onChange={handleChange} placeholder={placeholder} className={`${INPUT_CLASS} bg-white`} required />
                </FormField>
              ))}
              <FormField label="Unit Price (₹) *">
                <input name="price" value={formData.price} onChange={handleChange} inputMode="decimal" placeholder="0.00" className={`${INPUT_CLASS} font-mono`} required />
              </FormField>
              {TEXT_FIELDS.slice(2).map(([name, label, placeholder, type]) => (
                <FormField key={name} label={label}>
                  <input name={name} type={type} value={formData[name]} onChange={handleChange} placeholder={placeholder} className={`${INPUT_CLASS} bg-white`} />
                </FormField>
              ))}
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
                {loading ? "Saving..." : isEdit ? "Save Changes" : "Add Supplier"}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
