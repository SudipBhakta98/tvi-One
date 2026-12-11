import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

const PROJECT_ROOT = path.resolve(process.cwd(), "..");

const libraryUploadRoot = path.resolve(
  process.env.LIBRARY_UPLOADS_DIR ||
    path.join(PROJECT_ROOT, "storage", "uploads", "library")
);

fs.mkdirSync(libraryUploadRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, libraryUploadRoot);
  },
  filename: (_req, file, cb) => {
    const safe = path
      .basename(file.originalname)
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${randomUUID()}-${safe}`);
  },
});

const ALLOWED_LIBRARY_EXTENSIONS =
  /\.(png|jpe?g|webp|gif|pdf|dwg|dxf|step|stp)$/i;

export const libraryUploadRootDirectory = libraryUploadRoot;

export const libraryUpload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ALLOWED_LIBRARY_EXTENSIONS.test(file.originalname);
    if (!allowed) {
      return cb(new Error("Unsupported component file type"));
    }
    cb(null, true);
  },
});

export const serializeLibraryFile = (file) => {
  const diskFilename = path.basename(file.path);
  return {
    file_name: file.originalname,
    file_type: file.mimetype,
    file_size: file.size,
    file_path: path.relative(libraryUploadRoot, file.path),
    url: `/api/library/files/${encodeURIComponent(diskFilename)}`,
    storage_provider: "LOCAL",
    uploaded_at: new Date(),
  };
};