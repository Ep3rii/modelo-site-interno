import { APP_BASE_URL } from "../config/site";
import type {
  ContactInfo,
  FooterLinkGroup,
  HighlightLink,
  LinkItem,
  NavigationPageLink,
} from "../types/site";

// Conteúdo estático de exemplo. Substitua pelos dados da sua organização.
// Use apenas contatos institucionais públicos (nunca telefones pessoais).

export const navigationLabels = {
  menu: "Menu",
};

export const quickLinks: LinkItem[] = [
  { label: "Abertura de chamados", href: "https://suporte.example.com/" },
  { label: "Correio eletrônico", href: "https://mail.example.com/" },
  { label: "Diário Oficial", href: "https://diario.example.com/" },
];

export const linksPageNavigation: NavigationPageLink[] = [
  { href: `${APP_BASE_URL}?links=new`, label: "Sistemas", category: "new" },
];

/** Card de destaque da barra lateral (programa, campanha etc.). Use `null` para ocultar. */
export const highlightLink: HighlightLink | null = {
  title: "Destaque",
  label: "Conheça o programa de benefícios",
  href: "https://beneficios.example.com/",
};

export const departmentsSection = {
  title: "Departamentos",
  ariaLabel: "Lista de departamentos",
};

const departments = [
  { label: "Administração", href: "https://www.example.com/administracao/" },
  { label: "Comunicação", href: "https://www.example.com/comunicacao/" },
  { label: "Financeiro", href: "https://www.example.com/financeiro/" },
  { label: "Jurídico", href: "https://www.example.com/juridico/" },
  { label: "Recursos Humanos", href: "https://www.example.com/rh/" },
  { label: "Tecnologia da Informação", href: "https://www.example.com/ti/" },
];

export const departmentLinks: LinkItem[] = [...departments].sort((a, b) =>
  a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }),
);

export const contactInfo: ContactInfo = {
  address: ["Rua Exemplo, 123 - Centro", "Cidade - UF", "CEP: 00000-000"],
  mapUrl: "https://www.openstreetmap.org/",
  phones: [
    { label: "Atendimento", value: "(00) 0000-0000" },
    { label: "Suporte de TI", value: "(00) 0000-0001" },
  ],
};

export const footerGroups: FooterLinkGroup[] = [
  {
    title: "Links",
    items: [{ href: "https://www.example.com/", label: "Site institucional" }],
  },
  {
    title: "Serviços online",
    items: [
      { href: "https://rh.example.com/", label: "Portal do colaborador" },
      { href: "https://suporte.example.com/", label: "Central de suporte" },
    ],
  },
];
