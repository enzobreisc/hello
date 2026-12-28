import { useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { useTablist } from './useTablist';

/** Uma aba do editor além do arquivo (em Assembly: "Passo a passo"). */
export interface AbaDoEditor {
    id: string;
    rotulo: string;
    conteudo: ReactNode;
    desabilitada?: boolean;
    /** Por que está desligada (vira o `title`). */
    dica?: string;
}

export const ABA_DO_ARQUIVO = 'arquivo';

interface Props {
    arquivo: string;
    abas: AbaDoEditor[];
    ativa: string;
    onEscolher: (id: string) => void;
    /** O código difere do inicial: "Voltar ao código inicial…" só vale então, e pede confirmação. */
    codigoMudou: boolean;
    onVoltar: () => void;
    /** O botão ▶ Executar (no desktop); no celular ele fica na barra fixa. */
    executar?: ReactNode;
}

/** A barra colada no editor: aba do arquivo, abas extras, "Voltar ao código inicial…" e o ▶ Executar. */
export default function BarraDoEditor({ arquivo, abas, ativa, onEscolher, codigoMudou, onVoltar, executar }: Props) {
    const [confirmando, setConfirmando] = useState(false);
    const botao = useRef<HTMLButtonElement>(null);
    const todas = [{ id: ABA_DO_ARQUIVO, rotulo: arquivo, desabilitada: false, dica: undefined as string | undefined }, ...abas];
    const teclado = useTablist(
        todas.filter((a) => !a.desabilitada).map((a) => a.id),
        ativa,
        onEscolher,
        'aba-editor',
    );

    const fechar = () => {
        setConfirmando(false);
        botao.current?.focus();
    };

    return (
        <div className="casca-barra-editor">
            <div className="casca-abas" role="tablist" aria-label="Arquivos do editor" onKeyDown={teclado}>
                {todas.map((a) => (
                    <button
                        key={a.id}
                        type="button"
                        role="tab"
                        id={`aba-editor-${a.id}`}
                        aria-selected={ativa === a.id}
                        aria-controls={`casca-editor-${a.id}`}
                        tabIndex={ativa === a.id ? 0 : -1}
                        disabled={a.desabilitada}
                        title={a.desabilitada ? a.dica : undefined}
                        onClick={() => onEscolher(a.id)}
                    >
                        {a.rotulo}
                    </button>
                ))}
            </div>
            <div className="casca-barra-acoes">
                <div className="casca-volta">
                    <button
                        ref={botao}
                        type="button"
                        className="casca-botao-sutil"
                        onClick={() => setConfirmando(true)}
                        disabled={!codigoMudou}
                        aria-expanded={confirmando}
                        aria-controls={confirmando ? 'casca-confirma-volta' : undefined}
                    >
                        Voltar ao código inicial…
                    </button>
                    {confirmando && (
                        <div
                            id="casca-confirma-volta"
                            className="casca-confirma"
                            role="group"
                            aria-label="Confirmar a volta ao código inicial"
                            onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                    e.stopPropagation();
                                    fechar();
                                }
                            }}
                        >
                            <p>Isto apaga o que você escreveu nesta tarefa e traz o código inicial de volta. Apagar?</p>
                            <div className="casca-confirma-botoes">
                                <button
                                    type="button"
                                    className="casca-botao-sutil casca-perigo"
                                    onClick={() => {
                                        onVoltar();
                                        fechar();
                                    }}
                                >
                                    Apagar e voltar
                                </button>
                                <button type="button" className="casca-botao-sutil" onClick={fechar} autoFocus>
                                    Cancelar
                                </button>
                            </div>
                        </div>
                    )}
                </div>
                {executar}
            </div>
        </div>
    );
}
