/**
 * Retrato de personagem para a caixa de fala. Gerado por parâmetros:
 * aparência (personagens.ts) × pose (emocoes.ts) × cor do roteiro.
 * O Hello é o PC da época, com o rosto na tela. Pessoas reais não têm
 * retrato: para elas existe CartaoMidia.
 */
import { useId, useState, type CSSProperties } from 'react';

import './retrato.css';
import { CONTORNO, SUPERFICIE, corValida, escurecer, hash, misturar } from './cores';
import { poseDe, type Emocao, ehEmocao } from './emocoes';
import { AcessoriosCorpo, AcessoriosRosto, Nariz, Pelos } from './partes/Acessorios';
import Bracos, { gestoAtras } from './partes/Bracos';
import { CabeloFrente, CabeloTras } from './partes/Cabelo';
import Extras, { type PontosExtras } from './partes/Extras';
import Hello from './partes/Hello';
import Roupa, { Pescoco, RoupaTras } from './partes/Roupa';
import Rosto, { type GeometriaRosto, type PaletaRosto } from './partes/Rosto';
import { ID_HELLO, aparenciaDe, type Aparencia } from './personagens';

export interface RetratoProps {
    personagemId: string;
    nome: string;
    cor: string; // #RRGGBB do personagem
    emocao: string; // uma das poses de docs/dialogos/README.md
    falando: boolean;
    tamanho?: number; // px, padrão 128
    /** 'moldura' (padrão): o quadrado com fundo e aro. 'cena': só a pessoa, recortada na base, para ficar no cenário. */
    enquadramento?: 'moldura' | 'cena';
    /** Para onde as pupilas vão, por cima da pose: a pessoa olha para quem fala. */
    olhar?: 'esquerda' | 'direita' | 'frente';
}

/** A pose da emoção, com o olhar virado para um lado (mantém o vertical da pose). */
function poseOlhando(emocao: string, olhar?: RetratoProps['olhar']) {
    const pose = poseDe(emocao);
    if (!olhar || olhar === 'frente') return pose;
    return { ...pose, olhar: [olhar === 'direita' ? 3 : -3, pose.olhar[1]] as [number, number] };
}

const ROTULO: Record<Emocao, string> = {
    neutro: 'neutro',
    alegre: 'alegre',
    animado: 'animado',
    curioso: 'curioso',
    preocupado: 'preocupado',
    irritado: 'irritado',
    orgulhoso: 'orgulhoso',
    nostalgico: 'nostálgico',
    surpreso: 'surpreso',
    serio: 'sério',
    brincalhao: 'brincalhão',
    cansado: 'cansado',
    envergonhado: 'envergonhado',
    triste: 'triste',
    aliviado: 'aliviado',
    pensativo: 'pensativo',
    desconfiado: 'desconfiado',
    panico: 'em pânico',
    empolgado: 'empolgado',
    debochado: 'debochado',
    sincero: 'sincero',
    constrangido: 'constrangido',
    sonolento: 'sonolento',
};

const GEO_PESSOA: GeometriaRosto = { olhoE: [50, 52], olhoD: [70, 52], boca: [60, 68], sobrancelhaY: 43 };

const PONTOS_PESSOA: PontosExtras = {
    olhoE: [50, 52],
    olhoD: [70, 52],
    boca: [60, 68],
    testa: [60, 34],
    tempora: [88, 40],
    canto: [96, 16],
    larguraCabeca: 26,
};

const PONTOS_HELLO: PontosExtras = {
    olhoE: [48, 44],
    olhoD: [72, 44],
    boca: [60, 57],
    testa: [60, 28],
    tempora: [104, 30],
    canto: [100, 10],
    larguraCabeca: 46,
};

