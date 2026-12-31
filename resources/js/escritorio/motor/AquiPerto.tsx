import { useState } from 'react';

import type { ObjetoDoEscritorio } from '../tipos';
import Icone from './icones';
import type { EstadoDeObjeto } from './Cena';

const QUANTOS = 3;

/**
 * A lista "Aqui perto": os mesmos objetos da cena (mesmos ids), por proximidade ao dev, como botões de 44 px. É o plano B
 * de quem não quer andar e o caminho do leitor de tela. Mostra os mais perto e, com "Ver todos", a lista inteira.
 */
export default function AquiPerto({
    objetos,
    estados,
    selecionado,
    aoAtivar,
    refDosItens,
}: {
    objetos: ObjetoDoEscritorio[];
    estados: Record<string, EstadoDeObjeto>;
    selecionado: string | null;
    aoAtivar: (o: ObjetoDoEscritorio) => void;
    refDosItens?: (id: string, el: HTMLButtonElement | null) => void;
}) {
    const [todos, setTodos] = useState(false);
    const mostrados = todos ? objetos : objetos.slice(0, QUANTOS);

    return (
        <nav className="esc-perto" aria-labelledby="esc-perto-titulo">
            <h3 id="esc-perto-titulo">{todos ? `Todos os ${objetos.length} pontos` : 'Aqui perto'}</h3>
            <ul>
                {mostrados.map((o) => {
                    const e = estados[o.id];
                    const novas = e?.naoLidas ?? 0;
                    return (
                        <li key={o.id}>
                            <button
                                type="button"
                                ref={(el) => refDosItens?.(o.id, el)}
                                className="esc-perto-item"
                                data-lista={o.id}
                                data-selecionado={selecionado === o.id || undefined}
                                aria-keyshortcuts={o.atalho ? String(o.atalho) : undefined}
                                onClick={() => aoAtivar(o)}
                            >
                                <Icone tipo={o.tipo} />
                                <span className="esc-perto-nome">{o.rotulo}</span>
                                {novas > 0 ? (
                                    <span className="esc-perto-novo">
                                        novo<span className="visualmente-oculto">: {novas === 1 ? '1 mensagem nova' : `${novas} mensagens novas`}</span>
                                    </span>
                                ) : e?.estado ? (
                                    <span className="esc-estado">{e.estado}</span>
                                ) : o.atalho ? (
                                    <kbd aria-hidden="true">{o.atalho}</kbd>
                                ) : null}
                            </button>
                        </li>
                    );
                })}
            </ul>
            {objetos.length > QUANTOS && (
                <button type="button" className="esc-perto-todos" onClick={() => setTodos((v) => !v)} aria-expanded={todos}>
                    {todos ? 'Só os mais perto' : `Ver os ${objetos.length} pontos`}
                </button>
            )}
        </nav>
    );
}
