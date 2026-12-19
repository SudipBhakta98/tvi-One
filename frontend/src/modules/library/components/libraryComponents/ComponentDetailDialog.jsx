import React, { useMemo, useState } from "react";
import { libraryApi, supplierApi } from "../../api.js";
import { useLibrary } from "../../contexts/LibraryContext.jsx";
import { useToast } from "../../../../core/notifications/ToastContext";
import { formatDisplayDate } from "../../../finance/utils/financeFormat.js";
import { formatPrice, getPriceStats, getSourcingStatus, SOURCING } from "../../utils/libraryFormat.js";
import ComponentImage from "../common/ComponentImage.jsx";
import ComponentFilesPanel from "./ComponentFilesPanel.jsx";
import { DIMENSION_KEYS, DIMENSION_UNIT, WEIGHT_UNIT } from "../../constants/libraryFiles.js";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import { SourcingBadge } from "./LibraryBadges.jsx";
import ComponentFormDialog from "./ComponentFormDialog.jsx";
import SupplierFormDialog from "../supplierComponents/SupplierFormDialog.jsx";

const SummaryTile = ({ label, value, valueClass = "text-slate-900" }) => (
  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
    <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-0.5">{label}</div>
    <div className={`text-lg font-black ${valueClass}`}>{value}</div>
  </div>
);

const SUPPLIER_COLUMNS = ["Supplier", "SAP Code", "Unit Price", "Contact Person", "Phone", "Email", "Added On", ""];