function Cabeca({ ap, pele }: { ap: Aparencia; pele: string }) {
    const c = { fill: pele, stroke: CONTORNO, strokeWidth: 1.4 };
    switch (ap.rosto) {
        case 'redondo':
            return <ellipse cx="60" cy="51" rx="26" ry="25.5" {...c} />;
        case 'quadrado':
            return <rect x="35" y="24" width="50" height="53" rx="17" {...c} />;
        case 'longo':
            return <ellipse cx="60" cy="50" rx="23" ry="28" {...c} />;
        default:
            return <ellipse cx="60" cy="50" rx="24.5" ry="27" {...c} />;
    }
}

function Pessoa({ ap, cor, emocao, falando, ids, olhar }: { ap: Aparencia; cor: string; emocao: string; falando: boolean; ids: { torso: string }; olhar?: RetratoProps['olhar'] }) {
    const pose = poseOlhando(emocao, olhar);
    const pele = pose.tom === 'corado' ? misturar(ap.pele, '#E0413A', 0.22) : pose.tom === 'palido' ? misturar(ap.pele, '#D8E8EC', 0.35) : ap.pele;
    const sombra = escurecer(ap.pele, 0.22);
    const manga = escurecer(cor, 0.08);
    const paleta: PaletaRosto = {
        traco: '#1B1512',
        branco: '#FFFFFF',
        bocaInterna: '#5A1E22',
        lingua: '#E46B6B',
        brilho: '#FFFFFF',
        sobrancelha: ap.cabelo.estilo === 'calvo_lados' ? ap.cabelo.cor : escurecer(ap.cabelo.cor, 0.15),
        estrela: '#FFD84A',
        pele,
        esclera: '#FFFFFF',
    };
    const corpo: CSSProperties = { transform: `translate(0px, ${pose.corpoDy}px)` };
    const cabeca: CSSProperties = {
        transform: `translate(0px, ${pose.cabeca.dy + pose.corpoDy}px) rotate(${pose.cabeca.inclina}deg)`,
        transformOrigin: '60px 78px',
    };
    const atras = gestoAtras(pose.gesto);
    const bracos = (
        <g className="ret-corpo" style={corpo}>
            <Bracos gesto={pose.gesto} manga={manga} pele={pele} />
        </g>
    );
    return (
        <>
            <g className="ret-cabeca" style={cabeca}>
                <CabeloTras ap={ap} />
            </g>
            <g className="ret-corpo" style={corpo}>
                <RoupaTras ap={ap} cor={cor} />
                <Pescoco ap={ap} sombra={sombra} />
                <Roupa ap={ap} cor={cor} clipId={ids.torso} />
                <AcessoriosCorpo ap={ap} />
            </g>
            {atras && bracos}
            <g className="ret-cabeca" style={cabeca}>
                <circle cx="35" cy="55" r="5.5" fill={pele} stroke={CONTORNO} strokeWidth="1.4" />
                <circle cx="85" cy="55" r="5.5" fill={pele} stroke={CONTORNO} strokeWidth="1.4" />
                <Cabeca ap={ap} pele={pele} />
                {ap.idade === 'maduro' && (
                    <path d="M40 54l-3 -1.4M40 57l-3 1M80 54l3 -1.4M80 57l3 1" stroke={sombra} strokeWidth="1" strokeLinecap="round" />
                )}
                <Nariz ap={ap} sombra={sombra} />
                <Pelos ap={ap} />
                <Rosto pose={pose} paleta={paleta} geo={GEO_PESSOA} falando={falando} />
                <CabeloFrente ap={ap} />
                <AcessoriosRosto ap={ap} />
                <Extras extras={pose.extras} pontos={PONTOS_PESSOA} />
            </g>
            {!atras && bracos}
        </>
    );
}

function HelloRetrato({ cor, emocao, falando, ids, olhar }: { cor: string; emocao: string; falando: boolean; ids: { tela: string }; olhar?: RetratoProps['olhar'] }) {
    const pose = poseOlhando(emocao, olhar);
    const corpo: CSSProperties = {
        transform: `translate(0px, ${pose.cabeca.dy + pose.corpoDy}px) rotate(${pose.cabeca.inclina * 0.6}deg)`,
        transformOrigin: '60px 112px',
    };
    return (
        <g className="ret-cabeca" style={corpo}>
            <Hello pose={pose} cor={cor} falando={falando} clipId={ids.tela} />
            <Extras extras={pose.extras} pontos={PONTOS_HELLO} />
        </g>
    );
}

