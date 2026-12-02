import type { LinksDirectoryCategory } from "../types/site";

// Links de exemplo. Substitua pelos sistemas da sua organização.
// Nunca inclua tokens de sessão, credenciais ou parâmetros pessoais nas URLs.
export const linksDirectoryCategories: LinksDirectoryCategory[] = [
  {
    id: "new",
    label: "Sistemas Atuais",
    emptyMessage: "Os links novos serão adicionados posteriormente.",
    links: [
      {
        label: "Abertura de chamados",
        href: "https://suporte.example.com/",
      },
      { label: "Correio eletrônico", href: "https://mail.example.com/" },
      { label: "Diário Oficial", href: "https://diario.example.com/" },
      { label: "Gestão de documentos", href: "https://ged.example.com/" },
      { label: "Portal do Colaborador", href: "https://rh.example.com/" },
    ],
  },
  {
    id: "legacy",
    label: "Sistemas Antigos",
    emptyMessage: "Os links do legado serão adicionados posteriormente.",
    links: [
      {
        label: "Sistema legado de exemplo",
        href: "https://legado.example.com/",
      },
    ],
  },
  {
    id: "other",
    label: "Sistemas Externos",
    emptyMessage: "Sistemas externos serão adicionados posteriormente.",
    links: [],
  },
];
