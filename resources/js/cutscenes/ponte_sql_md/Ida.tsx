import { useRef } from 'react';

import { cam } from '../comum/camera';
import CenaDeIda, { type Legenda } from '../comum/CenaDeIda';
import Estrada from '../comum/Estrada';
import { entre, escrever, type Passo, type RoteiroDaIda } from '../comum/ida';
import Tapume from '../comum/Tapume';
import Loja2005 from '../viagem3/Loja2005';
import Escritorio2026 from '../viagem5/Escritorio2026';
import { Conversa } from '../viagem5/telas';

/**
 * Ida da ponte 2 (2005 -> 2026), linha do tempo de 32 s (dura 10.7 s com RITMO_DA_IDA). Roteiro visual:
 * 0-4      a loja depois do Dia dos Namorados; a câmera entra na tela plana.
 * 4-8      a tela do banco: "memória: 512 mega".
 * 8-12     a tela vira estrada; os anos de 2006 a 2014 passam na beira.
 * 12-17    o tapume de 2015: um J pintado, "versão 2, em breve" e o bilhete "volto já".
 *          Hello pula.
 * 17-20    os anos correm até 2025.
 * 20-26    a memória vira contexto: 512 mega riscado, duzentos mil tokens, e as
 *          palavras viram fichas que enchem a janela.
 * 26-32    a câmera sai do monitor do escritório de 2026: 17h40, login parou.
 */
const D = 32;
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const COURIER = '"Courier New", monospace';
const ID = 'translate(0px, 0px) scale(1)';
const p = (passos: Passo[]) => passos;

const TOKENS = ['pron', 'to', ':', ' hello', ',', ' world', '.', ' quer', ' que', ' eu', ' expl', 'ique', '?'];
const CORES_TOKEN = ['#B79CFF', '#6AA8FF', '#5CD68A', '#FFB23E', '#FF8A7A'];
const ANOS = [2007, 2009, 2011, 2013, 2017, 2019, 2021, 2023, 2025];

