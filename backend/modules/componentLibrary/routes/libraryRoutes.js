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
  deleteSupplier,
  uploadLibraryFiles,
  downloadLibraryFile
} from '../controllers/libraryController.js';
import multer from 'multer';

const MAX_FILE_SIZE_MB = 25;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const MAX_FILES_PER_FIELD = 10;
const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif)$/i;
const DOCUMENT_EXTENSIONS = /\.(png|jpe?g|webp|gif|pdf|dwg|dxf|step|stp)$/i;

// Memory storage: saveFiles writes each file.buffer to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    const allowed = file.fieldname === 'image' ? IMAGE_EXTENSIONS : DOCUMENT_EXTENSIONS;
    if (allowed.test(file.originalname)) return callback(null, true);
    callback(new Error(`Unsupported file type: ${file.originalname}`));
  }
});

const componentFileFields = upload.fields([
  { name: 'image', maxCount: MAX_FILES_PER_FIELD },
  { name: 'attachments', maxCount: MAX_FILES_PER_FIELD }
]);

const libraryRouter = express.Router();

// Static routes first so paths like "/search" or "/all" are never matched as ":id"
libraryRouter.get('/search', searchComponents);
libraryRouter.get('/all', getAllComponents);

// Component CRUD
libraryRouter.get('/', searchComponents); // Supports query params (?q=, ?componentNumber=, ?supplierName=, ?sapCode=, ?page=, ?limit=)
libraryRouter.post('/', componentFileFields, createComponent);
libraryRouter.get('/:id', getComponentById);
libraryRouter.put('/:id', componentFileFields, updateComponent);
libraryRouter.patch('/:id', componentFileFields, updateComponent);
libraryRouter.delete('/:id', deleteComponent);

// Nested supplier operations on a component
libraryRouter.post('/:id/suppliers', addSupplier);
libraryRouter.put('/:id/suppliers/:supplierId', editSupplier);
libraryRouter.patch('/:id/suppliers/:supplierId', editSupplier);
libraryRouter.delete('/:id/suppliers/:supplierId', deleteSupplier);

libraryRouter.post("/files", upload.array("files", MAX_FILES_PER_FIELD), uploadLibraryFiles);
libraryRouter.get("/files/:filename", downloadLibraryFile);

// Upload errors (file type, size, count) are returned as JSON
libraryRouter.use((error, _req, res, _next) => {
  res.status(error.status || 400).json({ success: false, message: error.message });
});

export default libraryRouter;