import { useRef } from 'react';

import './ida.css';

import { cam } from '../comum/camera';
import CenaDeIda, { type Legenda } from '../comum/CenaDeIda';
import { entre, escrever, type RoteiroDaIda } from '../comum/ida';
import Agencia2000 from './Agencia2000';
import Loja2005 from './Loja2005';

/**
 * Ida da viagem 3 (2000 -> 2005), linha do tempo de 32 s (dura 10.7 s com RITMO_DA_IDA). Roteiro visual:
 * 0-4,5  a agência de noite; a câmera entra no CRT.
 * 4,5-10 o discador de 2000: "Discando...", o aperto de mão do modem desenhado
 *        como uma onda, e o contador de pulsos.
 * 10-17  a onda vira um cano largo (banda larga) e os anos passam correndo dentro dele.
 * 17-26  os pacotes caem em três tabelas (clientes, pedidos, itens), as chaves se ligam
 *        e a consulta se escreve sozinha.
 * 26-32  a câmera sai da tela plana da loja de 2005; o celular vibra em cima da mesa.
 */
const D = 32;
const TAHOMA = 'Tahoma, Verdana, Arial, sans-serif';
const COURIER = '"Courier New", monospace';
const ID = 'translate(0px, 0px) scale(1)';

const ONDA = (() => {
    let d = "M312 420";
    for (let x = 312; x <= 968; x += 4) {
        const k = (x - 312) / 656;
        const f = 0.02 + k * 0.09;
        const a = 46 * Math.sin(k * Math.PI) + 8;
        const y = 420 + a * Math.sin(x * f) * Math.cos(x * 0.013);
        d += ` L${x} ${y.toFixed(1)}`;
    }
    return d;
})();

const CONSULTA = 'SELECT c.nome, i.produto, i.preco\n  FROM clientes c\n  JOIN pedidos p ON p.cliente_id = c.id\n  JOIN itens i ON i.pedido_id = p.id;';

const TABELAS = [
    {
        nome: 'clientes',
        x: 70,
        y: 96,
        colunas: ['id', 'nome', 'cidade'],
        linhas: [
            ['1', 'Ana Souza', 'Recife'],
            ['2', 'João Lima', 'BH'],
            ['3', 'Rita Alves', 'POA'],
        ],
    },
    {
        nome: 'pedidos',
        x: 490,
        y: 150,
        colunas: ['id', 'cliente_id', 'data'],
        linhas: [
            ['101', '1', '03/11/05'],
            ['102', '3', '07/11/05'],
            ['103', '2', '08/11/05'],
        ],
    },
    {
        nome: 'itens',
        x: 910,
        y: 96,
        colunas: ['pedido_id', 'produto', 'preco'],
        linhas: [
            ['101', 'panela 5L', '89.90'],
            ['102', 'frigideira', '45.00'],
            ['103', 'pressão', '129.90'],
        ],
    },
];

