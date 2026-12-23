/**
 * O celular de plantão de 2005 (desenho inventado: aparelho de barra com teclado numérico e tela azul-clara).
 * Fica na mesa; quando chega torpedo, a tela acende e ele vibra (com movimento reduzido, só acende).
 * Clicar abre o aparelho em tamanho de leitura.
 */
import { useEffect, useRef, useState } from 'react';

import type { MensagemDeTarefa } from '../tipos';
import { apelido, ehDoJogador } from './conversa';
import { textoPuro } from './texto';

interface NaMesaProps {
    naoLidos: number;
    chegando: boolean;
    reduzirMovimento: boolean;
    onAbrir(origem: HTMLElement): void;
}

/** O aparelho deitado na mesa: é um botão. */
export function CelularNaMesa({ naoLidos, chegando, reduzirMovimento, onAbrir }: NaMesaProps) {
    const efeito = chegando ? (reduzirMovimento ? ' c5-celular--acende' : ' c5-celular--vibra') : '';
    return (
        <button
            type="button"
            className={`c5-celular${naoLidos ? ' c5-celular--aceso' : ''}${efeito}`}
            onClick={(e) => onAbrir(e.currentTarget)}
            aria-label={naoLidos ? `Celular: ${naoLidos === 1 ? '1 torpedo novo' : `${naoLidos} torpedos novos`}` : 'Celular'}
        >
            <svg viewBox="0 0 60 120" aria-hidden="true">
                <rect x="2" y="2" width="56" height="116" rx="12" fill="#4A4E57" stroke="#16202B" strokeWidth="2" />
                <rect x="8" y="8" width="44" height="3" rx="1.5" fill="#2A2C33" />
                <rect x="9" y="16" width="42" height="36" rx="3" fill={naoLidos ? '#9FD8FF' : '#2A3A44'} />
                {naoLidos > 0 && (
                    <>
                        <rect x="16" y="24" width="20" height="14" fill="#FFFFFF" stroke="#16202B" />
                        <path d="M16 24l10 7 10-7" fill="none" stroke="#16202B" />
                        <text x="44" y="37" textAnchor="middle" fontFamily="Tahoma, Verdana, sans-serif" fontSize="11" fontWeight="700" fill="#16202B">
                            {naoLidos}
                        </text>
                    </>
                )}
                <rect x="14" y="58" width="32" height="8" rx="4" fill="#5B606B" />
                {Array.from({ length: 12 }, (_, i) => (
                    <rect key={i} x={12 + (i % 3) * 13} y={72 + Math.floor(i / 3) * 10} width="10" height="6" rx="2" fill="#D7DAE0" />
                ))}
            </svg>
            {naoLidos > 0 && <span className="c5-celular__aviso" aria-hidden="true">{naoLidos === 1 ? '1 torpedo' : `${naoLidos} torpedos`}</span>}
        </button>
    );
}

interface AbertoProps {
    torpedos: MensagemDeTarefa[];
    lidas: ReadonlySet<string>;
    nomeDoJogador: string;
    onAbrir(id: string): void;
    onFechar(): void;
}

/** O aparelho aberto, em tamanho de leitura: um torpedo por vez, do mais novo ao mais antigo. */
export function CelularAberto({ torpedos, lidas, nomeDoJogador, onAbrir, onFechar }: AbertoProps) {
    const fechar = useRef<HTMLButtonElement>(null);
    const ordem = [...torpedos].reverse();
    const primeiroNaoLido = ordem.findIndex((m) => !ehDoJogador(m) && !lidas.has(m.id));
    const [i, setI] = useState(primeiroNaoLido >= 0 ? primeiroNaoLido : 0);
    const atual = ordem[i];

    useEffect(() => {
        fechar.current?.focus();
    }, []);

    useEffect(() => {
        if (atual && !ehDoJogador(atual) && !lidas.has(atual.id)) {
            onAbrir(atual.id);
        }
        // Abrir só quando o torpedo mostrado muda.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [atual?.id]);

    return (
        <div
            className="c5-celular-aberto"
            role="dialog"
            aria-modal="true"
            aria-label="Celular: torpedos"
            onKeyDown={(e) => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    onFechar();
                }
            }}
        >
            <div className="c5-celular-aberto__aparelho">
                <div className="c5-celular-aberto__alto" aria-hidden="true" />
                <div className="c5-celular-aberto__tela">
                    <div className="c5-celular-aberto__barra" aria-hidden="true">
                        <span>
                            <i />
                            <i />
                            <i />
                            <i />
                        </span>
                        <span>{atual?.hora ?? ''}</span>
                    </div>
                    {atual ? (
                        <>
                            <p className="c5-celular-aberto__de">
                                {ehDoJogador(atual) ? `Para: ${nomeDoJogador}` : `Torpedo de ${apelido(atual.de.nome)}`}
                            </p>
                            <p className="c5-celular-aberto__texto">{textoPuro(atual.corpo)}</p>
                            <p className="c5-celular-aberto__conta">
                                {i + 1} de {ordem.length}
                            </p>
                        </>
                    ) : (
                        <p className="c5-celular-aberto__texto">Nenhum torpedo.</p>
                    )}
                </div>
                <div className="c5-celular-aberto__teclas">
                    <button type="button" className="c5-tecla" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>
                        Mais novo
                    </button>
                    <button
                        type="button"
                        className="c5-tecla"
                        onClick={() => setI((x) => Math.min(ordem.length - 1, x + 1))}
                        disabled={i >= ordem.length - 1}
                    >
                        Mais antigo
                    </button>
                    <button ref={fechar} type="button" className="c5-tecla c5-tecla--fechar" onClick={onFechar}>
                        Fechar
                    </button>
                </div>
            </div>
        </div>
    );
}
