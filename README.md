# modelo-site-interno

Modelo de portal interno (intranet) em React, TypeScript e Vite que consome
notícias de um WordPress via API REST. O build gera arquivos estáticos; não há
backend Node.js em produção. Use este repositório como ponto de partida para
novos projetos.

Recursos incluídos:

- Feed de notícias do WordPress com paginação adaptada à tela, atualização
  automática a cada 30 s e link direto por notícia (`/?post=<slug>`).
- Página de notícia com HTML sanitizado e ampliação de imagens e vídeos.
- Diretório de links de sistemas internos (`/?links=new`).
- Barra lateral com logo, datas comemorativas, card de destaque,
  departamentos, aniversariantes do dia e carrossel de gestores.
- Plugins (mu-plugins) do WordPress para aniversariantes, datas
  comemorativas e endurecimento de segurança.
- **PWA para desktop:** instalável como aplicativo (janela própria), com
  service worker, atualização automática e cache offline das notícias.

## Primeiros passos ao criar um novo projeto

1. **Identidade:** edite `SITE_NAME` e `ORGANIZATION_NAME` em
   `src/config/site.ts` e o `<title>` em `index.html`.
2. **Logo e favicon:** substitua `src/assets/images/logos/logo.svg`,
   `logo-dark.svg` (tema escuro) e `public/favicon.svg`. Depois rode
   `npm run generate-pwa-assets` para regenerar os ícones do PWA e ajuste o
   manifesto (nome, cores) em `vite.config.ts`. A imagem padrão de
   notícias sem destaque fica em `src/assets/images/placeholder-news.svg`.
3. **Conteúdo:** ajuste os links, contatos, departamentos e o card de destaque
   em `src/data/siteContent.ts`; os sistemas em `src/data/linksDirectory.ts`;
   e os gestores em `src/data/leadership.ts`.
4. **WordPress:** copie `.env.example` para `.env.local` e informe
   `WORDPRESS_URL` (usado só no `npm run dev`/`preview`). Para produção,
   substitua `http://localhost:8080` em `public/web.config`.
5. **Plugins:** instale os arquivos de `backend/wordpress/` no WordPress (veja
   abaixo).

Todos os valores de exemplo usam domínios reservados `example.com`.

## Organização do código

- `src/App.tsx` coordena a navegação e compõe as páginas.
- `src/components/` contém os blocos de interface (`NewsFeed`,
  `PortalSidebar`, `LeadershipCarousel`, `FooterSection` etc.).
- `src/pages/` contém o diretório de links e o detalhe da notícia.
- `src/hooks/` reúne o estado e o ciclo de vida do carregamento de dados.
- `src/services/` concentra a integração com a API do WordPress, incluindo a
  sanitização do HTML e a validação de URLs (`safeUrl.ts`).
- `src/config/`, `src/data/` e `src/types/` guardam configuração, conteúdo
  estático e contratos TypeScript.
- `backend/wordpress/` guarda os mu-plugins; `public/` guarda o `web.config`
  e o favicon, copiados para `dist/`.
- Testes unitários (Vitest) ficam ao lado do código (`*.test.ts[x]`).

## Requisitos

- Node.js 24 (`.nvmrc`, usado também na CI); `engines` aceita `>=22.12`.
- npm com `package-lock.json` (lockfile canônico).
- React 19, TypeScript 7, Vite 8 e Tailwind CSS 4 (tema em `src/index.css`).
- Qualidade: Biome 2 e hook `pre-commit` do lefthook. A CI
  (`.gitea/workflows/ci.yaml`) executa `npm ci`, Biome, testes e build.
- Produção: IIS 10 com **Static Content**, **URL Rewrite 2.1** e
  **Application Request Routing (ARR) 3.0** (proxy habilitado), ou outro
  servidor web com regras equivalentes.

## Scripts

| Comando | Função |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento (porta 5173, proxy `/wp-json`) |
| `npm run build` | `tsc -b` e build de produção em `dist/` |
| `npm run preview` | serve o build localmente |
| `npm test` | testes unitários (Vitest + jsdom) |
| `npm run generate-pwa-assets` | gera os ícones PNG/ICO do PWA a partir de `public/favicon.svg` |
| `npm run lint` | Biome com correção automática em `src` (a CI usa `biome ci .`) |

## PWA (desktop)

O `vite-plugin-pwa` gera `manifest.webmanifest` e `sw.js` no build.

- **Instalação:** no Chrome ou Edge para desktop, use o ícone de instalar na
  barra de endereço. O app abre em janela própria (`display: standalone`) e,
  se já estiver aberto, a janela existente recebe o foco.
- **Atualização:** `registerType: autoUpdate`; uma nova versão publicada é
  aplicada automaticamente.
- **Offline:** o app (HTML, JS, CSS e ícones) fica em cache; a API do
  WordPress usa *network first* (timeout de 5 s), mostrando a última cópia
  quando a rede falha, e as imagens externas usam *stale-while-revalidate*.
- **Requisito:** service workers só funcionam em HTTPS ou `localhost`.
  Publique o portal com HTTPS para que a instalação fique disponível.
- `public/screenshot-wide.png` é exibido na janela de instalação; troque-o
  por uma captura do portal real.

## Publicação (GitHub Pages)

O workflow `.github/workflows/deploy-pages.yml` roda Biome, testes e build e
publica `dist/` a cada push em `main`. Em **Settings > Pages**, a fonte deve
ser **GitHub Actions**.

- O build usa `BASE_PATH=/<repositório>/`; localmente, simule com
  `BASE_PATH=/modelo-site-interno/ npm run build`.
