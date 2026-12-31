/** Os momentos do escritório em que algo soa. Cada época dá o seu timbre a cada um. */
export type EventoDeSom = 'aviso' | 'tecla' | 'porta';

export type AnoDoEscritorio = 1985 | 1989 | 2000 | 2005 | 2015 | 2026;

export const ANOS: readonly AnoDoEscritorio[] = [1985, 1989, 2000, 2005, 2015, 2026];
export const EVENTOS: readonly EventoDeSom[] = ['aviso', 'tecla', 'porta'];

/** O que a tela mostra quando algo soaria (soando de verdade ou não). */
export interface Selo {
    id: number;
    ano: number;
    evento: EventoDeSom;
    texto: string;
}
