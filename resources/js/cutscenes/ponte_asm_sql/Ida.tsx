import { useRef } from 'react';

import '../abertura/comum/palco.css';

import Laboratorio, { TELA_LAB } from '../abertura/comum/Laboratorio';
import Tela from '../abertura/comum/Tela';
import { cam } from '../final/comum/camera';
import CenaDeIda, { type Legenda } from '../final/comum/CenaDeIda';
import Estrada from '../final/comum/Estrada';
import { entre, escrever, type Passo, type RoteiroDaIda } from '../final/comum/ida';
import Tapume from '../final/comum/Tapume';
import Loja2005 from '../viagem3/Loja2005';

/**
 * Ida da ponte 1 (1985 -> 2005), 30 s. Roteiro visual:
 * 0-4     o laboratório na chuva; a câmera entra na tela verde do XT.
 * 4-8,5   a tela verde: "A>VIAGEM 2005" e a memória, 256K.
 * 8,5-12,5 a tela vira estrada de noite; os anos passam na beira.
 * 12,5-16,5 primeiro tapume: um C pintado, "versão 2, em breve" (1989). Hello pula.
 * 16,5-20,5 segundo tapume: <?php (2000). Hello pula de novo.
 * 20,5-25 a memória sobe de 256K para 512 mega (vezes 2048); o HELLO encolhe para hello.
 * 25-30   a câmera sai da tela plana da loja de 2005; o celular vibra.
 */
const D = 30;
const VT = '"VT323", "IBM Plex Mono", monospace';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const ID = 'translate(0px, 0px) scale(1)';
const p = (passos: Passo[]) => passos;

const CENTRO_XT = { x: TELA_LAB[1985].x + TELA_LAB[1985].w / 2, y: TELA_LAB[1985].y + TELA_LAB[1985].h / 2 };

const MEMORIAS = ['256K', '640K', '1 MB', '4 MB', '16 MB', '64 MB', '128 MB', '256 MB', '512 MB'];

/** Tapume entra pela direita, fica no meio da estrada e passa pela esquerda. */
function passagem(t: number): Passo[] {
    return [
        [t, { opacity: 0, transform: 'translate(520px, -40px) scale(0.35)' }],
        [t + 1, { opacity: 1, transform: 'translate(0px, 0px) scale(1)' }],
        [t + 2.9, { opacity: 1, transform: 'translate(-60px, 10px) scale(1.06)' }],
        [t + 3.9, { opacity: 0, transform: 'translate(-1100px, 80px) scale(1.5)' }],
    ];
}

/** Hello (o XT) pula o tapume: sobe, passa por cima e desce. */
function pulo(t: number): Passo[] {
    return [
        [t, { transform: 'translate(0px, 0px) rotate(0deg)' }],
        [t + 0.7, { transform: 'translate(0px, -330px) rotate(-8deg)' }],
        [t + 1.2, { transform: 'translate(0px, -350px) rotate(4deg)' }],
        [t + 1.9, { transform: 'translate(0px, 0px) rotate(0deg)' }],
    ];
}

