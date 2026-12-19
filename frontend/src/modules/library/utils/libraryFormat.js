// Pure helpers for the Component Library screens.

const PRICE_DECIMALS = 2;
const SINGLE_SOURCE_COUNT = 1;

export const SOURCING = { MULTI: "multi", SINGLE: "single", NONE: "none" };

export const SOURCING_OPTIONS = [
  { value: SOURCING.MULTI, label: "Multi Source" },
  { value: SOURCING.SINGLE, label: "Single Source" },
  { value: SOURCING.NONE, label: "No Supplier" },
];

// Stands in for "no supplier" inside the Supplier filter so unsourced components can be filtered too.
export const NO_SUPPLIER_VALUE = "__no_supplier__";
export const NO_SUPPLIER_OPTION = { value: NO_SUPPLIER_VALUE, label: "(No Supplier)" };

/** Unit prices keep their decimals (financeFormat's formatCurrency rounds to whole rupees). */
export const formatPrice = (amount) =>
  "₹" +
  (Number(amount) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: PRICE_DECIMALS,
    maximumFractionDigits: PRICE_DECIMALS,
  });

export const getSourcingStatus = (suppliers = []) => {
  if (suppliers.length === 0) return SOURCING.NONE;
  return suppliers.length === SINGLE_SOURCE_COUNT ? SOURCING.SINGLE : SOURCING.MULTI;
};

export const getLowestSupplier = (suppliers = []) =>
  suppliers.reduce((best, supplier) => (!best || supplier.price < best.price ? supplier : best), null);

export const getPriceStats = (suppliers = []) => {
  if (suppliers.length === 0) return { lowest: 0, highest: 0, average: 0 };
  const prices = suppliers.map((supplier) => Number(supplier.price) || 0);
  return {
    lowest: Math.min(...prices),
    highest: Math.max(...prices),
    average: prices.reduce((sum, price) => sum + price, 0) / prices.length,
  };
};

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = BYTES_PER_KB * 1024;

export const formatFileSize = (bytes = 0) =>
  bytes >= BYTES_PER_MB
    ? `${(bytes / BYTES_PER_MB).toFixed(1)} MB`
    : `${Math.ceil(bytes / BYTES_PER_KB)} KB`;

/** Name of the file on disk, taken from its URL. */
export const filenameOf = (fileUrl) => decodeURIComponent(fileUrl.split("?")[0].split("/").pop());
