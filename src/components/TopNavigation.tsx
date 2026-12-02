import type {
  LinkItem,
  LinksCategory,
  NavigationPageLink,
} from "../types/site";

interface TopNavigationProps {
  links: LinkItem[];
  pageLinks: NavigationPageLink[];
  labels: { menu: string };
  mobileOpen: boolean;
  onToggleMenu: () => void;
  onSelectLinks: (category: LinksCategory) => void;
  activeCategory?: LinksCategory | null;
}

export function TopNavigation({
  links,
  pageLinks,
  labels,
  mobileOpen,
  onToggleMenu,
  onSelectLinks,
  activeCategory = null,
}: TopNavigationProps) {
  return (
    <header className="w-full bg-blue-900 text-white shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
      <div className="w-full bg-blue-900 px-4 py-1.5 lg:hidden">
        <button
          type="button"
          onClick={onToggleMenu}
          className="inline-flex min-h-11 min-w-fit items-center gap-2 rounded-md border border-blue-700 bg-blue-900 px-3 py-1.5 text-left text-base font-medium text-white transition hover:bg-blue-700"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {mobileOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
          {labels.menu}
        </button>
      </div>

      <nav
        className={`${
          mobileOpen ? "flex" : "hidden"
        } w-full flex-col items-stretch gap-2 bg-blue-900 px-4 py-2 lg:flex lg:flex-row lg:flex-nowrap lg:items-center lg:justify-center lg:gap-1 lg:px-6`}
      >
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-1">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-base font-medium text-blue-50 transition hover:bg-blue-700 hover:text-white"
            >
              {link.label}
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          ))}
        </div>

        {pageLinks.map((link) => (
          <a
            key={link.category}
            href={link.href}
            aria-current={activeCategory === link.category ? "page" : undefined}
            onClick={(event) => {
              event.preventDefault();
              onSelectLinks(link.category);
            }}
            className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-base font-medium text-blue-50 transition hover:bg-blue-700 hover:text-white"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
