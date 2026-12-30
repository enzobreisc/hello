/** A seta dos botões "Continuar" e "Escolher". Decorativa: o nome do botão é o texto. */
export default function Seta({ cor, tamanho = 20 }: { cor: string; tamanho?: number }) {
    return (
        <svg className="entrada-seta" viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden="true">
            <path d="M4 12H19M13 5L20 12L13 19" fill="none" stroke={cor} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
