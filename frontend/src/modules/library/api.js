import api from "../../services/api";
import { ENDPOINTS } from "../../services/endpoints";

// Component Library API client. One object per backend area; screens never write URLs.

const LIBRARY = ENDPOINTS.LIBRARY;
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

// fields: text values and objects. files: { image: File[], attachments: File[] }
const toFormData = (fields, files = {}) => {
  const formData = new FormData();
  Object.entries(fields).forEach(([name, value]) =>
    formData.append(name, typeof value === "object" ? JSON.stringify(value) : value),
  );
  Object.entries(files).forEach(([name, list]) => list.forEach((file) => formData.append(name, file)));
  return formData;
};

export const libraryApi = {
  getAll: () => api.get(LIBRARY.ALL),

  search: (params) => api.get(LIBRARY.SEARCH, { params }),

  getById: (componentId) => api.get(LIBRARY.BY_ID(componentId)),

  create: (fields, files) => api.post(LIBRARY.BASE, toFormData(fields, files), MULTIPART),

  update: (componentId, fields, files) => api.put(LIBRARY.BY_ID(componentId), toFormData(fields, files), MULTIPART),

  delete: (componentId) => api.delete(LIBRARY.BY_ID(componentId)),

  // Fetched as a blob so the bearer token is sent (a plain <img src> cannot attach it).
  getFileBlob: (filename) => api.get(LIBRARY.FILE_BY_NAME(filename), { responseType: "blob" }),
};

export const supplierApi = {
  add: (componentId, payload) => api.post(LIBRARY.SUPPLIERS(componentId), payload),

  update: (componentId, supplierId, updateData) =>
    api.put(LIBRARY.SUPPLIER_BY_ID(componentId, supplierId), updateData),

  delete: (componentId, supplierId) => api.delete(LIBRARY.SUPPLIER_BY_ID(componentId, supplierId)),
};
