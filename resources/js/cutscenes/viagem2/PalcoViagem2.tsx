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
import TelaTurbo from '../comum/TelaTurbo';
import { CaixaDeDisquetes, Disquete525 } from '../comum/objetos';
import type { PalcoProps } from '../palco';
import Agencia, { JanelaHello } from './Agencia';
import IdaViagem2 from './IdaViagem2';
import { passou } from './ordem';

const MAPA_SAIDA: MapaDoPalco = {
    alvos: {
        geral: { x: 640, y: 400, s: 1 },
        tela: { x: 840, y: 280, s: 2.2 },
        vania: { x: 1100, y: 360, s: 1.6 },
        disquetes: { x: 300, y: 500, s: 2 },
    },
    palavras: [
        [/tela|cursor/i, 'tela'],
        [/disquete|pasta/i, 'disquetes'],
    ],
    falantes: { vania: 'vania', hello: 'tela' },
    objetos: [[/disquete/i, 'disquete']],
};

const MAPA_CHEGADA: MapaDoPalco = {
    alvos: {
        geral: { x: 640, y: 400, s: 1 },
        tela: { x: 680, y: 280, s: 2.2 },
        kelly: { x: 300, y: 360, s: 1.6 },
        rubao: { x: 1150, y: 340, s: 1.6 },
        poster: { x: 170, y: 190, s: 2.4 },
        modem: { x: 1176, y: 480, s: 2.6 },
    },
    palavras: [
        [/p[ôo]ster|parede/i, 'poster'],
        [/tela|prompt|cursor/i, 'tela'],
        [/modem/i, 'modem'],
        [/ag[êe]ncia/i, 'geral'],
    ],
    falantes: { kelly: 'kelly', rubao: 'rubao', hello: 'tela' },
    objetos: [[/p[ôo]ster/i, 'poster']],
};

/** Palco da viagem 2 (1989 → 2000): laboratório vazio do fim do ano, a ida das mídias e do modem, e a agência. */
export default function PalcoViagem2({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <IdaViagem2 reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'cartoes') {
        return (
            <div className={`hp-quadro hp-entra${reduzirMovimento ? ' hp-reduzir' : ''}`}>
                <FundoCalmo
                    fundo="#0D1E22"
                    cor="#8AA6FF"
                    faixa="#4F74E8"
                    fonte="'Courier New', monospace"
                    sinais={['<?php', 'echo', 'BBS', '56.000 bps', '<form>', 'htmlspecialchars', 'CONNECT', 'ATDT', '</html>']}
                    rotulo="Fundo calmo de madrugada para os cartões Quem foi"
                />
            </div>
        );
    }
    return cena === 'saida' ? <Saida evento={evento} reduzir={reduzirMovimento} /> : <Chegada evento={evento} reduzir={reduzirMovimento} />;
}

function useLaco(nome: 'ventilador' | 'ventoinha') {
    const ligado = useSomLigado();
    useEffect(() => {
        laço(nome, ligado);
        return () => laço(nome, false);
    }, [ligado, nome]);
}

const APURACAO = ['C:\\TC>APURA', '5 + 5', '3 + 7', '1 + 9', '', 'blocos vivos: 0'];

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacao(evento, MAPA_SAIDA);
    useLaco('ventilador');
    const no = r.no;
    const fechou = passou(no, 's11');
    const t = telaDoHello(r, APURACAO, '640k', false);
    return (
        <div className="hp-entra">
            <Quadro
                rotulo="Laboratório na véspera do recesso de 1989, com o ventilador de teto girando, a apuração na tela e um disquete na mesa"
                reduzir={reduzir}
                camera={r.camera}
                luz={r.luz}
                tremer={r.tremer}
                piscar={r.piscar}
                interjeicao={r.interjeicao}
                fusao={r.fusao}
                sobre={
                    r.objeto === 'disquete' && (
                        <Objeto chave={r.no ?? 'disquete'} reduzir={reduzir} rotulo="Disquete de 5¼ deixado na mesa, com a etiqueta hello.c, NÃO FORMATAR">
                            <svg viewBox="-130 -130 260 260">
                                <g transform="rotate(-6)">
                                    <Disquete525 x={0} y={0} etiqueta="hello.c, NÃO FORMATAR" escala={1.15} />
                                </g>
                            </svg>
                        </Objeto>
                    )
                }
            >
                <Laboratorio
                    ano={1989}
                    luz="fim"
                    hora={[19, 30]}
                    mes="DEZ"
                    quadro="free(p);"
                    breu={fechou ? 0.6 : 0}
                    tela={<TelaTurbo {...TELA_LAB[1989]} titulo="APURA.C" linhas={t.linhas.slice(-6)} status="0 erros  0 avisos" destaque={5} brilho={t.brilho} tremendo={t.tremendo} />}
                    personagens={
                        <>
                            {r.falante === 'hello' && [1, 0.72, 0.5].map((k) => <circle key={k} cx={840} cy={280} r={240 * k} fill="#FFFF55" opacity={0.04} />)}
                            {!fechou && (
                                <Figura id="vania" x={1110} y={640} escala={0.9} roupa="#3E7D4A" pele="#C98F6B" cabelo="liso" corCabelo="#2B2A25" frente oculos falando={r.falante === 'vania'}>
                                    {/* a pasta de disquetes debaixo do braço */}
                                    <rect x="-170" y="-240" width="90" height="74" rx="4" fill="#2F4A7D" transform="rotate(-6)" />
                                </Figura>
                            )}
                        </>
                    }
                    naMesa={
                        <>
                            <CaixaDeDisquetes x={190} y={452} etiquetas={['TC DISCO 1', 'VETOR.C', 'LISTA.C', 'APURA.C']} />
                            {/* o disquete que a Vânia deixou na mesa (c-5-fim) */}
                            <g transform="translate(560 500) rotate(-8)">
                                <Disquete525 x={0} y={0} etiqueta="hello.c, NÃO FORMATAR" escala={0.42} />
                            </g>
                        </>
                    }
                />
            </Quadro>
        </div>
    );
}

