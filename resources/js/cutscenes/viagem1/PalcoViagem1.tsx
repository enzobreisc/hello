import { useEffect } from 'react';

import Figura from '../comum/Figura';
import FundoCalmo from '../comum/FundoCalmo';
import { telaDoHello } from '../comum/hello';
import Laboratorio, { TELA_LAB } from '../comum/Laboratorio';
import Objeto from '../comum/Objeto';
import Quadro from '../comum/Quadro';
import { useSomLigado } from '../comum/som';
import type { MapaDoPalco } from '../comum/reacao';
import { useReacao } from '../comum/reacao';
import { laço } from '../comum/somAbertura';
import Tela from '../comum/Tela';
import TelaTurbo from '../comum/TelaTurbo';
import { Caderno, CaixaDeDisquetes } from '../comum/objetos';
import type { PalcoProps } from '../palco';
import IdaViagem1 from './IdaViagem1';
import { passou } from './ordem';

const MAPA_SAIDA: MapaDoPalco = {
    alvos: {
        geral: { x: 640, y: 400, s: 1 },
        tela: { x: 870, y: 280, s: 2.4 },
        dalva: { x: 1100, y: 360, s: 1.6 },
        caderno: { x: 470, y: 520, s: 2 },
    },
    palavras: [
        [/tela|cursor/i, 'tela'],
        [/caderno|folha|caneta/i, 'caderno'],
    ],
    falantes: { dalva: 'dalva', hello: 'tela' },
    objetos: [[/folha|caderno/i, 'folha']],
};

const MAPA_CHEGADA: MapaDoPalco = {
    alvos: {
        geral: { x: 640, y: 400, s: 1 },
        tela: { x: 840, y: 280, s: 2.2 },
        vania: { x: 470, y: 350, s: 1.6 },
        orestes: { x: 1110, y: 340, s: 1.6 },
        quadro: { x: 468, y: 185, s: 2 },
        dupla: { x: 800, y: 380, s: 1.2 },
    },
    palavras: [
        [/tela|prompt|cursor/i, 'tela'],
        [/quadro/i, 'quadro'],
        [/os dois/i, 'dupla'],
    ],
    falantes: { vania: 'vania', orestes: 'orestes', hello: 'tela' },
    objetos: [[/p[áa]gina|livro/i, 'pagina']],
};

/** Palco da viagem 1 (1985 → 1989): laboratório com chuva, a ida dos disquetes e o laboratório do Turbo C. */
export default function PalcoViagem1({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <IdaViagem1 reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'cartoes') {
        return (
            <div className={`hp-quadro hp-entra${reduzirMovimento ? ' hp-reduzir' : ''}`}>
                <FundoCalmo fundo="#00005A" cor="#FFFF55" faixa="#C9C6BC" sinais={['main()', '{ }', 'printf', '#include', '640K', 'A:\\>', 'free(p);', 'malloc', 'K&R']} rotulo="Fundo calmo azul de terminal para os cartões Quem foi" />
            </div>
        );
    }
    return cena === 'saida' ? <Saida evento={evento} reduzir={reduzirMovimento} /> : <Chegada evento={evento} reduzir={reduzirMovimento} />;
}

