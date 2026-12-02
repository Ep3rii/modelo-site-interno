import { linksDirectoryCategories } from "../data/linksDirectory";
import type { LinksCategory } from "../types/site";

interface LinksDirectoryPageProps {
  category: LinksCategory;
  onSelectCategory: (category: LinksCategory) => void;
  onBack: () => void;
}

export function LinksDirectoryPage({
  category,
  onSelectCategory,
  onBack,
}: LinksDirectoryPageProps) {
  const selectedCategory =
    linksDirectoryCategories.find((item) => item.id === category) ??
    linksDirectoryCategories[0];

  return (
    <section className="grid min-h-96 min-w-0 grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="min-w-0 rounded-lg bg-white p-4 shadow-sm dark:bg-zinc-800">
        <h1 className="mb-3 text-lg font-semibold">Categorias</h1>
        <nav
          aria-label="Categorias de links"
          className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-1"
        >
          {linksDirectoryCategories.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectCategory(item.id)}
              aria-current={category === item.id ? "page" : undefined}
              className={`min-h-11 w-full wrap-break-word rounded px-3 py-2 text-center transition-colors min-[360px]:last:col-span-2 sm:last:col-span-1 lg:last:col-span-1 ${
                category === item.id
                  ? "bg-blue-800 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 rounded-lg bg-white p-4 shadow-sm dark:bg-zinc-800 sm:p-6 lg:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold sm:text-2xl">
            {selectedCategory.label}
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="rounded bg-blue-800 px-3 py-2 text-sm font-medium text-white hover:bg-blue-900"
          >
            Voltar para notícias
          </button>
        </div>
        {selectedCategory.links.length > 0 ? (
          <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {selectedCategory.links.map((link) => (
              <li key={`${link.href}-${link.label}`} className="min-w-0">
                <a
                  href={link.href}
                  target={link.external === false ? undefined : "_blank"}
                  rel={link.external === false ? undefined : "noreferrer"}
                  className="block h-full wrap-break-word rounded border border-slate-200 p-4 text-blue-800 hover:bg-slate-50 hover:underline dark:border-zinc-700 dark:text-blue-300 dark:hover:bg-zinc-700"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-600 dark:text-zinc-300">
            {selectedCategory.emptyMessage}
          </p>
        )}
      </div>
    </section>
  );
}
