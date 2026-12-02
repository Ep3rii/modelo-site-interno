import { useCommemorations } from "../hooks/useCommemorations";
import type { CommemorationScope } from "../types/site";

const scopeStyles: Record<
  CommemorationScope,
  { label: string; badge: string }
> = {
  institucional: {
    label: "Institucional",
    badge:
      "bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-100",
  },
  municipal: {
    label: "Municipal",
    badge:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100",
  },
  estadual: {
    label: "Estadual",
    badge: "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  },
  nacional: {
    label: "Nacional",
    badge: "bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100",
  },
  internacional: {
    label: "Internacional",
    badge: "bg-rose-100 text-rose-900 dark:bg-rose-900 dark:text-rose-100",
  },
  global: {
    label: "Global",
    badge: "bg-teal-100 text-teal-900 dark:bg-teal-900 dark:text-teal-100",
  },
};

export function CommemorationsCard() {
  const commemorations = useCommemorations();

  if (commemorations.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white/90 px-4 py-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800/90">
      <h2 className="mb-3 inline-flex w-full justify-center text-center text-sm font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-zinc-200">
        {commemorations.length > 1
          ? "Datas comemorativas"
          : "Data comemorativa"}
      </h2>
      <ul className="space-y-4">
        {commemorations.map((item) => {
          const scope = scopeStyles[item.scope];
          const image = item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              loading="lazy"
              decoding="async"
              className="mx-auto block h-auto w-full max-w-[300px] rounded-lg object-contain"
            />
          ) : null;
          const title = (
            <p className="mt-2 wrap-break-word text-sm font-medium text-slate-700 dark:text-zinc-100">
              {item.title}
            </p>
          );

          return (
            <li key={item.id} className="min-w-0 text-center">
              <span
                className={`mb-2 inline-block rounded px-2 py-0.5 text-xs font-semibold ${scope.badge}`}
              >
                {scope.label}
              </span>
              {item.link ? (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  {image}
                  {!image && title}
                </a>
              ) : (
                image || title
              )}
              {image && title}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
