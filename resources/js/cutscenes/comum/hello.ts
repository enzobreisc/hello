import type { Reacao } from './reacao';

export interface EstadoDaTela {
    linhas: string[];
    cursor: boolean | 'pequeno';
    tremendo: boolean;
    brilho: number;
}

/**
 * A tela é o rosto do Hello. Quando ele fala, a tela reage à emoção sem repetir a fala
 * (a caixa de fala é do motor): um sinal curto, o cursor que encolhe, o texto que treme.
 * `maiusculas` vale para 1985 (voz de prompt); depois disso o Hello fala em minúsculas.
 */
export function telaDoHello(r: Reacao, base: string[], memoria: string, maiusculas: boolean): EstadoDaTela {
    const caixa = (s: string) => (maiusculas ? s.toUpperCase() : s.toLowerCase());
    if (r.falante !== 'hello') {
        return { linhas: base, cursor: true, tremendo: false, brilho: 0 };
    }
    const prompt = base[base.length - 1] ?? '';
    const sem = base.slice(0, -1);
    const com = (extra: string[]) => [...sem, ...extra];
    switch (r.emocao) {
        case 'panico':
            return { linhas: com([caixa('??? ???'), prompt]), cursor: true, tremendo: true, brilho: 1 };
        case 'surpreso':
            return { linhas: com(['!!', prompt]), cursor: true, tremendo: true, brilho: 1 };
        case 'orgulhoso':
            return { linhas: com([caixa(`memória: ${memoria} ok`), prompt]), cursor: true, tremendo: false, brilho: 1 };
        case 'triste':
        case 'envergonhado':
            return { linhas: base, cursor: 'pequeno', tremendo: false, brilho: 0.3 };
        case 'alegre':
        case 'animado':
        case 'empolgado':
            return { linhas: com([caixa('hello'), prompt]), cursor: true, tremendo: false, brilho: 1 };
        case 'curioso':
            return { linhas: com(['?', prompt]), cursor: true, tremendo: false, brilho: 0.8 };
        case 'preocupado':
            return { linhas: com(['...', prompt]), cursor: true, tremendo: false, brilho: 0.6 };
        default:
            return { linhas: base, cursor: true, tremendo: false, brilho: 0.8 };
    }
}