/** Narração não tem rosto: mostra o símbolo do jogo (arquivo de papel com o h). */
function Narracao() {
    return (
        <g transform="translate(30 22) scale(0.6)" stroke={CONTORNO} strokeWidth="2">
            <path d="M10 4H70L90 24V96H10Z" fill="#F2F0E8" />
            <path d="M70 4V24H90Z" fill="#A9A79F" />
            <path d="M32 26V74M32 50Q36 42 46 42Q58 42 58 54V74" fill="none" stroke="#101218" strokeWidth="8" strokeLinecap="round" />
        </g>
    );
}

export default function Retrato({ personagemId, nome, cor, emocao, falando, tamanho = 128, enquadramento = 'moldura', olhar }: RetratoProps) {
    const base = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const ids = { moldura: `${base}-moldura`, torso: `${base}-torso`, tela: `${base}-tela` };
    const corOk = corValida(cor);
    const pose = poseDe(emocao);

    // Troca de pose reinicia a animação de corpo: alterna entre duas cópias do keyframe.
    const [emocaoAnterior, setEmocaoAnterior] = useState(emocao);
    const [paridade, setParidade] = useState(0);
    if (emocaoAnterior !== emocao) {
        setEmocaoAnterior(emocao);
        setParidade((p) => 1 - p);
    }

    const emCena = enquadramento === 'cena';
    const rotulo = ehEmocao(emocao) ? ROTULO[emocao] : ROTULO.neutro;
    const estilo = { '--ret-pisca-atraso': `${-(hash(personagemId) % 4000)}ms` } as CSSProperties;
    const classes = ['retrato', falando ? 'ret-falando' : '', `ret-emocao-${ehEmocao(emocao) ? emocao : 'neutro'}`].filter(Boolean).join(' ');

    let conteudo;
    if (personagemId === ID_HELLO) {
        conteudo = <HelloRetrato cor={corOk} emocao={emocao} falando={falando} ids={ids} olhar={olhar} />;
    } else if (personagemId === 'narracao') {
        conteudo = <Narracao />;
    } else {
        conteudo = <Pessoa ap={aparenciaDe(personagemId)} cor={corOk} emocao={emocao} falando={falando} ids={ids} olhar={olhar} />;
    }

    return (
        <svg
            className={classes}
            style={estilo}
            role="img"
            aria-label={`${nome}, ${rotulo}${falando ? ', falando' : ''}`}
            width={tamanho}
            height={tamanho}
            viewBox="0 0 120 120"
            data-personagem={personagemId}
            data-emocao={rotulo}
            data-enquadramento={enquadramento}
            overflow={emCena ? 'visible' : undefined}
        >
            <clipPath id={ids.moldura}>
                {/* no cenário só a base corta (o busto some atrás da mesa); o alto fica livre para gestos e extras */}
                {emCena ? <rect x="-20" y="-20" width="160" height="140" /> : <rect width="120" height="120" rx="12" />}
            </clipPath>
            <g clipPath={`url(#${ids.moldura})`}>
                {emCena ? null : <rect width="120" height="120" fill={SUPERFICIE} />}
                {emCena ? null : <circle cx="60" cy="60" r="50" fill={corOk} opacity="0.2" />}
                <g className={`ret-mov ret-mov-${pose.movimento}-${paridade}`}>
                    <g className="ret-respira">{conteudo}</g>
                </g>
            </g>
            {emCena ? null : (
                <rect x="0.75" y="0.75" width="118.5" height="118.5" rx="11.5" fill="none" stroke={corOk} strokeOpacity="0.55" strokeWidth="1.5" />
            )}
        </svg>
    );
}
