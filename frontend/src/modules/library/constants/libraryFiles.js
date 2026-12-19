// Must match the limits and file types in the backend libraryStorage.js
export const MAX_FILE_SIZE_MB = 25;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
export const MAX_FILES_PER_FIELD = 10;
export const IMAGE_ACCEPT = ".png,.jpg,.jpeg,.webp,.gif";
export const ATTACHMENT_ACCEPT = `${IMAGE_ACCEPT},.pdf,.dwg,.dxf,.step,.stp`;

export const DIMENSION_KEYS = ["length", "width", "height"];
export const DIMENSION_UNIT = "mm";
export const WEIGHT_UNIT = "kg";