function Chegada({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacao(evento, MAPA_CHEGADA);
    useLaco('ventoinha');
    const no = r.no;
    const missao = passou(no, 'c24');
    const base = missao ? ['<?php', 'echo htmlspecialchars(', '  $_POST["nome"]);'] : ['memória: 64 mega'];
    const t = telaDoHello(r, base, '64 mega', false);
    const kellyGira = r.acao?.toLowerCase().includes('gira a cadeira') ?? false;
    return (
        <div className="hp-entra">
            <Quadro
                rotulo="Agência de sites numa casa velha de São Paulo, agosto de 2000, de madrugada: monitores de tubo, modem, pizza e o pôster da BBS"
                reduzir={reduzir}
                camera={r.camera}
                luz={r.luz}
                tremer={r.tremer}
                piscar={r.piscar}
                interjeicao={r.interjeicao}
                fusao={r.fusao}
                sobre={
                    r.objeto === 'poster' && (
                        <Objeto chave={r.no ?? 'poster'} reduzir={reduzir} rotulo="Pôster emoldurado: CBBS, Chicago, 16 de fevereiro de 1978">
                            <svg viewBox="0 0 200 250">
                                <rect width="200" height="250" fill="#4B3626" />
                                <rect x="12" y="12" width="176" height="226" fill="#101218" />
                                <text x="100" y="78" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="40" fontWeight="700" fill="#5CFF8F">
                                    CBBS
                                </text>
                                <text x="100" y="108" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="14" fill="#F2F0E8">
                                    CHICAGO
                                </text>
                                <text x="100" y="128" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="14" fill="#F2F0E8">
                                    16 FEV 1978
                                </text>
                                <text x="100" y="214" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="11" fill="#B9BCC8">
                                    a primeira BBS por discagem
                                </text>
                            </svg>
                        </Objeto>
                    )
                }
            >
                <Agencia
                    modemAtivo={r.falante === 'rubao'}
                    conectado
                    lampadaKey={r.piscar}
                    tela={<JanelaHello linhas={t.linhas} tremendo={t.tremendo} />}
                    personagens={
                        <>
                            {r.falante === 'hello' && [1, 0.72, 0.5].map((k) => <circle key={k} cx={680} cy={280} r={240 * k} fill="#8AA6FF" opacity={0.05} />)}
                            <g style={{ transformBox: 'fill-box', transformOrigin: 'center', animation: kellyGira && !reduzir ? 'hp-gira-cadeira 1.2s ease-in-out' : undefined }} key={kellyGira ? r.no ?? 'k' : 'k'}>
                                <Figura id="kelly" x={300} y={640} escala={0.82} roupa="#E57AC0" pele="#A86F4C" cabelo="rabo" corCabelo="#2B2A25" frente falando={r.falante === 'kelly'} />
                            </g>
                            <Figura id="rubao" x={1180} y={650} escala={0.92} roupa="#F2A65A" pele="#7A4E35" cabelo="cacheado" corCabelo="#2B2A25" frente falando={r.falante === 'rubao'} />
                            <style>{'@keyframes hp-gira-cadeira{0%{transform:scaleX(1)}25%{transform:scaleX(-0.2)}50%{transform:scaleX(-1)}75%{transform:scaleX(0.2)}100%{transform:scaleX(1)}}'}</style>
                        </>
                    }
                />
            </Quadro>
        </div>
    );
}