- O GitHub Pages não executa o proxy `/wp-json` do `web.config`. Sem
  WordPress, a página mostra o layout com a mensagem de erro nas notícias.
  Para dados reais, crie a variável de repositório `WORDPRESS_API_BASE_URL`
  (ex.: `https://wp.example.com`) apontando para um WordPress público com
  HTTPS e CORS liberado para o domínio `github.io`.

## Publicação (IIS)

1. Rode `npm ci` e `npm run build`.
2. Publique **todo** o conteúdo de `dist/` (`index.html`, `web.config`,
   `manifest.webmanifest`, `sw.js`, `workbox-*.js`, ícones e `assets/`). Não publique a raiz do repositório nem `src/`.
3. Crie o site no IIS apontando para a pasta publicada, com Application Pool
   **No Managed Code**. Conceda à identidade do pool apenas **Read & execute**.
4. Em **Application Request Routing Cache > Server Proxy Settings**, marque
   **Enable proxy**.
5. Valide:

   ```powershell
   curl.exe -I http://localhost/
   curl.exe -I "http://localhost/wp-json/wp/v2/posts?per_page=1"
   curl.exe -I http://localhost/wp-json/wp/v2/users   # deve retornar 404
   ```

Não crie regras de URL Rewrite pelo IIS Manager: elas ficam no `web.config`
do site e são apagadas na próxima publicação. Edite `public/web.config`.

## Segurança

O modelo já vem com as seguintes proteções; mantenha-as ao adaptar:

- **Proxy restrito:** o `web.config` encaminha ao WordPress apenas
  `GET`/`HEAD` para `wp/v2/posts` e `portal/v1/{aniversariantes,comemoracoes}`.
  Todo o resto de `/wp-json` retorna 404 (evita expor `/wp/v2/users`, rotas de
  escrita e plugins de terceiros). Ao criar novas rotas, inclua-as na regra.
- **Cabeçalhos:** `Content-Security-Policy` aplicado (não apenas reportado),
  `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`,
  `Cross-Origin-Opener-Policy`, `Permissions-Policy` e remoção de
  `Server`/`X-Powered-By`. Inclua em `img-src`/`media-src` o host que serve as
  mídias do WordPress. Com HTTPS, habilite o `Strict-Transport-Security`
  comentado no arquivo.
- **HTML das notícias:** sanitizado com DOMPurify, sem formulários, campos de
  entrada nem `<style>`.
- **URLs vindas da API:** links e imagens passam por `safeUrl`, que aceita
  apenas `http(s)` e caminhos relativos (bloqueia `javascript:` e `data:`).
- **Dados mínimos:** as notícias pedem apenas a imagem destacada
  (`_embed=wp:featuredmedia`), sem dados de autores. Imagens padrão são locais,
  sem chamadas a serviços externos.
- **Links externos:** abertos com `rel="noopener noreferrer"`.
- **Configuração sensível fora do código:** o endereço do WordPress de
  desenvolvimento fica em `.env.local` (ignorado pelo Git).
- **WordPress:** instale `portal-seguranca.php` (bloqueia enumeração de
  usuários, desativa XML-RPC e oculta a versão).

Boas práticas ao preencher o modelo:

- Não versione IPs internos, nomes de servidores, tokens de sessão em URLs,
  telefones pessoais nem credenciais.
- Publique nomes e fotos de pessoas apenas com autorização (LGPD). Para
  aniversariantes, prefira cadastrar somente dia e mês (`DD/MM`).

## Plugins do WordPress

Copie os arquivos de `backend/wordpress/` para `wp-content/mu-plugins/`
(crie a pasta se necessário). Ao atualizá-los no repositório, copie-os
novamente para o servidor.

### Aniversariantes (`portal-aniversariantes.php`)

Cria o tipo "Aniversariantes" e o endpoint público
`GET /wp-json/portal/v1/aniversariantes`, que retorna `[{ "id", "name" }]`
apenas dos aniversariantes do dia (a data de nascimento não é exposta).

Em **Aniversariantes > Importar em lote** (perfil Editor ou superior) envie um
CSV `nome;data`, com datas `DD/MM/AAAA`, `AAAA-MM-DD` ou `DD/MM`. Use primeiro a
**Simulação**. Registros iguais (nome e data) são ignorados. Limites: 2 MB e
5.000 linhas. **Aniversariantes > Como usar** traz o tutorial no painel.

### Datas comemorativas (`portal-comemoracoes.php`)

Cria o tipo "Datas comemorativas" e o endpoint
`GET /wp-json/portal/v1/comemoracoes`, que lista as datas ativas hoje com
título, abrangência (institucional, municipal, estadual, nacional,
internacional ou global), imagem opcional e link opcional.

- **Todo ano** (`DD/MM`) ou **Única** (`DD/MM/AAAA`); "Exibir dias antes" de
  0 a 30.
- Filtros por mês/ano da data comemorativa na lista do painel.
- Importação em lote: `data;titulo;escopo;url_imagem;link;dias_antes`, com
  simulação; o botão **Carregar calendário base** cria datas nacionais e
  internacionais como rascunho.
- Teste de regressão dos filtros (PHP CLI):
  `php backend/wordpress/tests/portal-comemoracoes-filtros.test.php`.

### Segurança (`portal-seguranca.php`)

Veja a seção [Segurança](#segurança).

## Licença

Código distribuído sob a licença [MIT](LICENSE). Projetos criados a partir deste modelo podem adotar outra licença,
desde que mantenham o aviso de copyright do modelo. Para relatar uma vulnerabilidade, veja a
[política de segurança](SECURITY.md).
