import type { ObjetoDoEscritorio } from '../tipos';

export type Direcao = 'esquerda' | 'direita' | 'cima' | 'baixo';

const centro = (o: ObjetoDoEscritorio) => ({ x: o.area.x + o.area.w / 2, y: o.area.y + o.area.h / 2 });

/**
 * O objeto vizinho na direção da seta, pelo mapa: o mais próximo entre os que estão naquela banda do espaço (no cone de
 * 45 graus). Sem vizinho naquela direção, devolve null e o foco fica onde está. Calculado da geometria, então não pode
 * divergir da cena.
 */
export function vizinhoNaDirecao(objetos: readonly ObjetoDoEscritorio[], atualId: string | null, direcao: Direcao): ObjetoDoEscritorio | null {
    const atual = objetos.find((o) => o.id === atualId);
    if (!atual) return null;
    const c = centro(atual);

    let melhor: ObjetoDoEscritorio | null = null;
    let menor = Infinity;
    for (const o of objetos) {
        if (o.id === atual.id) continue;
        const p = centro(o);
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const principal = direcao === 'direita' ? dx : direcao === 'esquerda' ? -dx : direcao === 'baixo' ? dy : -dy;
        const lateral = direcao === 'direita' || direcao === 'esquerda' ? Math.abs(dy) : Math.abs(dx);
        if (principal <= 0 || lateral > principal) continue;
        // Perto na direção e alinhado ganha de longe e torto.
        const nota = principal + lateral * 2;
        if (nota < menor) {
            menor = nota;
            melhor = o;
        }
    }
    return melhor;
}