export default function Ida({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const memoria = useRef<SVGTextElement>(null);
    const nome = useRef<SVGTextElement>(null);
    const vezes = useRef<SVGTextElement>(null);
    const telaPC = useRef<SVGTextElement>(null);
    const digitado = useRef<SVGTextElement>(null);

    const criarRoteiro = (legenda: Legenda): RoteiroDaIda => ({
        duracao: D,
        marcos: [1.5, 6.6, 10.5, 13.5, 17.5, 23.6, D],
        deixas: [
            [3.6, 'whoosh'],
            [4.6, 'digita'],
            [5.2, 'digita'],
            [6.8, 'bip'],
            [8.6, 'whoosh'],
            [13.4, 'objeto'],
            [14.2, 'clique'],
            [17.4, 'objeto'],
            [18.2, 'clique'],
            [21.2, 'tique'],
            [22.2, 'tique'],
            [23.2, 'acorde'],
            [25.2, 'whoosh'],
            [27.6, 'vibra'],
        ],
        trilhas: [
            // laboratório: câmera entra no XT
            { sel: '[data-t="lab-cam"]', passos: p([[0, { transform: ID }], [1.2, { transform: ID }], [4, { transform: cam(CENTRO_XT.x, CENTRO_XT.y, 5.4) }]]) },
            { sel: '[data-t="lab"]', passos: p([[3.7, { opacity: 1 }], [4.2, { opacity: 0 }]]) },
            // tela verde
            { sel: '[data-t="verde"]', passos: p([[3.7, { opacity: 0 }], [4.2, { opacity: 1 }], [8.2, { opacity: 1 }], [8.9, { opacity: 0 }]]) },
            { sel: '[data-t="verde-zoom"]', passos: p([[7.4, { transform: 'scale(1)' }], [8.9, { transform: 'scale(3.2)' }]]) },
            // estrada e anos
            { sel: '[data-t="estrada"]', passos: p([[8.3, { opacity: 0 }], [9, { opacity: 1 }], [24.6, { opacity: 1 }], [25.4, { opacity: 0 }]]) },
            ...[0, 1, 2, 3, 4, 5].map((i) => {
                const t = i < 3 ? 9 + i * 1.2 : 15.6 + (i - 3) * 0.35;
                return {
                    sel: `[data-t="ano-${i}"]`,
                    passos: p([
                        [t, { opacity: 0, transform: 'translate(0px, 0px) scale(0.3)' }],
                        [t + 0.3, { opacity: 1, transform: 'translate(0px, 0px) scale(0.5)' }],
                        [t + 1.3, { opacity: 0, transform: `translate(${i % 2 ? 560 : -560}px, 260px) scale(1.6)` }],
                    ]),
                };
            }),
            { sel: '[data-t="tapume-c"]', passos: p(passagem(12.4)) },
            { sel: '[data-t="tapume-php"]', passos: p(passagem(16.4)) },
            { sel: '[data-t="pc"]', passos: p([[8.6, { opacity: 0 }], [9.4, { opacity: 1 }], [20.4, { opacity: 1 }], [21, { opacity: 0 }]]) },
            { sel: '[data-t="pc-pulo"]', passos: p([...pulo(13.6), ...pulo(17.6)]) },
            // memória
            { sel: '[data-t="mem"]', passos: p([[20.3, { opacity: 0 }], [20.9, { opacity: 1 }], [24.8, { opacity: 1 }], [25.4, { opacity: 0 }]]) },
            { sel: '[data-t="vezes"]', passos: p([[22.9, { opacity: 0, transform: 'scale(2)' }], [23.3, { opacity: 1, transform: 'scale(1)' }]]) },
            { sel: '[data-t="nome"]', passos: p([[23.6, { transform: 'scale(1)' }], [24.3, { transform: 'scale(0.55)' }]]) },
            // loja de 2005
            { sel: '[data-t="loja"]', passos: p([[24.9, { opacity: 0 }], [25.6, { opacity: 1 }]]) },
            { sel: '[data-t="loja-cam"]', passos: p([[24.9, { transform: cam(640, 360, 3.9) }], [29.2, { transform: ID }]]) },
        ],
        quadro(s) {
            let ano: number;
            if (s < 9) ano = 1985;
            else if (s < 12.4) ano = 1986 + Math.min(2, Math.floor(entre(s, 9, 12.4) * 3));
            else if (s < 15.6) ano = 1989;
            else if (s < 16.6) ano = 1990 + Math.floor(entre(s, 15.6, 16.6) * 9.99);
            else if (s < 20.3) ano = 2000;
            else ano = 2001 + Math.min(4, Math.floor(entre(s, 20.3, 24.6) * 4.999));
            const obra = (s >= 12.4 && s < 15.6) || (s >= 16.4 && s < 20.3);
            const sql = s >= 24.6;
            const ext = sql ? '.sql' : s >= 12.4 && s < 15.6 ? '.c' : s >= 16.4 && s < 20.3 ? '.php' : '.asm';
            const cor = sql ? '#FF9A5C' : obra ? '#7E8794' : '#5CFF8F';
            const frase =
                s < 4
                    ? 'Dezembro de 1985. O laboratório fecha, a chuva não.'
                    : s < 8.6
                      ? 'Hello só fica estável em três épocas. A próxima é 2005.'
                      : s < 12.4
                        ? 'Vinte anos num salto só.'
                        : s < 16.4
                          ? '1989: o C está em obras. Versão 2, em breve.'
                          : s < 20.3
                            ? '2000: o PHP também. Hello passa por cima do tapume.'
                            : s < 24.8
                              ? 'A memória: de 256K para 512 mega. Duas mil e quarenta e oito vezes.'
                              : 'Maio de 2005. Primeiro emprego, numa loja virtual. O celular vibra.';
            legenda.mostrar(ano, ext, cor, frase);
            // tela verde: digita o destino
            const cmd = 'VIAGEM 2005';
            escrever(digitado.current, 'A>' + cmd.slice(0, Math.floor(entre(s, 4.6, 6.4) * cmd.length)));
            escrever(telaPC.current, s < 20 ? 'HELLO' : 'hello');
            // memória sobe
            const k = Math.min(MEMORIAS.length - 1, Math.floor(entre(s, 21, 23) * (MEMORIAS.length - 0.001)));
            escrever(memoria.current, MEMORIAS[k]);
            escrever(nome.current, s < 24 ? 'HELLO' : 'hello');
            escrever(vezes.current, '× 2048');
        },
    });

    return (
        <CenaDeIda
            rotulo="Viagem no tempo de 1985 a 2005, passando por cima de dois tapumes de obra, o do C e o do PHP"
            reduzir={reduzir}
            onIdaFim={onIdaFim}
            criarRoteiro={criarRoteiro}
            inicio={{ ano: 1985, ext: '.asm', cor: '#5CFF8F' }}
        >
            {/* 2005: loja, por baixo de tudo */}
            <g data-t="loja" opacity={0}>
                <g data-t="loja-cam">
                    <Loja2005 helloFala={false} tela="erros" quadro={false} celularVibra namorados />
                </g>
            </g>

            {/* 1985: laboratório na chuva */}
            <g data-t="lab" className={reduzir ? 'hp-reduzir' : undefined}>
                <g data-t="lab-cam">
                    <Laboratorio
                        ano={1985}
                        luz="chuva"
                        hora={[19, 40]}
                        mes="DEZ"
                        breu={0.5}
                        tela={<Tela id="pas-ida" {...TELA_LAB[1985]} fundo="#07130B" cor="#4FD977" tamanho={28} linhas={['ORDENS: 120', 'A>']} cursor brilho={1} />}
                    />
                </g>
            </g>

            {/* tela verde em tela cheia */}
            <g data-t="verde" opacity={0}>
                <g data-t="verde-zoom" style={{ transformOrigin: '640px 368px' }}>
                    <rect width={1280} height={800} fill="#07130B" />
                    {Array.from({ length: 40 }, (_, i) => (
                        <rect key={i} y={i * 20} width={1280} height={2} fill="#000000" opacity={0.35} />
                    ))}
                    <text x={180} y={220} fontFamily={VT} fontSize={64} fill="#4FD977">
                        MEMORIA: 256K
                    </text>
                    <text ref={digitado} x={180} y={330} fontFamily={VT} fontSize={64} fill="#4FD977">
                        A&gt;
                    </text>
                    <text x={180} y={440} fontFamily={VT} fontSize={40} fill="#2E8A4C">
                        ESTAVEIS: 1985 . 2005 . 2026
                    </text>
                    <rect x={640} y={368} width={4} height={4} fill="#5CFF8F" />
                </g>
            </g>

            {/* estrada com os tapumes */}
            <g data-t="estrada" opacity={0}>
                <Estrada ceu="#1B2340" />
                {[1986, 1987, 1988, 1993, 1996, 1999].map((a, i) => (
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
                <g data-t="tapume-c" opacity={0} style={{ transformOrigin: '640px 330px' }}>
                    <Tapume x={360} y={220} letra="C" cor="#C9C6BC" ano={1989} />
                </g>
                <g data-t="tapume-php" opacity={0} style={{ transformOrigin: '640px 330px' }}>
                    <Tapume x={360} y={220} letra="<?php" cor="#8AA6FF" ano={2000} />
                </g>
                {/* Hello, o XT, de costas para a câmera, pulando */}
                <g data-t="pc" opacity={0}>
                    <g data-t="pc-pulo" style={{ transformOrigin: '640px 700px' }}>
                        <ellipse cx={640} cy={700} rx={90} ry={12} fill="#000000" opacity={0.4} />
                        <rect x={560} y={520} width={160} height={130} rx={8} fill="#D9D2BC" />
                        <rect x={578} y={536} width={124} height={92} rx={6} fill="#07130B" />
                        <text ref={telaPC} x={640} y={592} textAnchor="middle" fontFamily={VT} fontSize={34} fill="#4FD977">
                            HELLO
                        </text>
                        <rect x={540} y={650} width={200} height={40} rx={4} fill="#C9C2AA" />
                        <rect x={556} y={662} width={60} height={6} fill="#8A8470" />
                    </g>
                </g>
            </g>

            {/* memória */}
            <g data-t="mem" opacity={0}>
                <rect width={1280} height={800} fill="#07090D" />
                <text x={640} y={170} textAnchor="middle" fontFamily={MONO} fontSize={28} fill="#7E8794">
                    memória
                </text>
                <text ref={memoria} x={640} y={330} textAnchor="middle" fontFamily={VT} fontSize={180} fill="#4FD977">
                    256K
                </text>
                <g data-t="vezes" opacity={0} style={{ transformOrigin: '640px 420px' }}>
                    <text ref={vezes} x={640} y={440} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={72} fill="#FF9A5C">
                        × 2048
                    </text>
                </g>
                <g data-t="nome" style={{ transformOrigin: '640px 560px' }}>
                    <text ref={nome} x={640} y={580} textAnchor="middle" fontFamily={VT} fontSize={96} fill="#F2F0E8">
                        HELLO
                    </text>
                </g>
            </g>
        </CenaDeIda>
    );
}
