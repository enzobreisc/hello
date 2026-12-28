/** Funções puras sobre o grafo do roteiro e o estado do diálogo. Sem DOM, fáceis de testar. */
import type { EfeitoDeNo, EventoDePalco } from '../cutscenes/palco';
import type { EscolhaFeita, NoDeEscolha, NoDoRoteiro, Personagem, Roteiro } from './tipos';

export type MapaDeNos = ReadonlyMap<string, NoDoRoteiro>;

export function mapaDeNos(roteiro: Roteiro): MapaDeNos {
    return new Map(roteiro.nos.map((no) => [no.id, no]));
}

export function ehNoDeEscolha(no: NoDoRoteiro): no is NoDeEscolha {
    return Array.isArray(no.escolhas);
}

/** O `efeito` do arquivo é um objeto ou uma lista. */
export function efeitosDoNo(no: NoDoRoteiro): EfeitoDeNo[] {
    if (!no.efeito) {
        return [];
    }
    return Array.isArray(no.efeito) ? no.efeito : [no.efeito];
}

/** Destino de um nó: o `vai_para`, ou o da opção escolhida. null = fim do roteiro. */
export function destinoDe(no: NoDoRoteiro, indice?: number): string | null {
    if (ehNoDeEscolha(no)) {
        return indice === undefined ? null : (no.escolhas[indice]?.vai_para ?? null);
    }
    return no.vai_para;
}

export function eventoDePalco(no: NoDoRoteiro): EventoDePalco {
    return {
        no: no.id,
        cena: no.cena,
        falante: no.falante,
        emocao: no.emocao,
        acao: no.acao ?? null,
        efeitos: efeitosDoNo(no),
    };
}

export function personagemDe(roteiro: Roteiro, id: string): Personagem | undefined {
    return roteiro.personagens.find((p) => p.id === id);
}

// ---------------------------------------------------------------------------
// Estado do diálogo

export interface EstadoDoDialogo {
    atual: string;
    /** Ids dos nós já passados, na ordem (sem o atual). */
    historico: string[];
    escolhas: EscolhaFeita[];
    /** O jogador passou do nó final. */
    terminou: boolean;
}

export type AcaoDoDialogo =
    | { tipo: 'avancar' }
    | { tipo: 'escolher'; indice: number }
    | { tipo: 'voltar' }
    | { tipo: 'pular' };

/**
 * Dá para voltar à última pergunta: a fala atual veio de uma escolha, e essa escolha ainda está marcada. Serve para
 * reler a pergunta antes de responder de novo.
 */
export function podeVoltarEscolha(estado: EstadoDoDialogo, nos: MapaDeNos): boolean {
    if (estado.terminou || estado.historico.length === 0) {
        return false;
    }
    const anterior = estado.historico[estado.historico.length - 1];
    const noAnterior = nos.get(anterior);
    return noAnterior !== undefined && ehNoDeEscolha(noAnterior) && estado.escolhas.some((e) => e.no === anterior);
}

export function estadoInicial(roteiro: Roteiro): EstadoDoDialogo {
    return { atual: roteiro.inicio, historico: [], escolhas: [], terminou: false };
}

/**
 * Refaz o caminho do início até `alvo` seguindo as escolhas salvas.
 * Devolve null se o salvo não casa com o roteiro (então começa do início).
 */
export function retomar(roteiro: Roteiro, alvo: string, escolhas: EscolhaFeita[]): EstadoDoDialogo | null {
    const nos = mapaDeNos(roteiro);
    if (!nos.has(alvo)) {
        return null;
    }
    const estado = estadoInicial(roteiro);
    const feitas: EscolhaFeita[] = [];
    const visitados = new Set<string>();

    while (estado.atual !== alvo) {
        const no = nos.get(estado.atual);
        if (!no || visitados.has(no.id)) {
            return null;
        }
        visitados.add(no.id);

        let proximo: string | null;
        if (ehNoDeEscolha(no)) {
            const feita = escolhas.find((e) => e.no === no.id);
            if (!feita || !no.escolhas[feita.indice]) {
                return null;
            }
            feitas.push(feita);
            proximo = destinoDe(no, feita.indice);
        } else {
            proximo = no.vai_para;
        }
        if (proximo === null || !nos.has(proximo)) {
            return null;
        }
        estado.historico.push(no.id);
        estado.atual = proximo;
    }

    return { ...estado, escolhas: feitas };
}

