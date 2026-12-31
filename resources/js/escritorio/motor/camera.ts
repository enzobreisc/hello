/**
 * A câmera e o enquadramento. No celular a cena de 1280 x 800 é vista por uma janela mais estreita e mais baixa que
 * segue o dev e para nas bordas. Tudo aqui é conta pura, em unidades de cena (os testes não precisam de navegador).
 */

/** Um trecho de um eixo, em unidades de cena. */
export interface Trecho {
    de: number;
    ate: number;
}

export interface AlvoDaCamera extends Trecho {
    /** Quanto vale caber na janela (a porta vale mais que uma lembrança). */
    peso: number;
}

/**
 * O canto esquerdo do recorte horizontal que segue o dev e para nas bordas. Mantida porque o resto do motor (e os
 * testes) lê só o eixo x; `posicaoDaJanela` é a versão com alvos.
 */
export function recorteQueSegue(devX: number, larguraDaCena: number, larguraDoRecorte: number): number {
    const recorte = Math.min(larguraDoRecorte, larguraDaCena);
    const ideal = devX - recorte / 2;
    return Math.min(Math.max(0, ideal), larguraDaCena - recorte);
}

/** Um objeto escolhido com menos que isto à vista puxa a câmera; com mais, já dá para tocá-lo e a cena não pula. */
const METADE = 0.5;

/** O dev (largo, de costas) cabe inteiro: a âncora fica a esta distância da borda da janela, no mínimo. */
const MARGEM_DO_DEV_X = 110;

const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** Quanto do trecho cabe na janela [inicio, inicio + janela], de 0 a 1. */
export function coberturaDoTrecho(t: Trecho, inicio: number, janela: number): number {
    const tamanho = Math.max(1, t.ate - t.de);
    const dentro = Math.min(t.ate, inicio + janela) - Math.max(t.de, inicio);
    return entre(dentro / tamanho, 0, 1);
}

export interface OpcoesDaJanela {
    /** `centro`: o dev fica no meio (eixo x). `fim`: a janela cola no fim do eixo, onde fica o chão (eixo y). */
    preferida: 'centro' | 'fim';
    /** O dev precisa ficar a pelo menos isto da borda da janela. */
    margemDoDev: number;
    /** O que se quer ver junto com o dev, se couber sem tirar o dev da janela. */
    alvos?: readonly AlvoDaCamera[];
    /** O que o jogador escolheu (o objeto selecionado ou com o foco): se não couber com o dev, ele vence o dev. */
    prioritario?: Trecho | null;
}

/**
 * O começo da janela (esquerda no eixo x, topo no y) numa cena de `total` unidades vista por `janela` unidades.
 * Ordem de prioridade: o dev à vista; dentro disso, os alvos (porta, lembranças) o mais à vista possível, mexendo o
 * mínimo da posição natural; e o objeto prioritário, que vence até o dev quando os dois não cabem juntos.
 */
export function posicaoDaJanela(total: number, janela: number, dev: number, o: OpcoesDaJanela): number {
    if (janela >= total) return 0;
    const max = total - janela;
    const natural = entre(o.preferida === 'centro' ? dev - janela / 2 : max, 0, max);

    // Onde a janela pode começar sem tirar o dev dela.
    let min = entre(dev + o.margemDoDev - janela, 0, max);
    let topo = entre(dev - o.margemDoDev, 0, max);
    if (min > topo) [min, topo] = [natural, natural];

    const alvos = o.alvos ?? [];
    const candidatos = new Set<number>([natural, min, topo]);
    for (const a of alvos) {
        candidatos.add(a.de);
        candidatos.add(a.ate - janela);
    }
    const nota = (inicio: number) => alvos.reduce((soma, a) => soma + a.peso * coberturaDoTrecho(a, inicio, janela), 0);
    let melhor = natural;
    let melhorNota = nota(natural);
    for (const c of candidatos) {
        const inicio = entre(c, min, topo);
        const n = nota(inicio);
        if (n > melhorNota + 1e-9 || (Math.abs(n - melhorNota) <= 1e-9 && Math.abs(inicio - natural) < Math.abs(melhor - natural))) {
            melhor = inicio;
            melhorNota = n;
        }
    }

    const p = o.prioritario;
    if (p && coberturaDoTrecho(p, melhor, janela) < METADE) {
        // Cabe por inteiro? Então o menor passo que o mostra, sem se importar com o dev. Senão, o trecho no meio da janela.
        const cabe = p.ate - p.de <= janela;
        const alvo = cabe ? (p.de < melhor ? p.de : p.ate - janela) : (p.de + p.ate) / 2 - janela / 2;
        return entre(alvo, 0, max);
    }
    return melhor;
}

export interface Visao {
    /** O canto de cima à esquerda da janela, em unidades de cena. */
    esquerda: number;
    topo: number;
}

/** A visão do celular: o eixo x segue o dev (e a porta, e a lembrança); o y fica no chão, a menos que o escolhido esteja acima. */
export function visaoDoCelular(
    cena: { largura: number; altura: number },
    janela: { largura: number; altura: number },
    dev: { x: number; y: number },
    alvos: { x: readonly AlvoDaCamera[]; y: readonly AlvoDaCamera[] },
    prioritario?: { x: Trecho; y: Trecho } | null,
): Visao {
    return {
        esquerda: posicaoDaJanela(cena.largura, janela.largura, dev.x, { preferida: 'centro', margemDoDev: MARGEM_DO_DEV_X, alvos: alvos.x, prioritario: prioritario?.x }),
        topo: posicaoDaJanela(cena.altura, janela.altura, dev.y, { preferida: 'fim', margemDoDev: 20, alvos: alvos.y, prioritario: prioritario?.y }),
    };
}

export interface CaixaEmPx {
    left: number;
    top: number;
    w: number;
    h: number;
}

/**
 * Quanto empurrar um rótulo (px) para ele caber na janela visível, sem sair da borda. Se o objeto está todo fora da
 * janela, devolve `fora`: o rótulo não aparece (o objeto continua na lista "Aqui perto").
 */
export function prenderNaJanela(pilula: CaixaEmPx, objeto: CaixaEmPx, janela: { w: number; h: number }, margem = 4): { dx: number; dy: number; fora: boolean } {
    const fora = objeto.left + objeto.w <= 0 || objeto.left >= janela.w || objeto.top + objeto.h <= 0 || objeto.top >= janela.h;
    const prende = (inicio: number, tamanho: number, limite: number) => {
        if (tamanho + 2 * margem >= limite) return (limite - tamanho) / 2 - inicio;
        return entre(inicio, margem, limite - tamanho - margem) - inicio;
    };
    return { dx: prende(pilula.left, pilula.w, janela.w), dy: prende(pilula.top, pilula.h, janela.h), fora };
}
