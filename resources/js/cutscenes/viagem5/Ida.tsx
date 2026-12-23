import { useRef } from 'react';

import { cam } from '../comum/camera';
import CenaDeIda, { type Legenda } from '../comum/CenaDeIda';
import { entre, escrever, type Passo, type RoteiroDaIda } from '../comum/ida';
import Coworking2015 from '../viagem4/Coworking2015';
import Escritorio2026, { COR_AGENTE } from './Escritorio2026';
import { Plano } from './telas';

/**
 * Ida da viagem 5 (2015 -> 2026), linha do tempo de 34 s (dura 11.3 s com RITMO_DA_IDA). Roteiro visual:
 * 0-3,5    fim de tarde no coworking; a câmera entra no monitor.
 * 3,5-9,5  o editor começa a completar as linhas: primeiro uma, depois blocos inteiros.
 * 9,5-15,5 o código vira conversa; as palavras viram tokens e enchem a janela de contexto.
 * 15,5-25  a tarefa se divide entre quatro agentes; um anda em círculos, o revisor segura,
 *          todos ficam verdes.
 * 25-34    a câmera sai do monitor do escritório de 2026: 17h20, login parou.
 */
const D = 34;
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const GROTESK = '"Space Grotesk", system-ui, sans-serif';
const ID = 'translate(0px, 0px) scale(1)';
const p = (passos: Passo[]) => passos;

const DIGITADO = 'function saudar(nome) {';
const SUGESTOES: Array<{ t: number; linhas: string[] }> = [
    { t: 5.4, linhas: ['  return `hello, ${nome}`;', '}'] },
    { t: 6.6, linhas: ['', 'function contar(lista) {', '  return lista.length;', '}'] },
    { t: 7.8, linhas: ['', 'export function main() {', '  const nomes = ["Bia", "Leo"];', '  nomes.forEach((n) => saudar(n));', '}'] },
];
const TOKENS = ['pron', 'to', ':', ' hello', ',', ' world', '.', ' quer', ' que', ' eu', ' expl', 'ique', '?'];
const CORES_TOKEN = ['#B79CFF', '#6AA8FF', '#5CD68A', '#FFB23E', '#FF8A7A'];

const AGENTES_FROTA = [
    { nome: 'Agente 1', ramo: 'fix/login', x: 140, y: 120 },
    { nome: 'Agente 2', ramo: 'test/login', x: 900, y: 120 },
    { nome: 'Agente 3', ramo: 'docs/incidente', x: 140, y: 470 },
    { nome: 'Agente 4', ramo: 'review/login', x: 900, y: 470 },
];