export default function Ida({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const status = useRef<SVGTextElement>(null);
    const pulsos = useRef<SVGTextElement>(null);
    const consulta = useRef<SVGTextElement>(null);
    const resultado = useRef<SVGTextElement>(null);

    const criarRoteiro = (legenda: Legenda): RoteiroDaIda => ({
        duracao: D,
        marcos: [1.5, 7.6, 14, 23.5, D],
        deixas: [
            [4.9, 'modem'],
            [9.8, 'whoosh'],
            [17.2, 'bip'],
            [18.4, 'bip'],
            [19.6, 'bip'],
            [26, 'whoosh'],
            [29.2, 'vibra'],
        ],
        trilhas: [
            // agência: câmera entra no CRT, depois some
            {
                sel: '[data-t="ag-cam"]',
                passos: [
                    [0, { transform: ID }],
                    [1.6, { transform: ID }],
                    [4.6, { transform: cam(640, 360, 4.2) }],
                ],
            },
            { sel: '[data-t="ag"]', passos: [[4.4, { opacity: 1 }], [4.9, { opacity: 0 }]] },
            // discador
            {
                sel: '[data-t="disc"]',
                passos: [
                    [4.4, { opacity: 0, transform: 'scale(1.06)' }],
                    [4.9, { opacity: 1, transform: 'scale(1)' }],
                    [9.4, { opacity: 1, transform: 'scale(1)' }],
                    [10.4, { opacity: 0, transform: 'scale(1.02)' }],
                ],
            },
            { sel: '[data-t="janela"]', passos: [[9.2, { transform: 'scaleY(1)', opacity: 1 }], [10, { transform: 'scaleY(0.02)', opacity: 0 }]] },
            { sel: '[data-t="onda"]', passos: [[5.6, { strokeDashoffset: 1 }], [9.0, { strokeDashoffset: 0 }]] },
            { sel: '[data-t="onda-g"]', passos: [[9.4, { opacity: 1 }], [10.6, { opacity: 0 }]] },
            // cano da banda larga
            {
                sel: '[data-t="cano"]',
                passos: [
                    [9.4, { opacity: 0 }],
                    [10.2, { opacity: 1 }],
                    [16.6, { opacity: 1 }],
                    [17.6, { opacity: 0 }],
                ],
            },
            {
                sel: '[data-t="tubo"]',
                passos: [
                    [9.6, { transform: 'scaleY(0.04)' }],
                    [11, { transform: 'scaleY(1)' }],
                    [16.2, { transform: 'scaleY(1)' }],
                    [17.4, { transform: 'scaleY(2.6)' }],
                ],
            },
            ...[0, 1, 2, 3].map((i) => ({
                sel: `[data-t="ano-${i}"]`,
                passos: [
                    [10.6 + i * 1.5, { transform: 'translateX(1500px)', opacity: 0 }],
                    [11.2 + i * 1.5, { transform: 'translateX(900px)', opacity: 1 }],
                    [12.6 + i * 1.5, { transform: 'translateX(-200px)', opacity: 1 }],
                    [13.0 + i * 1.5, { transform: 'translateX(-500px)', opacity: 0 }],
                ] as RoteiroDaIda['trilhas'][number]['passos'],
            })),
            // tabelas
            { sel: '[data-t="tab"]', passos: [[16.8, { opacity: 0 }], [17.6, { opacity: 1 }], [26.4, { opacity: 1 }], [27.6, { opacity: 0 }]] },
            ...TABELAS.map((_, i) => ({
                sel: `[data-t="tabela-${i}"]`,
                passos: [
                    [17 + i * 1.2, { transform: 'translateY(-60px) scale(0.85)', opacity: 0 }],
                    [17.9 + i * 1.2, { transform: 'translateY(0px) scale(1)', opacity: 1 }],
                ] as RoteiroDaIda['trilhas'][number]['passos'],
            })),
            ...TABELAS.flatMap((t, i) =>
                t.linhas.map((_, j) => ({
                    sel: `[data-t="linha-${i}-${j}"]`,
                    passos: [
                        [18.6 + i * 1.2 + j * 0.35, { opacity: 0, transform: 'translateX(-24px)' }],
                        [19.0 + i * 1.2 + j * 0.35, { opacity: 1, transform: 'translateX(0px)' }],
                    ] as RoteiroDaIda['trilhas'][number]['passos'],
                })),
            ),
            { sel: '[data-t="fk-0"]', passos: [[21.4, { strokeDashoffset: 1 }], [22.6, { strokeDashoffset: 0 }]] },
            { sel: '[data-t="fk-1"]', passos: [[22.4, { strokeDashoffset: 1 }], [23.6, { strokeDashoffset: 0 }]] },
            { sel: '[data-t="consulta"]', passos: [[21.8, { opacity: 0, transform: 'translateY(30px)' }], [22.6, { opacity: 1, transform: 'translateY(0px)' }]] },
            // loja de 2005: a câmera sai da tela plana
            { sel: '[data-t="loja"]', passos: [[25.8, { opacity: 0 }], [26.6, { opacity: 1 }]] },
            {
                sel: '[data-t="loja-cam"]',
                passos: [
                    [25.8, { transform: cam(640, 360, 3.9) }],
                    [30.6, { transform: ID }],
                ],
            },
        ],
        quadro(s) {
            // faixa: ano, extensão e frase
            const ano = s < 10 ? 2000 : s < 25 ? 2000 + Math.min(5, Math.floor(entre(s, 10, 24.5) * 5.999)) : 2005;
            const sql = s >= 17;
            const frase =
                s < 4.5
                    ? 'Fim de 2000. A agência fecha para o recesso.'
                    : s < 10
                      ? 'Depois da meia-noite, a internet custa um pulso só.'
                      : s < 17
                        ? 'A linha discada dá lugar à banda larga.'
                        : s < 25.8
                          ? 'Os dados ganham tabelas, chaves e relações.'
                          : 'Primeiro emprego. O celular toca: o sistema da loja parou.';
            legenda.mostrar(ano, sql ? '.sql' : '.php', sql ? '#FF9A5C' : '#8AA6FF', frase);
            // discador
            escrever(
                status.current,
                s < 6.4 ? 'Discando...' : s < 7.6 ? 'Ocupado. Tentando de novo...' : s < 8.6 ? 'Verificando nome de usuário e senha...' : 'Conectado a 56.000 bps',
            );
            escrever(pulsos.current, `pulsos: ${s < 8.6 ? 0 : 1}`);
            // consulta digitada
            const n = Math.floor(entre(s, 22.6, 25.2) * CONSULTA.length);
            const linhas = CONSULTA.slice(0, n).split('\n');
            const el = consulta.current;
            if (el) {
                const tspans = el.querySelectorAll('tspan');
                tspans.forEach((t, i) => escrever(t, linhas[i] ?? ''));
            }
            escrever(resultado.current, s > 25.3 ? '3 linhas em 0,01 s' : '');
        },
    });

    return (
        <CenaDeIda
            rotulo="Viagem no tempo de 2000 a 2005: da linha discada à banda larga e ao banco de dados"
            reduzir={reduzir}
            onIdaFim={onIdaFim}
            criarRoteiro={criarRoteiro}
            inicio={{ ano: 2000, ext: '.php', cor: '#8AA6FF' }}
        >
            <defs>
                <linearGradient id="v3-cano" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#4F74E8" />
                    <stop offset="0.5" stopColor="#8AA6FF" />
                    <stop offset="1" stopColor="#2D6CA2" />
                </linearGradient>
            </defs>

            {/* 2005: loja, por baixo de tudo */}
            <g data-t="loja" opacity={0}>
                <g data-t="loja-cam">
                    <Loja2005 helloFala={false} tela="sql" quadro={false} celularVibra />
                </g>
            </g>

            {/* 2000: agência */}
            <g data-t="ag">
                <g data-t="ag-cam">
                    <Agencia2000 helloFala={false} luzApagada={false} fusao={false} />
                </g>
            </g>

            {/* discador */}
            <g data-t="disc" opacity={0} style={{ transformOrigin: '640px 368px' }}>
                <rect width={1280} height={800} fill="#2C7A7B" />
                <g data-t="janela" style={{ transformOrigin: '640px 420px' }}>
                    <rect x={260} y={130} width={760} height={470} fill="#D2D2CB" />
                    <path d="M260 600V130H1020" fill="none" stroke="#FFFFFF" strokeWidth={3} />
                    <path d="M260 600H1020V130" fill="none" stroke="#6B6B66" strokeWidth={3} />
                    <rect x={266} y={136} width={748} height={34} fill="#7A2E5D" />
                    <text x={280} y={160} fontFamily="Verdana, Arial, sans-serif" fontSize={18} fontWeight={700} fill="#FFFFFF">
                        Conectar a: Provedor
                    </text>
                    <rect x={300} y={200} width={680} height={60} fill="#FFFFFF" />
                    <text ref={status} x={320} y={240} fontFamily="Verdana, Arial, sans-serif" fontSize={24} fill="#101218">
                        Discando...
                    </text>
                    <rect x={300} y={300} width={680} height={240} fill="#07090D" />
                    <path d="M300 420H980" stroke="#1E5C3A" strokeWidth={1} />
                    <text ref={pulsos} x={960} y={526} textAnchor="end" fontFamily={COURIER} fontSize={18} fill="#5CFF8F">
                        pulsos: 0
                    </text>
                    <text x={320} y={330} fontFamily={COURIER} fontSize={16} fill="#5CFF8F">
                        modem 56K · COM2
                    </text>
                </g>
                <g data-t="onda-g">
                    <path data-t="onda" d={ONDA} pathLength={1} strokeDasharray="1" strokeDashoffset={1} fill="none" stroke="#5CFF8F" strokeWidth={4} strokeLinejoin="round" />
                </g>
            </g>

            {/* banda larga: o cano */}
            <g data-t="cano" opacity={0}>
                <rect width={1280} height={800} fill="#07090D" />
                {[0, 1, 2, 3].map((i) => (
                    <text
                        key={i}
                        data-t={`ano-${i}`}
                        x={0}
                        y={300}
                        fontFamily='"IBM Plex Mono", monospace'
                        fontWeight={600}
                        fontSize={200}
                        fill="#1C1F28"
                        opacity={0}
                    >
                        {2001 + i}
                    </text>
                ))}
                <g data-t="tubo" style={{ transformOrigin: '640px 420px' }}>
                    <rect x={0} y={360} width={1280} height={120} fill="url(#v3-cano)" opacity={0.25} />
                    <rect x={0} y={356} width={1280} height={4} fill="#8AA6FF" />
                    <rect x={0} y={480} width={1280} height={4} fill="#8AA6FF" />
                    <g className="v3-pacotes">
                        {Array.from({ length: 36 }).map((_, i) => (
                            <rect
                                key={i}
                                className="v3-pacote"
                                x={-60}
                                y={372 + (i % 6) * 16}
                                width={28 + (i % 4) * 14}
                                height={9}
                                fill={i % 3 === 0 ? '#FF9A5C' : i % 3 === 1 ? '#8AA6FF' : '#F2F0E8'}
                                style={{ animationDelay: `${-(i * 0.37) % 2.2}s`, animationDuration: `${1.1 + (i % 5) * 0.22}s` }}
                            />
                        ))}
                    </g>
                </g>
                <text x={640} y={560} textAnchor="middle" fontFamily={TAHOMA} fontSize={22} fill="#B9BCC8">
                    banda larga · sempre conectado
                </text>
            </g>

            {/* tabelas */}
            <g data-t="tab" opacity={0}>
                <rect width={1280} height={800} fill="#7E96AA" />
                {TABELAS.map((t, i) => (
                    <g key={t.nome} data-t={`tabela-${i}`} style={{ transformOrigin: `${t.x + 150}px ${t.y}px` }}>
                        <rect x={t.x} y={t.y} width={300} height={196} fill="#F1EFE8" stroke="#1F4B73" strokeWidth={2} rx={4} />
                        <rect x={t.x} y={t.y} width={300} height={30} fill="#2D6CA2" rx={4} />
                        <text x={t.x + 12} y={t.y + 21} fontFamily={TAHOMA} fontWeight={700} fontSize={16} fill="#FFFFFF">
                            {t.nome}
                        </text>
                        <rect x={t.x + 8} y={t.y + 38} width={284} height={28} fill="#D9E4EE" />
                        {t.colunas.map((c, k) => (
                            <text key={c} x={t.x + 16 + k * 96} y={t.y + 57} fontFamily={TAHOMA} fontWeight={700} fontSize={14} fill="#101218">
                                {c}
                            </text>
                        ))}
                        {t.linhas.map((l, j) => (
                            <g key={j} data-t={`linha-${i}-${j}`} opacity={0}>
                                <rect x={t.x + 8} y={t.y + 70 + j * 38} width={284} height={34} fill="#FFFFFF" />
                                <path d={`M${t.x + 8} ${t.y + 104 + j * 38}h284`} stroke="#D0D3D8" />
                                {l.map((v, k) => (
                                    <text
                                        key={k}
                                        x={t.x + 16 + k * 96}
                                        y={t.y + 92 + j * 38}
                                        fontFamily={COURIER}
                                        fontSize={15}
                                        fill={k === 0 || (i === 1 && k === 1) || (i === 2 && k === 0) ? '#8A4B00' : '#8C1D1D'}
                                    >
                                        {v}
                                    </text>
                                ))}
                            </g>
                        ))}
                    </g>
                ))}
                <path
                    data-t="fk-0"
                    d="M210 292V330H600V346"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={1}
                    fill="none"
                    stroke="#FF8A4C"
                    strokeWidth={5}
                    strokeLinejoin="round"
                />
                <path
                    data-t="fk-1"
                    d="M790 236H850V160H910"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={1}
                    fill="none"
                    stroke="#FF8A4C"
                    strokeWidth={5}
                    strokeLinejoin="round"
                />
                <g data-t="consulta" opacity={0}>
                    <rect x={70} y={420} width={1140} height={250} fill="#F1EFE8" stroke="#1F4B73" strokeWidth={2} rx={4} />
                    <rect x={70} y={420} width={1140} height={30} fill="#2D6CA2" rx={4} />
                    <text x={82} y={441} fontFamily={TAHOMA} fontWeight={700} fontSize={16} fill="#FFFFFF">
                        Consulta: hello.sql
                    </text>
                    <text ref={consulta} fontFamily={COURIER} fontSize={22} fill="#1F4FA8" fontWeight={700}>
                        {[0, 1, 2, 3].map((i) => (
                            <tspan key={i} x={96} y={490 + i * 32} style={{ whiteSpace: 'pre' }} />
                        ))}
                    </text>
                    <text ref={resultado} x={1190} y={652} textAnchor="end" fontFamily={TAHOMA} fontWeight={700} fontSize={18} fill="#1E5C3A" />
                </g>
            </g>
        </CenaDeIda>
    );
}