export function reducerDoDialogo(nos: MapaDeNos) {
    return (estado: EstadoDoDialogo, acao: AcaoDoDialogo): EstadoDoDialogo => {
        if (estado.terminou) {
            return estado;
        }
        const no = nos.get(estado.atual);
        if (!no) {
            return estado;
        }
        switch (acao.tipo) {
            case 'pular':
                return { ...estado, terminou: true };
            case 'avancar': {
                // Nó de escolha só anda com uma escolha.
                if (ehNoDeEscolha(no)) {
                    return estado;
                }
                if (no.vai_para === null || !nos.has(no.vai_para)) {
                    return { ...estado, terminou: true };
                }
                return { ...estado, atual: no.vai_para, historico: [...estado.historico, no.id] };
            }
            case 'escolher': {
                if (!ehNoDeEscolha(no) || !no.escolhas[acao.indice]) {
                    return estado;
                }
                const destino = no.escolhas[acao.indice].vai_para;
                if (!nos.has(destino)) {
                    return estado;
                }
                return {
                    ...estado,
                    atual: destino,
                    historico: [...estado.historico, no.id],
                    escolhas: [...estado.escolhas.filter((e) => e.no !== no.id), { no: no.id, indice: acao.indice }],
                };
            }
            case 'voltar': {
                if (!podeVoltarEscolha(estado, nos)) {
                    return estado;
                }
                const anterior = estado.historico[estado.historico.length - 1];
                return {
                    ...estado,
                    atual: anterior,
                    historico: estado.historico.slice(0, -1),
                    escolhas: estado.escolhas.filter((e) => e.no !== anterior),
                };
            }
        }
    };
}

/** Cena do próximo nó, ou null se avançar encerra o roteiro. */
export function proximaCena(nos: MapaDeNos, no: NoDoRoteiro, indice?: number): NoDoRoteiro['cena'] | null {
    const destino = destinoDe(no, indice);
    return destino === null ? null : (nos.get(destino)?.cena ?? null);
}

// ---------------------------------------------------------------------------
// Apresentação

export interface FalaDoHistorico {
    chave: string;
    nome: string | null;
    texto: string;
    voce: boolean;
}

/** Linhas do histórico: as falas já ditas e as respostas que o jogador escolheu. */
export function historicoDeFalas(roteiro: Roteiro, nos: MapaDeNos, estado: EstadoDoDialogo): FalaDoHistorico[] {
    const linhas: FalaDoHistorico[] = [];
    for (const id of estado.historico) {
        const no = nos.get(id);
        if (!no) {
            continue;
        }
        linhas.push({ chave: id, nome: nomeDoFalante(roteiro, no.falante), texto: no.texto, voce: false });
        if (ehNoDeEscolha(no)) {
            const feita = estado.escolhas.find((e) => e.no === id);
            const opcao = feita ? no.escolhas[feita.indice] : undefined;
            if (opcao) {
                linhas.push({ chave: `${id}:resposta`, nome: 'Você', texto: opcao.texto, voce: true });
            }
        }
    }
    return linhas;
}

/** Nome na caixa de fala; null para a narração. */
export function nomeDoFalante(roteiro: Roteiro, falante: string): string | null {
    if (falante === 'narracao') {
        return null;
    }
    if (falante === 'voce') {
        return 'Você';
    }
    return personagemDe(roteiro, falante)?.nome ?? falante;
}

/** Cor do texto sobre uma cor de personagem (#RRGGBB), para a plaquinha do nome manter contraste. */
export function corLegivelSobre(cor: string): '#101218' | '#FFFFFF' {
    const m = /^#([0-9a-f]{6})$/i.exec(cor);
    if (!m) {
        return '#101218';
    }
    const [r, g, b] = [0, 2, 4].map((i) => {
        const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const luminancia = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    // Contraste com #101218 (luminância ~0.006) contra branco.
    return (luminancia + 0.05) / 0.056 >= 1.05 / (luminancia + 0.05) ? '#101218' : '#FFFFFF';
}
