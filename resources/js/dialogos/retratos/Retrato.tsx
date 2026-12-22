export interface RetratoProps {
    personagemId: string;
    nome: string;
    cor: string; // #RRGGBB do personagem
    emocao: string; // uma das poses de docs/dialogos/README.md
    falando: boolean;
    tamanho?: number; // px, padrão 128
}

/** Retrato provisório. O worker de retratos substitui esta implementação mantendo as props. */
export default function Retrato({ nome, cor, tamanho = 128 }: RetratoProps) {
    return (
        <svg role="img" aria-label={nome} width={tamanho} height={tamanho} viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill={cor} />
            <text x="50" y="62" textAnchor="middle" fontSize="40" fill="#101218">
                {nome.slice(0, 1)}
            </text>
        </svg>
    );
}
