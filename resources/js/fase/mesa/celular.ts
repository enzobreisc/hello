import { useEffect, useState } from 'react';

import type { MensagemDeTarefa } from '../../canais/tipos';

/** Abaixo disto a mesa é de celular: faixa, lista, leitura em tela cheia e barra de baixo (ver mesa.css). */
export const CONSULTA_CELULAR = '(max-width: 899px)';

/** Verdadeiro quando a tela é de celular. Sem matchMedia (testes do jsdom), é falso e a mesa de desktop fica como está. */
export function useCelular(): boolean {
    const [celular, setCelular] = useState<boolean>(() =>
        typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(CONSULTA_CELULAR).matches : false,
    );

    useEffect(() => {
        if (typeof window.matchMedia !== 'function') {
            return;
        }
        const consulta = window.matchMedia(CONSULTA_CELULAR);
        const aoMudar = (e: MediaQueryListEvent) => setCelular(e.matches);
        consulta.addEventListener('change', aoMudar);
        return () => consulta.removeEventListener('change', aoMudar);
    }, []);

    return celular;
}

/** Mês e ano da chegada, a partir da data da última mensagem datada ("seg, 4 de março · 08:40"). Sem data, só o ano. */
export function mesDaChegada(mensagens: readonly MensagemDeTarefa[], era: number): string {
    for (const m of [...mensagens].reverse()) {
        const achado = /(\d{1,2}) de (\p{L}+)/u.exec(m.hora);
        if (achado) return `${achado[2]} de ${era}`;
    }
    return String(era);
}

/** "1 nova" / "3 novas": o número e a palavra concordam. */
export function rotuloDeNovas(n: number, singular: string, plural: string): string {
    return `${n} ${n === 1 ? singular : plural}`;
}

/** Mensagens do remetente que ainda não foram lidas: o número do selo da faixa. */
export function naoLidasDoRemetente(mensagens: readonly MensagemDeTarefa[], lidas: ReadonlySet<string>): number {
    return mensagens.filter((m) => m.de.id !== 'voce' && !lidas.has(m.id)).length;
}
