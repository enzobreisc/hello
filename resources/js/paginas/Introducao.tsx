import { Head, Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';

import CenaEsboco from '../entrada/CenaEsboco';
import Seta from '../entrada/Seta';
import { ARQUIVOS, type ArquivoDaEpoca } from '../entrada/arquivos';
import '../entrada/entrada.css';
import './introducao.css';

/** O monitor de bolso da época, no cartão. Decorativo. */
function Monitor({ cores }: { cores: ArquivoDaEpoca['monitor'] }) {
    return (
        <svg className="intro-arq-monitor" viewBox="0 0 88 74" aria-hidden="true">
            <rect x="4" y="2" width="76" height="52" rx="7" fill={cores.corpo} stroke="#101218" strokeWidth="4" />
            <rect x="12" y="10" width="60" height="36" rx="3" fill={cores.tela} />
            <rect x="18" y="17" width="26" height="4" fill={cores.linha} />
            <rect x="18" y="26" width="38" height="4" fill={cores.linha} />
            <rect x="18" y="35" width="20" height="4" fill={cores.linha} />
            <rect x="30" y="54" width="24" height="8" fill={cores.corpo} stroke="#101218" strokeWidth="3" />
            <rect x="18" y="62" width="48" height="8" rx="2" fill={cores.corpo} stroke="#101218" strokeWidth="3" />
        </svg>
    );
}

/** Um arquivo `hello.<ext>`: folha com canto dobrado no desktop, linha de 54 px no celular. */
function CartaoArquivo({ arquivo, n }: { arquivo: ArquivoDaEpoca; n: number }) {
    const estilo = {
        '--arq-fundo': arquivo.fundo,
        '--arq-borda': arquivo.borda,
        '--arq-faixa': arquivo.faixa,
        '--arq-numero': arquivo.numero,
        '--arq-nome': arquivo.nome,
        '--arq-ext': arquivo.extensao,
    } as CSSProperties;
    return (
        <li className="intro-arq" style={estilo}>
            <svg className="intro-arq-forma" viewBox="0 0 176 242" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 4H134L172 42V238H4z" fill={arquivo.fundo} stroke={arquivo.borda} strokeWidth="4" strokeLinejoin="round" />
                <path d="M134 4V42H172z" fill="#000" fillOpacity=".3" stroke="#101218" strokeWidth="4" strokeLinejoin="round" />
                <path d="M4 188H172V238H4z" fill={arquivo.faixa} stroke="#101218" strokeWidth="4" strokeLinejoin="round" />
            </svg>
            <span className="intro-arq-n mono">
                {n}
                <span className="intro-arq-de">/6</span>
            </span>
            <Monitor cores={arquivo.monitor} />
            <span className="intro-arq-nome mono">
                hello<span>.{arquivo.ext}</span>
            </span>
            <span className="intro-arq-info">
                <span className="intro-arq-ano mono">{arquivo.ano}</span>
                <span className="intro-arq-lang">{arquivo.linguagem}</span>
            </span>
        </li>
    );
}

/**
 * A cena introdutória: a primeira tela do jogo, antes da escolha do modo. Fica fora do contexto das telas de
 * época (sem Layout, sem mesa, sem ano de fase) e não pede sessão nem toca som: a marca, a promessa, os seis
 * arquivos (um por época) e o "Continuar".
 */
export default function Introducao() {
    return (
        <main className="entrada introducao">
            <Head title="Introdução" />
            <div className="intro-palco">
                <div className="intro-texto">
                    <h1 className="intro-logo">
                        hello<span>.*</span>
                    </h1>
                    <p className="intro-frase">cinco tarefas, seis épocas</p>
                    <p className="intro-sub">Um jogo sobre a vida de dev. Um PC, um dev e quarenta anos de programação, de 1985 a 2026.</p>
                    <Link href="/modo" className="entrada-btn intro-continuar">
                        Continuar
                        <Seta cor="#101218" tamanho={22} />
                    </Link>
                </div>
                <CenaEsboco className="intro-cena" />
                <h2 className="intro-legenda mono">seis arquivos, um por época</h2>
                <ol className="intro-arquivos" aria-label="Os seis arquivos">
                    {ARQUIVOS.map((a, i) => (
                        <CartaoArquivo key={a.ext} arquivo={a} n={i + 1} />
                    ))}
                </ol>
                <div className="intro-trilha mono" aria-hidden="true">
                    <span>1985</span>
                    <span className="intro-trilha-linha" />
                    <span>2026</span>
                </div>
            </div>
            <div className="intro-faixa" aria-hidden="true">
                {ARQUIVOS.map((a) => (
                    <i key={a.ext} style={{ background: a.faixa }} />
                ))}
            </div>
        </main>
    );
}
