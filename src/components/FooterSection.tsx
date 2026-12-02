import { ORGANIZATION_NAME } from "../config/site";
import type { ContactInfo, FooterLinkGroup } from "../types/site";

interface FooterSectionProps {
  groups: FooterLinkGroup[];
  contact: ContactInfo;
}

export function FooterSection({ groups, contact }: FooterSectionProps) {
  return (
    <footer className="mt-6 border-t border-slate-200 bg-slate-900 text-slate-200">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 text-center sm:grid-cols-2 sm:px-6 sm:text-left xl:grid-cols-4">
        <div className="min-w-0 wrap-break-word">
          <h2 className="mb-1 text-xl font-semibold text-zinc-100">Endereço</h2>
          <p className="text-zinc-200">
            {contact.address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
          {contact.mapUrl ? (
            <a
              href={contact.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block font-medium text-cyan-300 hover:underline"
            >
              Ver no mapa
            </a>
          ) : null}
        </div>

        <div className="min-w-0 wrap-break-word">
          <h2 className="mb-1 text-xl font-semibold text-zinc-100">
            Telefones
          </h2>
          {contact.phones.map((phone) => (
            <p key={phone.label} className="text-zinc-200">
              {phone.label}: {phone.value}
            </p>
          ))}
        </div>

        {groups.map((group) => (
          <div key={group.title} className="min-w-0 wrap-break-word">
            <h2 className="mb-1 text-xl font-semibold text-zinc-100">
              {group.title}
            </h2>
            {group.items.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target={item.external === false ? undefined : "_blank"}
                rel={
                  item.external === false ? undefined : "noopener noreferrer"
                }
                className="block font-medium text-cyan-300 hover:underline"
              >
                {item.label}
              </a>
            ))}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center py-4 text-sm text-zinc-200">
        © {new Date().getFullYear()} {ORGANIZATION_NAME}
      </div>
    </footer>
  );
}
