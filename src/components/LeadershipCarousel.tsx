import { useEffect, useRef, useState } from "react";

import { leadershipDirectory } from "../data/leadership";

const LEADER_ROTATION_MS = 10_000;

function LeaderAvatar({
  profile,
}: {
  profile: (typeof leadershipDirectory.profiles)[number];
}) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const initials = profile.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  if (profile.imageUrl && !imageUnavailable) {
    return (
      <img
        className="mx-auto h-32 w-32 rounded-full bg-slate-100 object-cover object-top shadow-md ring-4 ring-slate-100 dark:bg-zinc-700 dark:ring-zinc-700"
        src={profile.imageUrl}
        alt={`Foto de ${profile.name}`}
        decoding="async"
        onError={() => setImageUnavailable(true)}
      />
    );
  }

  return (
    <div
      className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-blue-100 text-3xl font-semibold text-blue-900 shadow-md ring-4 ring-slate-100 dark:bg-zinc-700 dark:text-zinc-100 dark:ring-zinc-700"
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

export function LeadershipCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { heading, profiles } = leadershipDirectory;
  const activeProfile = profiles[activeIndex];

  // Preloads every portrait so rotating never shows a loading flash.
  const preloaded = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    preloaded.current = profiles.flatMap((profile) => {
      if (!profile.imageUrl) {
        return [];
      }
      const image = new Image();
      image.decoding = "async";
      image.src = profile.imageUrl;
      return [image];
    });
  }, []);

  // Re-runs on every change of activeIndex, so manual navigation restarts the timer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: activeIndex intentionally resets the timer.
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (paused || reduceMotion || profiles.length < 2) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % profiles.length);
    }, LEADER_ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, profiles.length]);

  const showPrevious = () => {
    setActiveIndex((index) => (index - 1 + profiles.length) % profiles.length);
  };

  const showNext = () => {
    setActiveIndex((index) => (index + 1) % profiles.length);
  };

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800"
      aria-label={heading}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <h2
        className="mb-3 inline-flex w-full justify-center text-center text-sm font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-zinc-200"
        aria-live={paused ? "polite" : "off"}
      >
        {activeProfile.title}
      </h2>
      <div className="flex items-center justify-between gap-2">
        <button
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-50"
          type="button"
          onClick={showPrevious}
          aria-label="Exibir gestor anterior"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 256 256"
            aria-hidden="true"
          >
            <polyline
              points="160 208 80 128 160 48"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="16"
            />
          </svg>
        </button>
        <div
          className="min-w-0 flex-1 text-center"
          aria-live={paused ? "polite" : "off"}
        >
          <LeaderAvatar
            key={activeProfile.department}
            profile={activeProfile}
          />
          <p className="mt-3 text-sm font-semibold uppercase tracking-[0.06em] text-slate-800 dark:text-zinc-50">
            {activeProfile.name}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">
            {activeProfile.department}
          </p>
          <p className="mt-2 text-xs text-slate-700 dark:text-zinc-300">
            {activeIndex + 1} de {profiles.length}
          </p>
        </div>
        <button
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-50"
          type="button"
          onClick={showNext}
          aria-label="Exibir próximo gestor"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 256 256"
            aria-hidden="true"
          >
            <polyline
              points="96 48 176 128 96 208"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="16"
            />
          </svg>
        </button>
      </div>
    </section>
  );
}