export default function Ida({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const digitado = useRef<SVGTextElement>(null);
    const fala = useRef<SVGTextElement>(null);
    const contexto = useRef<SVGTextElement>(null);
    const estados = useRef<Array<SVGTextElement | null>>([]);

    let linhaAtual = 1;
    const linhasSugeridas = SUGESTOES.map((s) => {
        const inicio = linhaAtual;
        linhaAtual += s.linhas.length;
        return { ...s, inicio };
    });

    const criarRoteiro = (legenda: Legenda): RoteiroDaIda => ({
        duracao: D,
        marcos: [1.5, 8.4, 14.4, 20, 24.6, D],
        deixas: [
            [3.2, 'whoosh'],
            [3.8, 'digita'],
            [4.4, 'digita'],
            [6.2, 'clique'],
            [7.4, 'clique'],
            [8.6, 'clique'],
            [10.2, 'notificacao'],
            [11.2, 'notificacao'],
            [17, 'bip'],
            [19.2, 'tremor'],
            [23.6, 'acorde'],
            [25.4, 'whoosh'],
        ],
        trilhas: [
            { sel: '[data-t="cw-cam"]', passos: p([[0, { transform: ID }], [1.2, { transform: ID }], [3.6, { transform: cam(640, 360, 2.46) }]]) },
            { sel: '[data-t="cw"]', passos: p([[3.4, { opacity: 1 }], [3.9, { opacity: 0 }]]) },
            // editor
            { sel: '[data-t="editor"]', passos: p([[3.4, { opacity: 0 }], [3.9, { opacity: 1 }], [9.4, { opacity: 1 }], [10, { opacity: 0 }]]) },
            ...linhasSugeridas.flatMap((s, i) => [
                { sel: `[data-t="fantasma-${i}"]`, passos: p([[s.t - 0.01, { opacity: 0 }], [s.t + 0.2, { opacity: 1 }], [s.t + 0.8, { opacity: 1 }], [s.t + 0.85, { opacity: 0 }]]) },
                { sel: `[data-t="aceito-${i}"]`, passos: p([[s.t + 0.8, { opacity: 0 }], [s.t + 0.85, { opacity: 1 }]]) },
            ]),
            { sel: '[data-t="tab"]', passos: p([[6.1, { opacity: 0 }], [6.2, { opacity: 1 }], [6.6, { opacity: 0 }], [7.3, { opacity: 0 }], [7.4, { opacity: 1 }], [7.8, { opacity: 0 }], [8.5, { opacity: 0 }], [8.6, { opacity: 1 }], [9.0, { opacity: 0 }]]) },
            // conversa e tokens
            { sel: '[data-t="conversa"]', passos: p([[9.6, { opacity: 0 }], [10.1, { opacity: 1 }], [15.2, { opacity: 1 }], [15.9, { opacity: 0 }]]) },
            { sel: '[data-t="balao-voce"]', passos: p([[10, { opacity: 0, transform: 'translateY(20px)' }], [10.4, { opacity: 1, transform: 'translateY(0px)' }]]) },
            { sel: '[data-t="balao-agente"]', passos: p([[11, { opacity: 0, transform: 'translateY(20px)' }], [11.4, { opacity: 1, transform: 'translateY(0px)' }]]) },
            { sel: '[data-t="fala"]', passos: p([[12.6, { opacity: 1 }], [12.9, { opacity: 0 }]]) },
            ...TOKENS.map((_, i) => ({
                sel: `[data-t="token-${i}"]`,
                passos: p([
                    [12.5, { opacity: 0, transform: 'translate(0px, 0px)' }],
                    [12.8, { opacity: 1, transform: 'translate(0px, 0px)' }],
                    [13.2 + i * 0.12, { opacity: 1, transform: 'translate(0px, 0px)' }],
                    [14.0 + i * 0.12, { opacity: 0, transform: `translate(${640 - (141 + i * 74)}px, 206px) scale(0.4)` }],
                ]),
            })),
            { sel: '[data-t="medidor"]', passos: p([[13.2, { transform: 'scaleX(0)' }], [15.4, { transform: 'scaleX(1)' }]]) },
            // frota de agentes
            { sel: '[data-t="frota"]', passos: p([[15.4, { opacity: 0 }], [16.2, { opacity: 1 }], [25, { opacity: 1 }], [25.8, { opacity: 0 }]]) },
            { sel: '[data-t="pedido"]', passos: p([[15.6, { transform: 'scale(0.6)', opacity: 0 }], [16.4, { transform: 'scale(1)', opacity: 1 }]]) },
            ...AGENTES_FROTA.map((_, i) => ({
                sel: `[data-t="agente-${i}"]`,
                passos: p([
                    [16.2 + i * 0.25, { opacity: 0, transform: 'scale(0.7)' }],
                    [16.8 + i * 0.25, { opacity: 1, transform: 'scale(1)' }],
                ]),
            })),
            ...AGENTES_FROTA.map((_, i) => ({
                sel: `[data-t="linha-${i}"]`,
                passos: p([[16.6 + i * 0.25, { strokeDashoffset: 1 }], [17.4 + i * 0.25, { strokeDashoffset: 0 }]]),
            })),
            ...AGENTES_FROTA.map((_, i) => ({
                sel: `[data-t="ponto-${i}"]`,
                passos: p(
                    i === 1
                        ? [
                              [17, { fill: COR_AGENTE.ocioso }],
                              [17.2, { fill: COR_AGENTE.trabalhando }],
                              [19, { fill: COR_AGENTE.trabalhando }],
                              [19.2, { fill: COR_AGENTE.problema }],
                              [21.2, { fill: COR_AGENTE.problema }],
                              [21.4, { fill: COR_AGENTE.trabalhando }],
                              [22.6, { fill: COR_AGENTE.trabalhando }],
                              [22.8, { fill: COR_AGENTE.revisao }],
                              [23.6, { fill: COR_AGENTE.revisao }],
                              [23.8, { fill: COR_AGENTE.aprovado }],
                          ]
                        : [
                              [17, { fill: COR_AGENTE.ocioso }],
                              [17.2 + i * 0.2, { fill: COR_AGENTE.trabalhando }],
                              [21.6 + i * 0.3, { fill: COR_AGENTE.trabalhando }],
                              [21.8 + i * 0.3, { fill: COR_AGENTE.revisao }],
                              [23.4 + i * 0.1, { fill: COR_AGENTE.revisao }],
                              [23.6 + i * 0.1, { fill: COR_AGENTE.aprovado }],
                          ],
                ),
            })),
            { sel: '[data-t="circulos"]', passos: p([[19.1, { opacity: 0 }], [19.3, { opacity: 1 }], [21.1, { opacity: 1 }], [21.3, { opacity: 0 }]]) },
            { sel: '[data-t="giro"]', passos: p([[19.2, { transform: 'rotate(0deg)' }], [21.2, { transform: 'rotate(720deg)' }]]) },
            ...AGENTES_FROTA.map((_, i) => ({
                sel: `[data-t="msg-${i}"]`,
                passos: p([
                    [17.6 + i * 0.4, { offsetDistance: '0%', opacity: 0 }],
                    [17.7 + i * 0.4, { offsetDistance: '0%', opacity: 1 }],
                    [19.0 + i * 0.4, { offsetDistance: '100%', opacity: 1 }],
                    [19.1 + i * 0.4, { offsetDistance: '100%', opacity: 0 }],
                    [21.6 + i * 0.3, { offsetDistance: '100%', opacity: 0 }],
                    [21.7 + i * 0.3, { offsetDistance: '100%', opacity: 1 }],
                    [22.9 + i * 0.3, { offsetDistance: '0%', opacity: 1 }],
                    [23.0 + i * 0.3, { offsetDistance: '0%', opacity: 0 }],
                ]),
            })),
            { sel: '[data-t="selo"]', passos: p([[23.8, { opacity: 0, transform: 'scale(1.6)' }], [24.2, { opacity: 1, transform: 'scale(1)' }]]) },
            // 2026
            { sel: '[data-t="esc"]', passos: p([[25.2, { opacity: 0 }], [26, { opacity: 1 }]]) },
            { sel: '[data-t="esc-cam"]', passos: p([[25.2, { transform: cam(640, 360, 1.83) }], [30.6, { transform: ID }]]) },
        ],
        quadro(s) {
            const ano = s < 3.5 ? 2015 : s < 26 ? 2015 + Math.min(11, Math.floor(entre(s, 3.5, 25.5) * 11.999)) : 2026;
            const md = s >= 15.5;
            const frase =
                s < 3.5
                    ? 'Fim de tarde. O teste confirma: hello, 2.'
                    : s < 9.6
                      ? 'O editor começa a completar a linha. Depois, o bloco.'
                      : s < 15.5
                        ? 'O código vira conversa, e a conversa vira tokens.'
                        : s < 25.2
                          ? 'Quatro agentes, quatro partes que não se atropelam.'
                          : 'Você digita menos, lê mais e decide o que fica.';
            legenda.mostrar(ano, md ? '.md' : '.js', md ? '#B79CFF' : '#FFD84A', frase);
            escrever(digitado.current, DIGITADO.slice(0, Math.floor(entre(s, 3.8, 5.2) * DIGITADO.length)));
            const F = 'pronto: hello, world. quer que eu explique?';
            escrever(fala.current, F.slice(0, Math.floor(entre(s, 11.4, 12.4) * F.length)));
            escrever(contexto.current, `janela de contexto: ${Math.round(entre(s, 13.2, 15.4) * 200)} mil tokens`);
            const situacao = (i: number) =>
                s < 17.2 ? 'ocioso' : i === 1 && s >= 19.2 && s < 21.4 ? 'Em círculos' : s >= 23.6 ? 'Aprovado' : s >= 21.8 ? 'Pronto para revisão' : 'Trabalhando';
            estados.current.forEach((el, i) => escrever(el, situacao(i)));
        },
    });

    return (
        <CenaDeIda
            rotulo="Viagem no tempo de 2015 a 2026: do editor que completa linhas aos agentes de IA"
            reduzir={reduzir}
            onIdaFim={onIdaFim}
            criarRoteiro={criarRoteiro}
            inicio={{ ano: 2015, ext: '.js', cor: '#FFD84A' }}
        >
            {/* 2026 por baixo */}
            <g data-t="esc" opacity={0}>
                <g data-t="esc-cam">
                    <Escritorio2026
                        helloFala={false}
                        minutos={17 * 60 + 20}
                        luz="led"
                        reuniao="parou"
                        agentes={['ocioso', 'ocioso', 'ocioso', 'ocioso']}
                        monitor={<Plano />}
                    />
                </g>
            </g>

            {/* 2015: coworking no fim de tarde */}
            <g data-t="cw">
                <g data-t="cw-cam">
                    <Coworking2015 helloFala={false} tela="contador" quadro="resolvido" fimDeTarde />
                </g>
            </g>

            {/* editor que completa sozinho */}
            <g data-t="editor" opacity={0}>
                <rect width={1280} height={800} fill="#23272F" />
                <rect x={0} y={48} width={1280} height={40} fill="#1B1E25" />
                <rect x={40} y={48} width={150} height={40} fill="#23272F" />
                <rect x={40} y={48} width={150} height={2} fill="#FFD84A" />
                <text x={60} y={74} fontFamily={MONO} fontSize={16} fill="#E6E8EF">
                    hello.js
                </text>
                <g fontFamily={MONO} fontSize={24}>
                    <text x={60} y={136} fill="#868D9B">
                        1
                    </text>
                    <text ref={digitado} x={110} y={136} fill="#D79BEA" style={{ whiteSpace: 'pre' }} />
                    {linhasSugeridas.map((s, i) => (
                        <g key={i}>
                            {s.linhas.map((_, j) => (
                                <text key={j} x={60} y={136 + (s.inicio + j) * 36} fill="#868D9B" opacity={0} data-t={`aceito-${i}`}>
                                    {s.inicio + j + 1}
                                </text>
                            ))}
                            <g data-t={`fantasma-${i}`} opacity={0}>
                                {s.linhas.map((l, j) => (
                                    <text key={j} x={110} y={136 + (s.inicio + j) * 36} fill="#5B6270" fontStyle="italic" style={{ whiteSpace: 'pre' }}>
                                        {l}
                                    </text>
                                ))}
                            </g>
                            <g data-t={`aceito-${i}`} opacity={0}>
                                {s.linhas.map((l, j) => (
                                    <text key={j} x={110} y={136 + (s.inicio + j) * 36} fill={/function|return|const|export/.test(l) ? '#D79BEA' : '#A5D67B'} style={{ whiteSpace: 'pre' }}>
                                        {l}
                                    </text>
                                ))}
                            </g>
                        </g>
                    ))}
                </g>
                <g data-t="tab" opacity={0}>
                    <rect x={1010} y={560} width={150} height={70} rx={10} fill="#FFD84A" />
                    <text x={1085} y={606} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={30} fill="#16191F">
                        Tab
                    </text>
                </g>
            </g>

            {/* conversa e tokens */}
            <g data-t="conversa" opacity={0}>
                <rect width={1280} height={800} fill="#14161D" />
                <g data-t="balao-voce" opacity={0}>
                    <rect x={640} y={90} width={560} height={70} rx={14} fill="#2A2D39" />
                    <text x={666} y={134} fontFamily={MONO} fontSize={24} fill="#E6E8EF">
                        escreva um hello, world
                    </text>
                </g>
                <g data-t="balao-agente" opacity={0}>
                    <rect x={80} y={190} width={1040} height={80} rx={14} fill="#1C1F28" stroke="#B79CFF" strokeWidth={2} />
                    <text ref={fala} data-t="fala" x={106} y={240} fontFamily={MONO} fontSize={26} fill="#B79CFF" style={{ whiteSpace: 'pre' }} />
                </g>
                {TOKENS.map((t, i) => (
                    <g key={i} data-t={`token-${i}`} opacity={0} style={{ transformOrigin: `${141 + i * 74}px 231px` }}>
                        <rect x={106 + i * 74} y={210} width={70} height={42} rx={8} fill={CORES_TOKEN[i % CORES_TOKEN.length]} opacity={0.9} />
                        <text x={141 + i * 74} y={238} textAnchor="middle" fontFamily={MONO} fontSize={17} fill="#101218" style={{ whiteSpace: 'pre' }}>
                            {t.trim() || '·'}
                        </text>
                    </g>
                ))}
                <rect x={240} y={420} width={800} height={34} rx={17} fill="#1C1F28" stroke="#343846" strokeWidth={2} />
                <rect data-t="medidor" x={244} y={424} width={792} height={26} rx={13} fill="#B79CFF" style={{ transformOrigin: '244px 437px' }} />
                <text ref={contexto} x={640} y={500} textAnchor="middle" fontFamily={MONO} fontSize={22} fill="#E6E8EF" />
                <text x={640} y={540} textAnchor="middle" fontFamily={GROTESK} fontSize={18} fill="#B9BCC8">
                    memória: 200 mil tokens. impressionante, né?
                </text>
            </g>

            {/* frota de agentes */}
            <g data-t="frota" opacity={0}>
                <rect width={1280} height={800} fill="#14161D" />
                {AGENTES_FROTA.map((a, i) => {
                    const d = `M640 330L${a.x + 120} ${a.y + 60}`;
                    return (
                        <g key={a.nome}>
                            <path data-t={`linha-${i}`} d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={1} stroke="#343846" strokeWidth={4} />
                            <circle data-t={`msg-${i}`} r={8} fill="#FFB23E" opacity={0} style={{ offsetPath: `path("${d}")`, offsetRotate: '0deg' }} />
                        </g>
                    );
                })}
                <g data-t="pedido" opacity={0} style={{ transformOrigin: '640px 330px' }}>
                    <rect x={500} y={286} width={280} height={88} rx={10} fill="#1C1F28" stroke="#FFB23E" strokeWidth={3} />
                    <text x={640} y={322} textAnchor="middle" fontFamily={MONO} fontSize={18} fill="#B9BCC8">
                        # pedido
                    </text>
                    <text x={640} y={352} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={22} fill="#F2F0E8">
                        login parou
                    </text>
                </g>
                {AGENTES_FROTA.map((a, i) => (
                    <g key={a.nome} data-t={`agente-${i}`} opacity={0} style={{ transformOrigin: `${a.x + 120}px ${a.y + 60}px` }}>
                        <rect x={a.x} y={a.y} width={240} height={120} rx={10} fill="#1C1F28" stroke="#343846" strokeWidth={2} />
                        <circle data-t={`ponto-${i}`} cx={a.x + 24} cy={a.y + 30} r={9} fill={COR_AGENTE.ocioso} />
                        <text x={a.x + 44} y={a.y + 37} fontFamily={GROTESK} fontWeight={700} fontSize={20} fill="#E6E8EF">
                            {a.nome}
                        </text>
                        <text x={a.x + 18} y={a.y + 70} fontFamily={MONO} fontSize={16} fill="#9AA0B0">
                            {a.ramo}
                        </text>
                        <text
                            ref={(el) => {
                                estados.current[i] = el;
                            }}
                            x={a.x + 18}
                            y={a.y + 100}
                            fontFamily={GROTESK}
                            fontSize={17}
                            fill="#E6E8EF"
                        />
                    </g>
                ))}
                <g data-t="circulos" opacity={0}>
                    <g data-t="giro" style={{ transformOrigin: '1180px 150px' }}>
                        <path d="M1180 126a24 24 0 1 1 -22 14" fill="none" stroke="#FF8A7A" strokeWidth={5} />
                        <path d="M1150 132l8 10 10 -8" fill="none" stroke="#FF8A7A" strokeWidth={5} />
                    </g>
                </g>
                <g data-t="selo" opacity={0} style={{ transformOrigin: '640px 470px' }}>
                    <rect x={520} y={446} width={240} height={50} rx={25} fill="#1D3B2C" stroke="#5CD68A" strokeWidth={2} />
                    <text x={640} y={479} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={20} fill="#5CD68A">
                        OK · revisado
                    </text>
                </g>
            </g>
        </CenaDeIda>
    );
}
