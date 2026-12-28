import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

export default function Img({
  src,
  className = "",
}: {
  src: string;
  className?: string;
}) {
  // Remember which URL failed, so a new src gets a fresh attempt
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-blue-100 to-sky-200 text-blue-400 ${className}`}
      >
        <ImageIcon className="h-8 w-8" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={`object-cover ${className}`}
    />
  );
}