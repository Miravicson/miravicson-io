import { FileText, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** Admin thumbnail for any media row (image, PDF, or a broken row). */
export function MediaThumb({
  url,
  mime,
  className,
}: {
  url: string | null;
  mime: string | null;
  className?: string;
}) {
  const isPdf = mime === "application/pdf" || url?.endsWith(".pdf");
  return (
    <div
      className={cn(
        "flex items-center justify-center overflow-hidden bg-muted text-muted-foreground",
        className
      )}
    >
      {!url ? (
        <ImageOff className="size-6" aria-label="Missing file" />
      ) : isPdf ? (
        <FileText className="size-8" aria-label="PDF" />
      ) : (
        // Thumbnails of arbitrary hosts (Cloudinary, Storage, /public);
        // next/image would need each one configured and optimised.
        // biome-ignore lint/performance/noImgElement: admin thumbnail
        <img
          src={url}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      )}
    </div>
  );
}
