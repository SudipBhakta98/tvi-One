import React, { useEffect, useState } from "react";
import { Package } from "lucide-react";
import useLibraryImage from "../../hooks/useLibraryImage.js";

/** Component photo with a placeholder while loading, when missing, or when the file cannot be shown. */
export default function ComponentImage({ imageUrl, alt = "", className = "" }) {
  const source = useLibraryImage(imageUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [source]);

  if (!source || failed) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-300 ${className}`}>
        <Package className="w-1/2 h-1/2" />
      </div>
    );
  }
  return <img src={source} alt={alt} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
