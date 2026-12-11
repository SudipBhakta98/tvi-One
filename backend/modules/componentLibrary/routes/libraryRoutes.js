import express from 'express';
import {
  getAllComponents,
  searchComponents,
  createComponent,
  getComponentById,
  updateComponent,
  deleteComponent,
  addSupplier,
  editSupplier,
  deleteSupplier
} from '../controllers/libraryController.js';
import { libraryUpload } from "../services/storage/libraryStorage.js";
import {
  uploadLibraryFiles,
  downloadLibraryFile,
} from "../controllers/libraryController.js";

const libraryRouter = express.Router();

// Static routes first so paths like "/search" or "/all" are never matched as ":id"
libraryRouter.get('/search', searchComponents);
libraryRouter.get('/all', getAllComponents);

// Component CRUD
libraryRouter.get('/', searchComponents); // Supports query params (?q=, ?componentNumber=, ?supplierName=, ?sapCode=, ?page=, ?limit=)
libraryRouter.post('/', createComponent);
libraryRouter.get('/:id', getComponentById);
libraryRouter.put('/:id', updateComponent);
libraryRouter.patch('/:id', updateComponent);
libraryRouter.delete('/:id', deleteComponent);

// Nested supplier operations on a component
libraryRouter.post('/:id/suppliers', addSupplier);
libraryRouter.put('/:id/suppliers/:supplierId', editSupplier);
libraryRouter.patch('/:id/suppliers/:supplierId', editSupplier);
libraryRouter.delete('/:id/suppliers/:supplierId', deleteSupplier);

libraryRouter.post("/files", libraryUpload.array("files", 10), uploadLibraryFiles);
libraryRouter.get("/files/:filename", downloadLibraryFile);

export default libraryRouter;