// Component details: image, summary tiles and the supplier register (add / edit / delete suppliers).
export default function ComponentDetailDialog({ componentId, onClose }) {
  const toast = useToast();
  const { components, upsertComponent, removeComponent } = useLibrary();

  const [showEdit, setShowEdit] = useState(false);
  const [supplierDialog, setSupplierDialog] = useState(null); // null = closed, { supplier? } = add / edit
  const [pendingDelete, setPendingDelete] = useState(null); // null = closed, { supplier? } = supplier or whole component
  const [loading, setLoading] = useState(false);

  const component = components.find((item) => item._id === componentId);
  const suppliers = useMemo(
    () => [...(component?.suppliers || [])].sort((a, b) => a.price - b.price),
    [component?.suppliers],
  );

  if (!component) return null;

  const priceStats = getPriceStats(suppliers);
  const sourcing = getSourcingStatus(suppliers);
  const deletingSupplier = pendingDelete?.supplier;

  const dimensions = DIMENSION_KEYS.map((key) => component.dimensions?.[key] || 0);
  const specRows = [
    ["Material", component.material_type],
    ["Finish", component.finish],
    ["Dimensions (L × W × H)", dimensions.some(Boolean) && `${dimensions.join(" × ")} ${DIMENSION_UNIT}`],
    ["Weight", component.weight > 0 && `${component.weight} ${WEIGHT_UNIT}`],
    ["Specifications", component.specifications],
  ].filter(([, value]) => value);

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);
      if (deletingSupplier) {
        const response = await supplierApi.delete(component._id, deletingSupplier._id);
        upsertComponent(response.data.data);
        toast.success(response.data?.message || "Supplier removed.");
        setPendingDelete(null);
      } else {
        const response = await libraryApi.delete(component._id);
        toast.success(response.data?.message || "Component deleted.");
        setPendingDelete(null);
        removeComponent(component._id);
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5 bg-slate-900/80 font-sans" onClick={onClose}>
      <div
        className="w-[96vw] max-w-6xl max-h-[92vh] bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col text-xs relative"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Component: <span className="font-mono">{component.componentNumber}</span>
            </h2>
            <SourcingBadge status={sourcing} />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEdit(true)}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md text-xs font-semibold transition-colors"
            >
              Edit
            </button>
            <button
              onClick={() => setPendingDelete({})}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md text-xs font-semibold transition-colors"
            >
              Delete
            </button>
            <button
              className="w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors flex items-center justify-center text-xs shrink-0 font-bold"
              onClick={onClose}
              title="Close"
            >
              ✕
            </button>
          </div>
        </div>

        {/* METADATA BAR */}
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2 shrink-0">
          <div>Name: <span className="text-slate-800 font-bold">{component.componentName}</span></div>
          <div>Added: <span className="text-slate-800 font-bold font-mono">{formatDisplayDate(component.createdAt)}</span></div>
          <div>Last Updated: <span className="text-slate-800 font-bold font-mono">{formatDisplayDate(component.updatedAt)}</span></div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* OVERVIEW */}
          <div className="grid grid-cols-1 md:grid-cols-[10rem_1fr] gap-4">
            <ComponentImage
              imageUrl={component.imageUrl}
              alt={component.componentName}
              className="w-40 h-40 rounded-lg border border-slate-200"
            />
            <div className="space-y-3 min-w-0">
              <p className="text-sm text-slate-600 whitespace-pre-line">
                {component.description || <span className="text-slate-400">No description added.</span>}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <SummaryTile label="Suppliers" value={suppliers.length} />
                <SummaryTile label="Lowest Price" value={suppliers.length ? formatPrice(priceStats.lowest) : "—"} valueClass="text-emerald-600" />
                <SummaryTile label="Average Price" value={suppliers.length ? formatPrice(priceStats.average) : "—"} valueClass="text-indigo-700" />
                <SummaryTile label="Highest Price" value={suppliers.length ? formatPrice(priceStats.highest) : "—"} valueClass="text-rose-600" />
              </div>
            </div>
          </div>

          {specRows.length > 0 && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 border border-slate-200 rounded-xl p-4">
              {specRows.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-slate-800 font-bold whitespace-pre-line">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <ComponentFilesPanel images={component.image} attachments={component.attachments} />

          {/* SUPPLIER REGISTER */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-200 bg-white flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Supplier Register</span>
              <button
                onClick={() => setSupplierDialog({})}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-semibold transition-colors"
              >
                + Add Supplier
              </button>
            </div>
            <div className="overflow-x-auto">
              {suppliers.length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-medium text-sm">
                  No suppliers added for this component yet.
                </div>
              ) : (
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                      {SUPPLIER_COLUMNS.map((column, index) => (
                        <th key={index} className={`px-4 py-3 ${column === "Unit Price" ? "text-right" : ""}`}>{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {suppliers.map((supplier) => {
                      const isBestPrice = sourcing === SOURCING.MULTI && supplier.price === priceStats.lowest;
                      return (
                        <tr key={supplier._id} className="hover:bg-indigo-50/30 transition-colors">
                          <td className="px-4 py-2.5 font-semibold text-slate-800">{supplier.supplierName}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{supplier.sapCode}</td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                            {formatPrice(supplier.price)}
                            {isBestPrice && (
                              <span className="ml-2 px-1.5 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                Lowest
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">{supplier.contactDetails?.contactPerson || "—"}</td>
                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{supplier.contactDetails?.phone || "—"}</td>
                          <td className="px-4 py-2.5 text-slate-600">{supplier.contactDetails?.email || "—"}</td>
                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{formatDisplayDate(supplier.addedAt)}</td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-right">
                            <button
                              onClick={() => setSupplierDialog({ supplier })}
                              className="px-2.5 py-1 mr-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md text-[11px] font-semibold transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setPendingDelete({ supplier })}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md text-[11px] font-semibold transition-colors"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {showEdit && (
          <ComponentFormDialog component={component} onClose={() => setShowEdit(false)} onSuccess={upsertComponent} />
        )}

        {supplierDialog && (
          <SupplierFormDialog
            component={component}
            supplier={supplierDialog.supplier}
            onClose={() => setSupplierDialog(null)}
            onSuccess={upsertComponent}
          />
        )}

        {pendingDelete && (
          <ConfirmDialog
            title={deletingSupplier ? `Remove ${deletingSupplier.supplierName}?` : `Delete Component ${component.componentNumber}?`}
            message={
              deletingSupplier
                ? "This supplier entry will be removed from the component."
                : "This will permanently delete this component along with its supplier entries and files."
            }
            confirmLabel={deletingSupplier ? "Yes, Remove" : "Yes, Delete"}
            loading={loading}
            onConfirm={handleConfirmDelete}
            onCancel={() => setPendingDelete(null)}
          />
        )}
      </div>
    </div>
  );
}
