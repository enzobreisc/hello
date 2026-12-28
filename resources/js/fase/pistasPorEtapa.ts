/**
 * O texto de uma pista, recortado até a etapa em que o jogador está. O servidor manda a pista da tarefa inteira
 * ("Etapa 1: …  Etapa 2: …  Etapa 3: …"); quem está na etapa 1 não precisa ler a 2 e a 3 antes da hora.
 */

export interface TrechoDePista {
    /** A etapa a que o trecho se refere; `null` quando a pista não é dividida por etapa. */
    etapa: number | null;
    texto: string;
}

export interface PistaRecortada {
    trechos: TrechoDePista[];
    /** A pista não se divide por etapa e cobre a tarefa toda: a tela esconde o texto até o jogador pedir. */
    entregaTudo: boolean;
}

const MARCA = /Etapa (\d+):\s*/g;

export function recortarPistaPorEtapa(texto: string, etapaAtual: number, totalDeEtapas: number, nivel: number): PistaRecortada {
    const marcas = [...texto.matchAll(MARCA)];
    if (marcas.length === 0) {
        // Só a última pista ("quase a resposta") traz a solução inteira; as outras são genéricas e valem para qualquer etapa.
        const entregaTudo = nivel >= 3 && totalDeEtapas > 1 && etapaAtual < totalDeEtapas;
        return { trechos: [{ etapa: null, texto }], entregaTudo };
    }
    const trechos: TrechoDePista[] = [];
    const antes = texto.slice(0, marcas[0].index).trim();
    if (antes !== '') trechos.push({ etapa: null, texto: antes });
    marcas.forEach((m, i) => {
        const fim = marcas[i + 1]?.index ?? texto.length;
        const etapa = Number(m[1]);
        const corpo = texto.slice((m.index ?? 0) + m[0].length, fim).trim();
        if (etapa <= etapaAtual && corpo !== '') trechos.push({ etapa, texto: corpo });
    });
    return { trechos, entregaTudo: false };
}
