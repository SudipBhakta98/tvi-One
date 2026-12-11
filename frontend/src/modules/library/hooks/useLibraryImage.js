import { useEffect, useState } from "react";
import { libraryApi } from "../api.js";

// Files stored by the library are served by an authenticated route, so they are fetched as blobs
// (cached per filename for the session). Any other URL is an external image and is used as is.
const STORED_FILE_MARKER = "/library/files/";
const blobUrlCache = new Map();

const filenameOf = (imageUrl) => decodeURIComponent(imageUrl.split("?")[0].split("/").pop());

const loadBlobUrl = (filename) => {
  if (!blobUrlCache.has(filename)) {
    blobUrlCache.set(
      filename,
      libraryApi
        .getFileBlob(filename)
        .then((response) => URL.createObjectURL(response.data))
        .catch((error) => {
          blobUrlCache.delete(filename);
          throw error;
        }),
    );
  }
  return blobUrlCache.get(filename);
};

/** Returns a URL that can go straight into <img src>, or null while loading / when there is no image. */
export default function useLibraryImage(imageUrl) {
  const isStoredFile = Boolean(imageUrl) && imageUrl.includes(STORED_FILE_MARKER);
  const [blobUrl, setBlobUrl] = useState(null);

  useEffect(() => {
    if (!isStoredFile) return undefined;
    let cancelled = false;
    setBlobUrl(null);
    loadBlobUrl(filenameOf(imageUrl))
      .then((url) => !cancelled && setBlobUrl(url))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [imageUrl, isStoredFile]);

  return isStoredFile ? blobUrl : imageUrl || null;
}
