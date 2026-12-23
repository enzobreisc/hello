import { useRef } from 'react';

import { cam } from '../comum/camera';
import CenaDeIda, { type Legenda } from '../comum/CenaDeIda';
import { entre, escrever, type Passo, type RoteiroDaIda } from '../comum/ida';
import Loja2005 from '../viagem3/Loja2005';
import Coworking2015 from './Coworking2015';

/**
 * Ida da viagem 4 (2005 -> 2015), linha do tempo de 32 s (dura 10.7 s com RITMO_DA_IDA). Roteiro visual:
 * 0-4     Dia dos Namorados na loja; a câmera entra na tela plana.
 * 4-10    as linhas da tabela se soltam e viram cartões de um mural de rede social.
 * 10-16   o mural encolhe para dentro de um celular de tela de vidro; toques e avisos.
 * 16-21,5 um navegador abre e as abas se multiplicam até vinte.
 * 21,5-27 a busca dispara a cada letra; o debounce cancela tudo e manda uma busca só.
 * 27-32   a câmera sai do monitor do coworking de 2015.
 */
const D = 32;
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const GROTESK = '"Space Grotesk", system-ui, sans-serif';
const ID = 'translate(0px, 0px) scale(1)';

const CARTOES = [
    ['Bia', 'deixou um recado: "chegou a panela?"', '#F28E8E'],
    ['Marlene', 'entrou na comunidade Panelas de Pressão', '#7CCB8A'],
    ['Gustavo', 'mudou o status: "estudando JavaScript"', '#6AA8FF'],
    ['Leo', 'marcou você em 3 fotos', '#B79CFF'],
    ['Bia', 'compartilhou um vídeo de gato', '#F28E8E'],
    ['Rubão', 'NO AR! site novo no ar!', '#F2A65A'],
    ['Kelly', 'curtiu a sua foto', '#E57AC0'],
    ['Marlene', 'loja agora tem aplicativo', '#7CCB8A'],
];
const LETRAS = 'panela';

const p = (passos: Passo[]) => passos;

