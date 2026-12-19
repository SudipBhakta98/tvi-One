import path from "node:path";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Adjust upward segments if your project root sits deeper or shallower than backend/services
const PROJECT_ROOT = path.resolve(process.cwd(), "..");

// Shared base for all modules: <root>/storage/uploads
const UPLOADS_BASE_DIR = path.resolve(
  process.env.UPLOADS_BASE_DIR || path.join(PROJECT_ROOT, "storage", "uploads")
);

function normalizeModelName(modelName) {
  if (!modelName || typeof modelName !== "string") {
    const err = new Error("modelName is required");
    err.status = 400;
    throw err;
  }
  const normalized = modelName.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (!normalized) {
    const err = new Error(`Invalid modelName: "${modelName}"`);
    err.status = 400;
    throw err;
  }
  return normalized;
}

export function resolveModelStorage(modelName) {
  const key = normalizeModelName(modelName);
  const dir = path.join(UPLOADS_BASE_DIR, key);

  return {
    key,
    dir,
    urlPrefix: `/api/files/${encodeURIComponent(key)}`,
    storageProvider: "LOCAL",
  };
}

function buildDiskFilename(originalname) {
  const safe = path
    .basename(originalname || "file")
    .replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${Date.now()}-${randomUUID()}-${safe}`;
}

function toFileArray(files) {
  if (!files) return [];
  if (Array.isArray(files)) return files.filter(Boolean);
  if (typeof files === "object" && !files.buffer && !files.path) {
    return Object.values(files).flat().filter(Boolean);
  }
  return [files];
}

export async function saveFiles({ files, modelName }) {
  const target = resolveModelStorage(modelName);
  const fileList = toFileArray(files);

  if (fileList.length === 0) {
    return [];
  }

  await fs.mkdir(target.dir, { recursive: true });

  const results = [];

  for (const file of fileList) {
    const diskFilename = buildDiskFilename(file.originalname);
    const fullPath = path.join(target.dir, diskFilename);

    if (file.buffer) {
      await fs.writeFile(fullPath, file.buffer);
    } else if (file.path) {
      await fs.rename(file.path, fullPath);
    } else {
      throw new Error(`File "${file.originalname}" has neither buffer nor path`);
    }

    const fileSize =
      typeof file.size === "number"
        ? file.size
        : (await fs.stat(fullPath)).size;

    const url = `${target.urlPrefix}/${encodeURIComponent(diskFilename)}`;

    results.push({
      model_name: target.key,
      file_name: file.originalname,
      disk_name: diskFilename,
      file_type: file.mimetype,
      file_size: fileSize,
      file_path: path.relative(UPLOADS_BASE_DIR, fullPath),
      full_path: fullPath,
      url,
      storage_provider: target.storageProvider,
      uploaded_at: new Date(),
    });
  }

  return results;
}

export async function downloadFile({ modelName, filename }) {
  const target = resolveModelStorage(modelName);
  const rawName = String(filename || "");
  const safeFilename = path.basename(rawName);

  if (
    !safeFilename ||
    safeFilename !== rawName ||
    safeFilename === "." ||
    safeFilename === ".."
  ) {
    const err = new Error("Invalid file name");
    err.status = 400;
    throw err;
  }

  const resolvedBaseDir = path.resolve(target.dir);
  const fullPath = path.resolve(resolvedBaseDir, safeFilename);

  if (!fullPath.startsWith(resolvedBaseDir + path.sep)) {
    const err = new Error("Invalid file path");
    err.status = 400;
    throw err;
  }

  let stat;
  try {
    stat = await fs.stat(fullPath);
  } catch (error) {
    if (error?.code === "ENOENT") {
      const err = new Error("File not found");
      err.status = 404;
      throw err;
    }
    throw error;
  }

  if (!stat.isFile()) {
    const err = new Error("Requested resource is not a file");
    err.status = 404;
    throw err;
  }

  return {
    model_name: target.key,
    disk_name: safeFilename,
    full_path: fullPath,
    file_size: stat.size,
    updated_at: stat.mtime,
  };
}