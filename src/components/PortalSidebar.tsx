import type { Ref } from "react";
import logo from "../assets/images/logos/logo.svg";
import logoDark from "../assets/images/logos/logo-dark.svg";
import { APP_BASE_URL, ORGANIZATION_NAME, SITE_NAME } from "../config/site";
import {
  departmentLinks,
  departmentsSection,
  highlightLink,
} from "../data/siteContent";
import { useBirthdays } from "../hooks/useBirthdays";
import { CommemorationsCard } from "./CommemorationsCard";
import { LeadershipCarousel } from "./LeadershipCarousel";

interface PortalSidebarProps {
  ref?: Ref<HTMLElement>;
  onGoHome: () => void | Promise<void>;
}

export function PortalSidebar({ ref, onGoHome }: PortalSidebarProps) {
  const {
    birthdays,
    loading: birthdaysLoading,
    error: birthdaysError,
  } = useBirthdays();

  return (
    <aside ref={ref} className="space-y-4 self-start lg:col-span-1">
      <div className="min-w-0 overflow-hidden rounded-2xl bg-transparent p-2 shadow-none dark:bg-transparent">
        <a
          href={APP_BASE_URL}
          onClick={(event) => {
            event.preventDefault();
            onGoHome();
          }}
          aria-label={`Voltar para a página inicial do ${SITE_NAME}`}
          className="flex items-center justify-center"
        >
          <picture className="block w-full max-w-[300px]">
            <source srcSet={logoDark} media="(prefers-color-scheme: dark)" />
            <img
              src={logo}
              className="site-logo mx-auto block h-auto w-full max-w-[300px] object-contain object-center"
              alt={ORGANIZATION_NAME}
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        </a>
      </div>

      <CommemorationsCard />

      {highlightLink ? (
        <section className="rounded-xl border border-slate-200 bg-white/90 px-4 py-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800/90">
          <h2 className="mb-2 inline-flex w-full justify-center text-center text-sm font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-zinc-200">
            {highlightLink.title}
          </h2>
          <a
            href={highlightLink.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto block w-full max-w-[300px] rounded-xl bg-blue-50 p-3 text-center font-medium text-blue-900 transition hover:bg-blue-100 dark:bg-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-600"
          >
            {highlightLink.label}
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </section>
      ) : null}

      {departmentLinks.length > 0 ? (
        <section className="hidden min-w-0 rounded-xl border border-slate-200 bg-white/90 px-4 py-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800/90 lg:block">
          <h2 className="mb-3 text-center text-sm font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-zinc-200">
            {departmentsSection.title}
          </h2>
          <section
            className="max-h-60.5 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900/40"
            aria-label={departmentsSection.ariaLabel}
          >
            {departmentLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                title={link.label}
                className="flex h-12 items-center border-b border-slate-200 px-3 text-sm text-slate-700 last:border-b-0 hover:bg-blue-50 hover:text-blue-800 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-700 dark:hover:text-white"
              >
                <span className="truncate uppercase">{link.label}</span>
              </a>
            ))}
          </section>
        </section>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white/90 px-4 py-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800/90">
        <h2 className="mb-2 inline-flex w-full justify-center text-center text-sm font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-zinc-200">
          Aniversariantes
        </h2>
        {birthdaysLoading ? (
          <p
            className="mt-3 text-center text-sm text-slate-600 dark:text-zinc-200"
            role="status"
          >
            Carregando aniversariantes...
          </p>
        ) : birthdaysError ? (
          <p
            className="mt-3 text-center text-sm text-red-800 dark:text-red-300"
            role="alert"
          >
            Não foi possível carregar os aniversariantes.
          </p>
        ) : birthdays.length > 0 ? (
          <ul className="mt-3 space-y-1.5 text-center text-sm font-medium text-slate-700 dark:text-zinc-100">
            {birthdays.map((person) => (
              <li key={person.id} className="wrap-break-word uppercase">
                {person.name}
              </li>
            ))}
          </ul>
        ) : (
          <div>
            <p className="mt-2 text-center text-5xl">🥳</p>
            <p className="mt-4 text-center text-sm text-slate-600 dark:text-zinc-200">
              Nenhum aniversariante hoje
            </p>
          </div>
        )}
      </section>

      <LeadershipCarousel />
    </aside>
  );
}