export default function Ida({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const tokens = useRef<SVGTextElement>(null);

    const criarRoteiro = (legenda: Legenda): RoteiroDaIda => ({
        duracao: D,
        marcos: [1.5, 6, 10.4, 13.4, 18.8, 24.4, D],
        deixas: [
            [3.6, 'whoosh'],
            [4.4, 'impressora'],
            [7.8, 'whoosh'],
            [13, 'objeto'],
            [14.6, 'clique'],
            [20.6, 'bip'],
            [21.6, 'tremor'],
            [22.6, 'notificacao'],
            [24.8, 'acorde'],
            [26.2, 'whoosh'],
            [29.4, 'notificacao'],
        ],
        trilhas: [
            // loja: câmera entra na tela plana
            { sel: '[data-t="loja-cam"]', passos: p([[0, { transform: ID }], [1.2, { transform: ID }], [4, { transform: cam(640, 360, 3.9) }]]) },
            { sel: '[data-t="loja"]', passos: p([[3.7, { opacity: 1 }], [4.2, { opacity: 0 }]]) },
            // tela do banco
            { sel: '[data-t="banco"]', passos: p([[3.7, { opacity: 0 }], [4.2, { opacity: 1 }], [7.6, { opacity: 1 }], [8.3, { opacity: 0 }]]) },
            { sel: '[data-t="banco-zoom"]', passos: p([[6.8, { transform: 'scale(1)' }], [8.3, { transform: 'scale(3)' }]]) },
            // estrada
            { sel: '[data-t="estrada"]', passos: p([[7.8, { opacity: 0 }], [8.5, { opacity: 1 }], [19.8, { opacity: 1 }], [20.5, { opacity: 0 }]]) },
            ...ANOS.map((_, i) => {
                const t = i < 4 ? 8.6 + i * 0.85 : 17 + (i - 4) * 0.55;
                return {
                    sel: `[data-t="ano-${i}"]`,
                    passos: p([
                        [t, { opacity: 0, transform: 'translate(0px, 0px) scale(0.3)' }],
                        [t + 0.3, { opacity: 1, transform: 'translate(0px, 0px) scale(0.5)' }],
                        [t + 1.2, { opacity: 0, transform: `translate(${i % 2 ? 560 : -560}px, 260px) scale(1.6)` }],
                    ]),
                };
            }),
            {
                sel: '[data-t="tapume"]',
                passos: p([
                    [12, { opacity: 0, transform: 'translate(520px, -40px) scale(0.35)' }],
                    [13, { opacity: 1, transform: 'translate(0px, 0px) scale(1)' }],
                    [15.8, { opacity: 1, transform: 'translate(-60px, 10px) scale(1.06)' }],
                    [16.8, { opacity: 0, transform: 'translate(-1100px, 80px) scale(1.5)' }],
                ]),
            },
            { sel: '[data-t="pc"]', passos: p([[8.2, { opacity: 0 }], [9, { opacity: 1 }], [19.6, { opacity: 1 }], [20.2, { opacity: 0 }]]) },
            {
                sel: '[data-t="pc-pulo"]',
                passos: p([
                    [14.4, { transform: 'translate(0px, 0px) rotate(0deg)' }],
                    [15.1, { transform: 'translate(0px, -330px) rotate(-8deg)' }],
                    [15.6, { transform: 'translate(0px, -350px) rotate(4deg)' }],
                    [16.3, { transform: 'translate(0px, 0px) rotate(0deg)' }],
                ]),
            },
            // memória vira contexto
            { sel: '[data-t="ctx"]', passos: p([[20, { opacity: 0 }], [20.6, { opacity: 1 }], [25.6, { opacity: 1 }], [26.3, { opacity: 0 }]]) },
            { sel: '[data-t="risco"]', passos: p([[21.4, { strokeDashoffset: 1 }], [21.9, { strokeDashoffset: 0 }]]) },
            { sel: '[data-t="tokens-total"]', passos: p([[21.8, { opacity: 0, transform: 'translateY(30px)' }], [22.3, { opacity: 1, transform: 'translateY(0px)' }]]) },
            { sel: '[data-t="converter"]', passos: p([[23.2, { opacity: 0 }], [23.6, { opacity: 1 }]]) },
            ...TOKENS.map((_, i) => ({
                sel: `[data-t="token-${i}"]`,
                passos: p([
                    [22.4 + i * 0.1, { opacity: 0, transform: 'translate(0px, 0px)' }],
                    [22.7 + i * 0.1, { opacity: 1, transform: 'translate(0px, 0px)' }],
                    [24 + i * 0.1, { opacity: 1, transform: 'translate(0px, 0px)' }],
                    [24.7 + i * 0.1, { opacity: 0, transform: `translate(${640 - (141 + i * 74)}px, 150px) scale(0.4)` }],
                ]),
            })),
            { sel: '[data-t="medidor"]', passos: p([[24, { transform: 'scaleX(0)' }], [25.6, { transform: 'scaleX(0.04)' }]]) },
            // 2026
            { sel: '[data-t="esc"]', passos: p([[25.9, { opacity: 0 }], [26.6, { opacity: 1 }]]) },
            { sel: '[data-t="esc-cam"]', passos: p([[25.9, { transform: cam(640, 400, 1.9) }], [31, { transform: ID }]]) },
        ],
        quadro(s) {
            let ano: number;
            if (s < 8.6) ano = 2005;
            else if (s < 12) ano = 2006 + Math.min(8, Math.floor(entre(s, 8.6, 12) * 9));
            else if (s < 16.8) ano = 2015;
            else if (s < 20.3) ano = 2016 + Math.min(9, Math.floor(entre(s, 16.8, 20.3) * 10));
            else ano = 2026;
            const obra = s >= 12 && s < 16.8;
            const md = s >= 20.3;
            legenda.mostrar(ano, md ? '.md' : obra ? '.js' : '.sql', md ? '#B79CFF' : obra ? '#7E8794' : '#FF9A5C', frase(s));
            escrever(tokens.current, `${Math.round(entre(s, 22, 24.6) * 200000).toLocaleString('pt-BR')} tokens`);
        },
    });

    return (
        <CenaDeIda
            rotulo="Viagem no tempo de 2005 a 2026, passando por cima do tapume de 2015 com o bilhete volto já"
            reduzir={reduzir}
            onIdaFim={onIdaFim}
            criarRoteiro={criarRoteiro}
            inicio={{ ano: 2005, ext: '.sql', cor: '#FF9A5C' }}
        >
            {/* 2026 por baixo */}
            <g data-t="esc" opacity={0}>
                <g data-t="esc-cam">
                    <Escritorio2026
                        helloFala={false}
                        minutos={17 * 60 + 40}
                        luz="led"
                        reuniao="parou"
                        agentes={['ocioso', 'ocioso', 'ocioso', 'ocioso']}
                        monitor={<Conversa />}
                    />
                </g>
            </g>

            {/* 2005: a loja depois do Dia dos Namorados */}
            <g data-t="loja">
                <g data-t="loja-cam">
                    <Loja2005 helloFala={false} tela="ok" quadro={false} namorados />
                </g>
            </g>

            {/* a tela do banco em tela cheia */}
            <g data-t="banco" opacity={0}>
                <g data-t="banco-zoom" style={{ transformOrigin: '640px 368px' }}>
                    <rect width={1280} height={800} fill="#0C0F14" />
                    <rect width={1280} height={40} fill="#2D6CA2" />
                    <text x={160} y={220} fontFamily={COURIER} fontSize={44} fill="#5CD68A">
                        20 pagamentos, 1 baixa. OK
                    </text>
                    <text x={160} y={330} fontFamily={COURIER} fontSize={60} fontWeight={700} fill="#FF9A5C">
                        memória: 512 mega
                    </text>
                    <text x={160} y={430} fontFamily={COURIER} fontSize={36} fill="#B9BCC8">
                        próximo salto: 21 anos
                    </text>
                    <rect x={636} y={364} width={8} height={8} fill="#FF9A5C" />
                </g>
            </g>

            {/* estrada com o tapume de 2015 */}
            <g data-t="estrada" opacity={0}>
                <Estrada ceu="#2A2140" />
                {ANOS.map((a, i) => (
                    <text
                        key={a}
                        data-t={`ano-${i}`}
                        x={640}
                        y={330}
                        textAnchor="middle"
                        fontFamily={MONO}
                        fontWeight={600}
                        fontSize={120}
                        fill="#343846"
                        opacity={0}
                        style={{ transformOrigin: '640px 330px' }}
                    >
                        {a}
                    </text>
                ))}
                <g data-t="tapume" opacity={0} style={{ transformOrigin: '640px 330px' }}>
                    <Tapume x={360} y={220} letra="J" cor="#FFD84A" ano={2015} bilhete="volto já" />
                </g>
                {/* Hello, agora de tela plana, pulando */}
                <g data-t="pc" opacity={0}>
                    <g data-t="pc-pulo" style={{ transformOrigin: '640px 700px' }}>
                        <ellipse cx={640} cy={704} rx={100} ry={12} fill="#000000" opacity={0.4} />
                        <rect x={540} y={520} width={200} height={136} rx={6} fill="#2B2E36" />
                        <rect x={552} y={532} width={176} height={112} rx={2} fill="#0C0F14" />
                        <text x={640} y={598} textAnchor="middle" fontFamily={COURIER} fontSize={30} fontWeight={700} fill="#FF9A5C">
                            hello
                        </text>
                        <rect x={630} y={656} width={20} height={30} fill="#3A3D45" />
                        <rect x={590} y={684} width={100} height={10} rx={4} fill="#3A3D45" />
                    </g>
                </g>
            </g>

            {/* contexto */}
            <g data-t="ctx" opacity={0}>
                <rect width={1280} height={800} fill="#101218" />
                <text x={640} y={170} textAnchor="middle" fontFamily={COURIER} fontSize={64} fontWeight={700} fill="#FF9A5C">
                    512 mega
                </text>
                <path data-t="risco" d="M420 150L860 150" pathLength={1} strokeDasharray="1" strokeDashoffset={1} stroke="#FF8A7A" strokeWidth={8} strokeLinecap="round" />
                <g data-t="tokens-total" opacity={0}>
                    <text ref={tokens} x={640} y={270} textAnchor="middle" fontFamily={MONO} fontSize={72} fontWeight={700} fill="#B79CFF">
                        0 tokens
                    </text>
                </g>
                <text data-t="converter" x={640} y={330} textAnchor="middle" fontFamily={MONO} fontSize={26} fill="#B9BCC8" opacity={0}>
                    não sei converter, mas parece mais
                </text>
                {TOKENS.map((t, i) => (
                    <g key={i} data-t={`token-${i}`} opacity={0} style={{ transformOrigin: `${141 + i * 74 + 34}px 430px` }}>
                        <rect x={141 + i * 74} y={410} width={68} height={40} rx={8} fill={CORES_TOKEN[i % CORES_TOKEN.length]} opacity={0.9} />
                        <text x={141 + i * 74 + 34} y={437} textAnchor="middle" fontFamily={MONO} fontSize={17} fill="#101218" style={{ whiteSpace: 'pre' }}>
                            {t}
                        </text>
                    </g>
                ))}
                <rect x={240} y={570} width={800} height={26} rx={13} fill="#2A2D39" />
                <rect data-t="medidor" x={240} y={570} width={800} height={26} rx={13} fill="#B79CFF" style={{ transformOrigin: '240px 583px', transform: 'scaleX(0)' }} />
                <text x={640} y={630} textAnchor="middle" fontFamily={MONO} fontSize={20} fill="#7E8794">
                    janela de contexto
                </text>
            </g>
        </CenaDeIda>
    );
}

function frase(s: number): string {
    if (s < 4) return '13 de junho de 2005. O Dia dos Namorados passou.';
    if (s < 8.4) return 'O próximo salto é de vinte e um anos.';
    if (s < 12) return 'Os anos passam na beira da estrada.';
    if (s < 16.8) return '2015: o JavaScript está em obras. No tapume, um bilhete: volto já.';
    if (s < 20.3) return 'Hello pula a época inteira.';
    if (s < 26) return 'A memória agora se mede em tokens.';
    return 'Dezembro de 2026. Sexta, 17h40. O login parou.';
}