function useLaco(nome: 'chuva' | 'ventilador' | 'ventoinha') {
    const ligado = useSomLigado();
    useEffect(() => {
        laço(nome, ligado);
        return () => laço(nome, false);
    }, [ligado, nome]);
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacao(evento, MAPA_SAIDA);
    useLaco('chuva');
    const no = r.no;
    const apagou = passou(no, 's15');
    const base = ['ROCK IN RIO 85', 'TOTAL: 65000', 'ORDENS: 120', 'A>'];
    const tela = telaDoHello(r, base, '256K', true);
    return (
        <div className="hp-entra">
            <Quadro
                rotulo="Laboratório em dezembro de 1985, quase vazio, com chuva na janela e o XT de tela verde"
                reduzir={reduzir}
                camera={r.camera}
                luz={r.luz === 'neutra' ? 'fria' : r.luz}
                tremer={r.tremer}
                piscar={r.piscar}
                interjeicao={r.interjeicao}
                fusao={r.fusao}
                sobre={
                    r.objeto === 'folha' && (
                        <Objeto chave={r.no ?? 'folha'} reduzir={reduzir} rotulo="Folha do caderno da professora: existe de um lado, versão 2, anotada do outro">
                            <svg viewBox="0 0 400 300">
                                <rect width="400" height="300" rx="4" fill="#FBF7EA" />
                                {Array.from({ length: 11 }, (_, i) => (
                                    <rect key={i} x="20" y={46 + i * 22} width="360" height="1.5" fill="#A9BEDD" />
                                ))}
                                <rect x="52" width="2.5" height="300" fill="#E08A7A" />
                                <path d="M0 0Q8 12 0 24Q8 36 0 48Q8 60 0 72Q8 84 0 96Q8 108 0 120Q8 132 0 144Q8 156 0 168Q8 180 0 192Q8 204 0 216Q8 228 0 240Q8 252 0 264Q8 276 0 300" fill="none" stroke="#D9D2BC" strokeWidth="3" />
                                <text x="210" y="170" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="56" fontWeight="700" fill="#2F4A7D" transform="rotate(-4 210 160)">
                                    existe
                                </text>
                                <text x="300" y="250" fontFamily="'IBM Plex Mono', monospace" fontSize="16" fill="#2F4A7D">
                                    D.Q. 12/85
                                </text>
                                {/* o verso, visto pela transparência do papel: "versão 2, anotada" */}
                                <text x="200" y="92" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="22" fill="#2F4A7D" opacity={0.28} transform="scale(-1 1) translate(-400 0)">
                                    versão 2, anotada
                                </text>
                            </svg>
                        </Objeto>
                    )
                }
            >
                <Laboratorio
                    ano={1985}
                    luz="chuva"
                    hora={[17, 58]}
                    mes="DEZ"
                    breu={apagou ? 0.85 : 0}
                    tela={<Tela id="v1-saida" {...TELA_LAB[1985]} fundo="#07130B" cor="#4FD977" tamanho={28} linhas={tela.linhas} cursor={tela.cursor} tremendo={tela.tremendo} brilho={tela.brilho} />}
                    personagens={
                        <>
                            {r.falante === 'hello' && [1, 0.72, 0.5].map((k) => <circle key={k} cx={870} cy={280} r={230 * k} fill="#5CFF8F" opacity={0.05} />)}
                            <Figura id="dalva" x={1110} y={640} escala={0.9} roupa="#22334F" pele="#E0B48F" cabelo="coque" corCabelo="#C9C6BC" frente oculos falando={r.falante === 'dalva'}>
                                {passou(no, 's12') ? null : <rect x="70" y="-160" width="70" height="92" rx="3" fill="#FBF7EA" transform="rotate(-10)" />}
                            </Figura>
                        </>
                    }
                    naMesa={
                        <g transform="translate(380 470) rotate(-3)">
                            <Caderno x={0} y={0} w={230} h={108} linhas={['asm-1  soma     ok', 'asm-2  inverte  ok', 'asm-3  decimal  ok', 'asm-4  fatorial ok', 'asm-5  festival ok']} />
                        </g>
                    }
                />
            </Quadro>
        </div>
    );
}

const CODIGO = ['#include <stdlib.h>', '', 'p = realloc(p, n * 2);', 'if (p == NULL) {', '  /* guarde o velho */', '}'];