export default function Ida({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const busca = useRef<SVGTextElement>(null);
    const contador = useRef<SVGTextElement>(null);

    const criarRoteiro = (legenda: Legenda): RoteiroDaIda => ({
        duracao: D,
        marcos: [1.5, 7.5, 13.6, 19.8, 26.2, D],
        deixas: [
            [3.2, 'whoosh'],
            [12, 'clique'],
            [13.2, 'clique'],
            [14.4, 'notificacao'],
            [16.4, 'gaveta'],
            ...LETRAS.split('').map((_, i) => [22.2 + i * 0.45, 'digita'] as [number, 'digita']),
            [25.6, 'bip'],
            [27, 'whoosh'],
        ],
        trilhas: [
            // loja: câmera entra na tela plana
            { sel: '[data-t="loja-cam"]', passos: p([[0, { transform: ID }], [1.4, { transform: ID }], [4, { transform: cam(640, 360, 3.9) }]]) },
            { sel: '[data-t="loja"]', passos: p([[3.8, { opacity: 1 }], [4.4, { opacity: 0 }]]) },
            // mural
            { sel: '[data-t="mural"]', passos: p([[3.8, { opacity: 0 }], [4.4, { opacity: 1 }], [15.6, { opacity: 1 }], [16.6, { opacity: 0 }]]) },
            { sel: '[data-t="mural-fundo"]', passos: p([[4.2, { fill: '#0C0F14' }], [6, { fill: '#E9EEF5' }], [10, { fill: '#E9EEF5' }], [11.2, { fill: '#16191F' }]]) },
            ...CARTOES.map((_, i) => ({
                sel: `[data-t="cartao-${i}"]`,
                passos: p([
                    [4.4 + i * 0.12, { transform: 'translate(0px, 0px) scaleX(1.6)', rx: '0px', fill: '#1B1E25' }],
                    [5.8 + i * 0.12, { transform: 'translate(0px, 0px) scaleX(1)', rx: '14px', fill: '#FFFFFF' }],
                ]),
            })),
            { sel: '[data-t="cartao-texto"]', passos: p([[5.6, { opacity: 0 }], [6.4, { opacity: 1 }]]) },
            {
                sel: '[data-t="coluna"]',
                passos: p([
                    [6.4, { transform: 'translate(0px, 0px) scale(1)' }],
                    [10, { transform: 'translate(0px, -380px) scale(1)' }],
                    [12, { transform: 'translate(424px, 66px) scale(0.42)' }],
                    [15.4, { transform: 'translate(424px, -30px) scale(0.42)' }],
                ]),
            },
            { sel: '[data-t="celular"]', passos: p([[10.4, { opacity: 0, transform: 'scale(1.6)' }], [12, { opacity: 1, transform: 'scale(1)' }]]) },
            ...[12, 13.2, 14.4].map((t, i) => ({
                sel: `[data-t="toque-${i}"]`,
                passos: p([
                    [t - 0.05, { opacity: 0, transform: 'scale(0.2)' }],
                    [t, { opacity: 0.9, transform: 'scale(0.3)' }],
                    [t + 0.7, { opacity: 0, transform: 'scale(1.6)' }],
                ]),
            })),
            ...[0, 1, 2].map((i) => ({
                sel: `[data-t="aviso-${i}"]`,
                passos: p([
                    [12.4 + i * 0.9, { opacity: 0, transform: 'scale(0)' }],
                    [12.7 + i * 0.9, { opacity: 1, transform: 'scale(1.25)' }],
                    [12.9 + i * 0.9, { opacity: 1, transform: 'scale(1)' }],
                ]),
            })),
            // navegador e as vinte abas
            {
                sel: '[data-t="nav"]',
                passos: p([
                    [15.8, { opacity: 0, transform: 'translateY(40px) scale(0.92)' }],
                    [16.8, { opacity: 1, transform: 'translateY(0px) scale(1)' }],
                    [26.8, { opacity: 1, transform: 'translateY(0px) scale(1)' }],
                    [27.6, { opacity: 0, transform: 'translateY(0px) scale(1)' }],
                ]),
            },
            ...Array.from({ length: 20 }).map((_, i) => ({
                sel: `[data-t="aba-${i}"]`,
                passos: p([
                    [16.8 + i * 0.2, { opacity: 0, transform: 'translateY(10px)' }],
                    [17.0 + i * 0.2, { opacity: 1, transform: 'translateY(0px)' }],
                ]),
            })),
            // busca com debounce
            { sel: '[data-t="pagina"]', passos: p([[21, { opacity: 0 }], [21.6, { opacity: 1 }]]) },
            ...LETRAS.split('').map((_, i) => ({
                sel: `[data-t="req-${i}"]`,
                passos: p(
                    i < 5
                        ? [
                              [22.2 + i * 0.45, { opacity: 0, transform: 'translateX(0px)' }],
                              [22.3 + i * 0.45, { opacity: 1, transform: 'translateX(0px)' }],
                              [22.9 + i * 0.45, { opacity: 1, transform: 'translateX(120px)' }],
                              [23.4 + i * 0.45, { opacity: 0, transform: 'translateX(140px)' }],
                          ]
                        : [
                              [25.4, { opacity: 0, transform: 'translateX(0px)' }],
                              [25.5, { opacity: 1, transform: 'translateX(0px)' }],
                              [26.4, { opacity: 1, transform: 'translateX(560px)' }],
                          ],
                ),
            })),
            ...LETRAS.split('')
                .slice(0, 5)
                .map((_, i) => ({
                    sel: `[data-t="x-${i}"]`,
                    passos: p([
                        [22.8 + i * 0.45, { opacity: 0 }],
                        [22.9 + i * 0.45, { opacity: 1 }],
                        [23.6 + i * 0.45, { opacity: 0 }],
                    ]),
                })),
            { sel: '[data-t="codigo"]', passos: p([[24.4, { opacity: 0, transform: 'translateY(16px)' }], [25, { opacity: 1, transform: 'translateY(0px)' }]]) },
            { sel: '[data-t="servidor"]', passos: p([[26.3, { fill: '#9AA3AE' }], [26.5, { fill: '#5CD68A' }]]) },
            // coworking
            { sel: '[data-t="cw"]', passos: p([[26.8, { opacity: 0 }], [27.6, { opacity: 1 }]]) },
            { sel: '[data-t="cw-cam"]', passos: p([[26.8, { transform: cam(640, 360, 2.46) }], [31, { transform: ID }]]) },
        ],
        quadro(s) {
            const ano = s < 4 ? 2005 : s < 27 ? 2005 + Math.min(10, Math.floor(entre(s, 4, 26) * 10.999)) : 2015;
            const js = s >= 21.5;
            const frase =
                s < 4
                    ? 'Dia dos Namorados, domingo. A última panela sai em nota dupla.'
                    : s < 10.4
                      ? 'A loja vira página, e a página vira rede.'
                      : s < 16
                        ? 'O celular de teclinha vira tela de vidro.'
                        : s < 21.5
                          ? 'Vinte abas abertas, e a resposta está em uma delas.'
                          : s < 27
                            ? 'Uma busca por letra? Melhor esperar a pessoa parar.'
                            : 'Vinte abas abertas, e a resposta está em uma delas.';
            legenda.mostrar(ano, js ? '.js' : '.sql', js ? '#FFD84A' : '#FF9A5C', frase);
            const n = s < 22.2 ? 0 : Math.min(LETRAS.length, Math.floor((s - 22.2) / 0.45) + 1);
            escrever(busca.current, LETRAS.slice(0, n) + (Math.floor(s * 2) % 2 ? '|' : ' '));
            escrever(contador.current, s < 26.4 ? (n < 6 ? `${n} buscas canceladas` : '5 canceladas, 1 enviada') : '1 busca, no fim. ok');
        },
    });

    return (
        <CenaDeIda
            rotulo="Viagem no tempo de 2005 a 2015: da loja virtual às redes sociais, ao celular e ao JavaScript"
            reduzir={reduzir}
            onIdaFim={onIdaFim}
            criarRoteiro={criarRoteiro}
            inicio={{ ano: 2005, ext: '.sql', cor: '#FF9A5C' }}
        >
            {/* 2015: coworking por baixo de tudo */}
            <g data-t="cw" opacity={0}>
                <g data-t="cw-cam">
                    <Coworking2015 helloFala={false} tela="abas" quadro="riscado" />
                </g>
            </g>

            {/* 2005: loja no Dia dos Namorados (12 de junho) */}
            <g data-t="loja">
                <g data-t="loja-cam">
                    <Loja2005 helloFala={false} tela="ok" quadro={false} namorados />
                </g>
            </g>

            {/* mural de rede social e o celular */}
            <g data-t="mural" opacity={0}>
                <rect data-t="mural-fundo" width={1280} height={800} fill="#0C0F14" />
                <g data-t="coluna" style={{ transformOrigin: '0px 0px' }}>
                    {CARTOES.map(([quem, oque, cor], i) => (
                        <g key={i}>
                            <rect data-t={`cartao-${i}`} x={330} y={80 + i * 118} width={620} height={100} fill="#1B1E25" style={{ transformOrigin: `640px ${130 + i * 118}px` }} />
                            <g data-t="cartao-texto" opacity={0}>
                                <circle cx={384} cy={130 + i * 118} r={28} fill={cor} />
                                <text x={430} y={122 + i * 118} fontFamily={GROTESK} fontWeight={700} fontSize={24} fill="#16191F">
                                    {quem}
                                </text>
                                <text x={430} y={152 + i * 118} fontFamily={GROTESK} fontSize={20} fill="#59606E">
                                    {oque}
                                </text>
                            </g>
                        </g>
                    ))}
                </g>
                <g data-t="celular" opacity={0} style={{ transformOrigin: '693px 330px' }}>
                    <path d="M-400 -400H1680V1200H-400zM566 96v452h254V96z" fill="#16191F" fillRule="evenodd" />
                    <path d="M562 54h262q30 0 30 30v500q0 30 -30 30H562q-30 0 -30 -30V84q0 -30 30 -30zM566 96v452h254V96z" fill="#101218" fillRule="evenodd" />
                    <rect x={658} y={70} width={70} height={8} rx={4} fill="#343846" />
                    <circle cx={693} cy={570} r={0} fill="#343846" />
                    {[0, 1, 2].map((i) => (
                        <circle key={i} data-t={`toque-${i}`} cx={640 + i * 50} cy={240 + i * 90} r={40} fill="none" stroke="#FFD84A" strokeWidth={6} opacity={0} style={{ transformOrigin: `${640 + i * 50}px ${240 + i * 90}px` }} />
                    ))}
                    {['3', '12', '99+'].map((t, i) => (
                        <g key={t} data-t={`aviso-${i}`} opacity={0} style={{ transformOrigin: `${830 + i * 4}px ${130 + i * 70}px` }}>
                            <circle cx={830 + i * 4} cy={130 + i * 70} r={26} fill="#D83A3A" />
                            <text x={830 + i * 4} y={138 + i * 70} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={20} fill="#FFFFFF">
                                {t}
                            </text>
                        </g>
                    ))}
                </g>
            </g>

            {/* navegador com vinte abas e a busca */}
            <g data-t="nav" opacity={0} style={{ transformOrigin: '640px 380px' }}>
                <rect width={1280} height={800} fill="#16191F" />
                <rect x={60} y={64} width={1160} height={612} fill="#F7F7F5" rx={10} />
                <rect x={60} y={64} width={1160} height={44} fill="#2C313B" rx={10} />
                <rect x={60} y={96} width={1160} height={12} fill="#2C313B" />
                {Array.from({ length: 20 }).map((_, i) => (
                    <g key={i} data-t={`aba-${i}`} opacity={0}>
                        <rect x={72 + i * 57} y={72} width={53} height={36} rx={6} fill={i === 19 ? '#F7F7F5' : '#3B414D'} />
                        <rect x={82 + i * 57} y={84} width={12} height={12} rx={2} fill={['#FFD84A', '#6FA3F5', '#F28E8E', '#5CD68A'][i % 4]} />
                        <rect x={98 + i * 57} y={87} width={20} height={6} rx={3} fill={i === 19 ? '#B9BECA' : '#868D9B'} />
                    </g>
                ))}
                <rect x={80} y={120} width={1120} height={36} rx={18} fill="#E3E3DF" />
                <text x={104} y={144} fontFamily={MONO} fontSize={17} fill="#59606E">
                    localhost:3000/busca
                </text>
                <g data-t="pagina" opacity={0}>
                    <text x={120} y={226} fontFamily={GROTESK} fontWeight={700} fontSize={34} fill="#16191F">
                        Loja da Marlene
                    </text>
                    <rect x={120} y={252} width={420} height={56} rx={8} fill="#FFFFFF" stroke="#59606E" strokeWidth={2} />
                    <text ref={busca} x={140} y={290} fontFamily={MONO} fontSize={26} fill="#16191F" style={{ whiteSpace: 'pre' }} />
                    <rect data-t="servidor" x={1040} y={240} width={96} height={80} rx={8} fill="#9AA3AE" />
                    {[0, 1, 2].map((i) => (
                        <rect key={i} x={1054} y={254 + i * 20} width={68} height={10} rx={2} fill="#2C313B" />
                    ))}
                    <text x={1088} y={346} textAnchor="middle" fontFamily={MONO} fontSize={15} fill="#59606E">
                        servidor
                    </text>
                    {LETRAS.split('').map((_, i) => (
                        <g key={i}>
                            <g data-t={`req-${i}`} opacity={0}>
                                <rect x={560} y={262 + (i % 3) * 14} width={28} height={10} rx={5} fill={i === 5 ? '#5CD68A' : '#FFD84A'} />
                            </g>
                            {i < 5 && (
                                <g data-t={`x-${i}`} opacity={0}>
                                    <path d={`M${688 + i * 6} ${258 + (i % 3) * 14}l16 16m0 -16l-16 16`} stroke="#D83A3A" strokeWidth={4} strokeLinecap="round" />
                                </g>
                            )}
                        </g>
                    ))}
                    <text ref={contador} x={560} y={360} fontFamily={MONO} fontSize={18} fill="#8C1D1D" />
                    <g data-t="codigo" opacity={0}>
                        <rect x={120} y={400} width={1040} height={220} rx={8} fill="#23272F" />
                        <text x={150} y={452} fontFamily={MONO} fontSize={24} fill="#8F98A8">
                            {'// espera a pessoa parar de digitar'}
                        </text>
                        <text x={150} y={500} fontFamily={MONO} fontSize={24} fill="#D79BEA">
                            const <tspan fill="#A5D67B">busca =</tspan> <tspan fill="#7FB8F5">debounce</tspan>
                            <tspan fill="#A5D67B">(</tspan>
                            <tspan fill="#7FB8F5">buscar</tspan>
                            <tspan fill="#A5D67B">, </tspan>
                            <tspan fill="#F2A65A">300</tspan>
                            <tspan fill="#A5D67B">);</tspan>
                        </text>
                        <text x={150} y={548} fontFamily={MONO} fontSize={24} fill="#A5D67B">
                            campo.<tspan fill="#7FB8F5">addEventListener</tspan>(<tspan fill="#A5D67B">'input'</tspan>, () =&gt; <tspan fill="#7FB8F5">busca</tspan>());
                        </text>
                        <text x={150} y={596} fontFamily={MONO} fontSize={18} fill="#FFD84A">
                            ES2015 · junho de 2015
                        </text>
                    </g>
                </g>
            </g>
        </CenaDeIda>
    );
}
