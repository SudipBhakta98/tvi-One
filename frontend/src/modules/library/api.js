import api from "../../services/api";
import { ENDPOINTS } from "../../services/endpoints";

// Component Library API client. One object per backend area; screens never write URLs.

const LIBRARY = ENDPOINTS.LIBRARY;
const UPLOAD_FIELD_NAME = "files"; // must match the multer field name in the library route

export const libraryApi = {
  getAll: () => api.get(LIBRARY.ALL),

  search: (params) => api.get(LIBRARY.SEARCH, { params }),

  getById: (componentId) => api.get(LIBRARY.BY_ID(componentId)),

  create: (payload) => api.post(LIBRARY.BASE, payload),

  update: (componentId, updateData) => api.put(LIBRARY.BY_ID(componentId), updateData),

  delete: (componentId) => api.delete(LIBRARY.BY_ID(componentId)),

  uploadFiles: (files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append(UPLOAD_FIELD_NAME, file));
    return api.post(LIBRARY.FILES, formData, { headers: { "Content-Type": "multipart/form-data" } });
  },

  // Fetched as a blob so the bearer token is sent (a plain <img src> cannot attach it).
  getFileBlob: (filename) => api.get(LIBRARY.FILE_BY_NAME(filename), { responseType: "blob" }),
};

export const supplierApi = {
  add: (componentId, payload) => api.post(LIBRARY.SUPPLIERS(componentId), payload),

  update: (componentId, supplierId, updateData) =>
    api.put(LIBRARY.SUPPLIER_BY_ID(componentId, supplierId), updateData),

  delete: (componentId, supplierId) => api.delete(LIBRARY.SUPPLIER_BY_ID(componentId, supplierId)),
};