function Chegada({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacao(evento, MAPA_CHEGADA);
    useLaco('ventilador');
    const no = r.no;
    const missao = passou(no, 'c22');
    const t = telaDoHello(r, ['C:\\>CD TC', 'A:\\>'], '640k', false);
    return (
        <div className="hp-entra">
            <Quadro
                rotulo="Laboratório em novembro de 1989, fim de tarde, ventilador de teto, disquetes na mesa e quadro-negro"
                reduzir={reduzir}
                camera={r.camera}
                luz={r.luz}
                tremer={r.tremer}
                piscar={r.piscar}
                interjeicao={r.interjeicao}
                fusao={r.fusao}
                sobre={
                    r.objeto === 'pagina' && (
                        <Objeto chave={r.no ?? 'pagina'} reduzir={reduzir} rotulo="Página de livro de 1978 com o programa hello, world em C">
                            <svg viewBox="0 0 400 300">
                                <rect width="400" height="300" fill="#EFE3C2" />
                                <rect x="0" width="10" height="300" fill="#D9CFAE" />
                                <text x="40" y="44" fontFamily="'Times New Roman', serif" fontSize="18" fill="#4B3626">
                                    Capítulo 1
                                </text>
                                <rect x="40" y="62" width="300" height="3" fill="#B9B39A" />
                                <rect x="40" y="74" width="260" height="3" fill="#B9B39A" />
                                <g fontFamily="'IBM Plex Mono', monospace" fontSize="18" fill="#101218">
                                    <text x="70" y="128">main()</text>
                                    <text x="70" y="156">{'{'}</text>
                                    <text x="92" y="184">printf("hello, world\n");</text>
                                    <text x="70" y="212">{'}'}</text>
                                </g>
                                <rect x="40" y="244" width="290" height="3" fill="#B9B39A" />
                                <rect x="40" y="256" width="220" height="3" fill="#B9B39A" />
                                <text x="360" y="284" fontFamily="'Times New Roman', serif" fontSize="16" fill="#4B3626">
                                    6
                                </text>
                            </svg>
                        </Objeto>
                    )
                }
            >
                <Laboratorio
                    ano={1989}
                    luz="tarde"
                    hora={[17, 40]}
                    mes="NOV"
                    quadro={missao ? 'realloc' : 'C'}
                    radioTocando={!passou(no, 'c02')}
                    tela={
                        missao ? (
                            <TelaTurbo {...TELA_LAB[1989]} titulo="VETOR.C" linhas={CODIGO} status="F1 Ajuda  F9 Compilar" destaque={2} brilho={r.falante === 'hello' ? 1 : 0} tremendo={t.tremendo} />
                        ) : (
                            <Tela id="v1-chegada" {...TELA_LAB[1989]} fundo="#0B0D12" cor="#C9C6BC" tamanho={30} raio={0} linhas={t.linhas} cursor={t.cursor} tremendo={t.tremendo} brilho={t.brilho} />
                        )
                    }
                    personagens={
                        <>
                            {r.falante === 'hello' && [1, 0.72, 0.5].map((k) => <circle key={k} cx={840} cy={280} r={240 * k} fill="#C9C6BC" opacity={0.06} />)}
                            <Figura id="vania" x={470} y={640} escala={0.82} roupa="#3E7D4A" pele="#C98F6B" cabelo="liso" corCabelo="#2B2A25" frente oculos falando={r.falante === 'vania'} />
                            <Figura id="orestes" x={1110} y={650} escala={0.92} roupa="#6B6656" pele="#E0B48F" cabelo="chapeu" corCabelo="#4B3626" frente bigode falando={r.falante === 'orestes'}>
                                <path d="M-30 -232L0 -150L30 -232z" fill="#F5F0E0" />
                                <path d="M-6 -226L0 -160L6 -226z" fill="#7D2F3A" />
                            </Figura>
                        </>
                    }
                    naMesa={<CaixaDeDisquetes x={190} y={452} etiquetas={['TC DISCO 1', 'TC DISCO 2', 'hello.c', 'EXEMPLOS', 'VETOR.C']} />}
                />
            </Quadro>
        </div>
    );
}
