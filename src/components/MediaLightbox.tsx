import { useEffect, useRef } from "react";

export type LightboxMedia =
  | { kind: "image"; src: string; alt: string }
  | { kind: "video"; src: string; poster: string };

interface MediaLightboxProps {
  media: LightboxMedia;
  onClose: () => void;
}

export function MediaLightbox({ media, onClose }: MediaLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="media-lightbox"
      aria-label="Mídia ampliada"
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          dialogRef.current?.close();
        }
      }}
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest("img, video")) {
          dialogRef.current?.close();
        }
      }}
    >
      <div className="flex h-full w-full items-center justify-center p-4">
        {media.kind === "image" ? (
          <img
            src={media.src}
            alt={media.alt}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          // biome-ignore lint/a11y/useMediaCaption: user-published videos have no caption track.
          <video
            src={media.src}
            poster={media.poster || undefined}
            controls
            autoPlay
            playsInline
            className="max-h-full max-w-full"
          />
        )}
      </div>
      <button
        type="button"
        onClick={() => dialogRef.current?.close()}
        className="fixed top-3 right-3 min-h-11 min-w-11 rounded-full bg-white px-3 text-xl font-bold text-slate-900 shadow-lg hover:bg-slate-200"
        aria-label="Fechar"
      >
        ✕
      </button>
    </dialog>
  );
}
