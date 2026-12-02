// Para exibir fotos, importe a imagem como asset local, por exemplo:
//   import foto from "../assets/images/leadership/diretoria.webp";
// e informe `imageUrl: foto`. Sem foto, o carrossel mostra as iniciais.
// Publique apenas fotos e nomes com autorização das pessoas (LGPD).

export interface LeaderProfile {
  title: string;
  department: string;
  name: string;
  imageUrl?: string;
}

export const leadershipDirectory: {
  heading: string;
  profiles: LeaderProfile[];
} = {
  heading: "Gestores da organização",
  profiles: [
    {
      title: "Diretoria Geral",
      department: "DIRETORIA",
      name: "Nome do Diretor",
    },
    {
      title: "Gerência Administrativa",
      department: "ADMINISTRAÇÃO",
      name: "Nome da Gerente",
    },
    {
      title: "Gerência de Tecnologia",
      department: "TI",
      name: "Nome do Gerente",
    },
  ],
};
