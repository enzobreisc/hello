import type { MensagemDeTarefa } from '../tipos';
import simbolo from '../../../../design/svg/hello-simbolo.svg';
import { DesenhoDeReacao, NOMES_DE_REACAO, ehChaveDeReacao } from './desenhos';
import type { ChaveDeReacao } from './desenhos';
import { ROTULO_DO_ESTADO, estadoDe } from './elenco';
import type { Estado } from './elenco';
import { iniciais, separarRespostas } from './superficie';

export function Avatar({ id, nome, cor, tamanho = 36, estado }: { id: string; nome: string; cor: string; tamanho?: number; estado?: Estado | null }) {
    const est = estado === undefined ? estadoDe(id) : estado;
    const agente = id.startsWith('agente');
    return (
        <span className="c26-avatar" data-agente={agente || id === 'hello' ? '' : undefined} style={{ width: tamanho, height: tamanho, ['--cor' as string]: cor }} aria-hidden="true">
            {id === 'hello' ? <img src={simbolo} alt="" width={tamanho - 10} height={tamanho - 10} /> : <span>{agente ? `A${nome.replace(/\D/g, '')}` : iniciais(nome)}</span>}
            {est && <span className="c26-estado" data-estado={est} />}
        </span>
    );
}

export function EstadoEscrito({ id }: { id: string }) {
    const e = estadoDe(id);
    return (
        <span className="c26-estado-escrito" data-estado={e}>
            <span className="c26-estado" data-estado={e} aria-hidden="true" /> {ROTULO_DO_ESTADO[e]}
        </span>
    );
}

export const REACOES_DE_SEMPRE: ChaveDeReacao[] = ['olhos', 'certo', 'fogo', 'cafe'];

interface PropsDeReacoes {
    mensagem: MensagemDeTarefa;
    minhas: ReadonlySet<ChaveDeReacao>;
    respondida: boolean;
    onReagir(chave: ChaveDeReacao): void;
}

/**
 * Reações de uma mensagem. As que a mensagem sugere (respostas com tom "reacao") aparecem
 * já na linha, vazadas; as do jogador ficam cheias. A barra "reagir" oferece as quatro.
 */
export function Reacoes({ mensagem, minhas, respondida, onReagir }: PropsDeReacoes) {
    const sugeridas = respondida ? [] : separarRespostas(mensagem).reacoes.map((r) => r.texto).filter(ehChaveDeReacao);
    const visiveis = Array.from(new Set<ChaveDeReacao>([...minhas, ...sugeridas]));
    return (
        <div className="c26-reacoes">
            {visiveis.map((k) => {
                const minha = minhas.has(k);
                return (
                    <button key={k} type="button" className="c26-reacao" aria-pressed={minha} data-sugerida={!minha ? '' : undefined} onClick={() => onReagir(k)} title={NOMES_DE_REACAO[k]}>
                        <DesenhoDeReacao chave={k} />
                        <span>{minha ? '1' : NOMES_DE_REACAO[k]}</span>
                        <span className="visualmente-oculto">{minha ? `, você reagiu com ${NOMES_DE_REACAO[k]}` : ''}</span>
                    </button>
                );
            })}
        </div>
    );
}

/** Barra que aparece ao passar o mouse ou focar a mensagem. */
export function BarraDeReagir({ minhas, onReagir, nome }: { minhas: ReadonlySet<ChaveDeReacao>; onReagir(k: ChaveDeReacao): void; nome: string }) {
    return (
        <div className="c26-reagir" role="group" aria-label={`Reagir à mensagem de ${nome}`}>
            {REACOES_DE_SEMPRE.map((k) => (
                <button key={k} type="button" aria-pressed={minhas.has(k)} onClick={() => onReagir(k)} title={NOMES_DE_REACAO[k]}>
                    <DesenhoDeReacao chave={k} />
                    <span className="visualmente-oculto">{NOMES_DE_REACAO[k]}</span>
                </button>
            ))}
        </div>
    );
}

export function RespostasRapidas({ mensagem, onResponder, variante = 'chat' }: { mensagem: MensagemDeTarefa; onResponder(id: string): void; variante?: 'chat' | 'celular' | 'cartao' }) {
    const { rapidas } = separarRespostas(mensagem);
    if (rapidas.length === 0) return null;
    return (
        <div className="c26-rapidas" data-variante={variante} role="group" aria-label="Respostas rápidas">
            {rapidas.map((r) => (
                <button key={r.id} type="button" className="c26-rapida" onClick={() => onResponder(r.id)}>
                    {r.texto}
                </button>
            ))}
        </div>
    );
}

export function Digitando({ nome, reduzir }: { nome: string; reduzir: boolean }) {
    return (
        <div className="c26-digitando" data-reduzir={reduzir ? '' : undefined} role="status">
            <span className="c26-pontinhos" aria-hidden="true">
                <i />
                <i />
                <i />
            </span>
            <span>
                <strong>{nome}</strong> está digitando…
            </span>
        </div>
    );
}
