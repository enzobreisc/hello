import type { Waypoint } from '../tipos';

export interface Ponto {
    x: number;
    y: number;
}

export interface Grafo {
    pontos: Map<string, Ponto>;
    vizinhos: Map<string, { id: string; distancia: number }[]>;
}

/** Velocidade do dev em unidades de cena por milissegundo, e os tetos da caminhada (docs/v2/tecnologia.md: 300 a 800 ms). */
export const VELOCIDADE = 1.2;
export const DURACAO_MINIMA = 300;
export const DURACAO_MAXIMA = 800;

export function distancia(a: Ponto, b: Ponto): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

export function construirGrafo(waypoints: readonly Waypoint[], ligacoes: readonly (readonly [string, string])[]): Grafo {
    const pontos = new Map<string, Ponto>(waypoints.map((w) => [w.id, { x: w.x, y: w.y }]));
    const vizinhos = new Map<string, { id: string; distancia: number }[]>(waypoints.map((w) => [w.id, []]));
    for (const [a, b] of ligacoes) {
        const pa = pontos.get(a);
        const pb = pontos.get(b);
        if (!pa || !pb || a === b) continue;
        const d = distancia(pa, pb);
        vizinhos.get(a)!.push({ id: b, distancia: d });
        vizinhos.get(b)!.push({ id: a, distancia: d });
    }
    return { pontos, vizinhos };
}

/** O caminho mais curto entre dois waypoints (Dijkstra), com as pontas incluídas. Vazio se não existe caminho. */
export function caminhoMaisCurto(g: Grafo, de: string, para: string): string[] {
    if (!g.pontos.has(de) || !g.pontos.has(para)) return [];
    if (de === para) return [de];

    const custo = new Map<string, number>([[de, 0]]);
    const anterior = new Map<string, string>();
    const aberto = new Set<string>([de]);
    const fechado = new Set<string>();

    while (aberto.size > 0) {
        let atual = '';
        let menor = Infinity;
        for (const id of aberto) {
            const c = custo.get(id) ?? Infinity;
            if (c < menor) {
                menor = c;
                atual = id;
            }
        }
        if (atual === para) break;
        aberto.delete(atual);
        fechado.add(atual);
        for (const v of g.vizinhos.get(atual) ?? []) {
            if (fechado.has(v.id)) continue;
            const novo = menor + v.distancia;
            if (novo < (custo.get(v.id) ?? Infinity)) {
                custo.set(v.id, novo);
                anterior.set(v.id, atual);
                aberto.add(v.id);
            }
        }
    }

    if (!anterior.has(para)) return [];
    const caminho = [para];
    while (caminho[0] !== de) caminho.unshift(anterior.get(caminho[0])!);
    return caminho;
}

export function pontosDoCaminho(g: Grafo, ids: readonly string[]): Ponto[] {
    return ids.map((id) => g.pontos.get(id)).filter((p): p is Ponto => p !== undefined);
}

export function comprimento(pontos: readonly Ponto[]): number {
    let total = 0;
    for (let i = 1; i < pontos.length; i++) total += distancia(pontos[i - 1], pontos[i]);
    return total;
}

/** Quanto dura a caminhada: proporcional ao caminho, entre 300 e 800 ms. Sem caminho, zero. */
export function duracaoDaCaminhada(comprimentoDoCaminho: number): number {
    if (comprimentoDoCaminho <= 0) return 0;
    return Math.min(DURACAO_MAXIMA, Math.max(DURACAO_MINIMA, comprimentoDoCaminho / VELOCIDADE));
}

/** A posição a `t` (0 a 1) do caminho, medido pelo comprimento: passa por todas as paradas, na ordem. */
export function posicaoNoCaminho(pontos: readonly Ponto[], t: number): Ponto {
    if (pontos.length === 0) return { x: 0, y: 0 };
    if (pontos.length === 1 || t <= 0) return { ...pontos[0] };
    const total = comprimento(pontos);
    if (t >= 1 || total === 0) return { ...pontos[pontos.length - 1] };

    let falta = total * t;
    for (let i = 1; i < pontos.length; i++) {
        const trecho = distancia(pontos[i - 1], pontos[i]);
        if (falta <= trecho) {
            const f = trecho === 0 ? 0 : falta / trecho;
            return { x: pontos[i - 1].x + (pontos[i].x - pontos[i - 1].x) * f, y: pontos[i - 1].y + (pontos[i].y - pontos[i - 1].y) * f };
        }
        falta -= trecho;
    }
    return { ...pontos[pontos.length - 1] };
}

/** Suaviza o começo e o fim da caminhada. */
export function suavizar(t: number): number {
    const c = Math.min(1, Math.max(0, t));
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}
