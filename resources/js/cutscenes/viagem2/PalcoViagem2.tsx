import '../comum/quadro.css';

import type { Lugares } from '../comum/conversa';
import Estagio, { useAlvos, type Foco } from '../comum/Estagio';
import Laboratorio, { TELA_LAB } from '../comum/Laboratorio';
import { CaixaDeDisquetes, Disquete525 } from '../comum/objetos';
import { useReacoes } from '../comum/reacoes';
import TelaTurbo from '../comum/TelaTurbo';
import { useNumeroDoNo } from '../comum/useNumeroDoNo';
import type { PalcoProps } from '../palco';
import { LUGARES_LAB_1989 } from '../viagem1/PalcoViagem1';
import Agencia, { JanelaHello } from './Agencia';
import IdaViagem2 from './IdaViagem2';

const FOCOS_LAB: Record<string, Foco> = {
    tela: { x: 840, y: 280, s: 2.2 },
    disquete: { x: 560, y: 500, s: 2.4 },
};
const FOCOS_AGENCIA: Record<string, Foco> = {
    tela: { x: 680, y: 280, s: 2.2 },
    'pôster': { x: 170, y: 190, s: 2.4 },
    modem: { x: 1176, y: 480, s: 2.6 },
};

/** Conversa na agência: a Kelly na cadeira giratória, à esquerda; o Rubão perto do modem, à direita; o PC no meio. */
const LUGARES_AGENCIA: Lugares = {
    esquerda: { x: 300, y: 560 },
    direita: { x: 1140, y: 560 },
    hello: { x: 560, y: 200, lado: 'esquerda', foco: { x: 680, y: 300, s: 1.12 } },
    helloAlt: { x: 800, y: 200, lado: 'direita' },
    helloCheio: { x: 680, y: 420 },
    preferidos: { kelly: 'esquerda', rubao: 'direita' },
};

/** Palco da viagem 2 (1989 → 2000): a apuração refeita na véspera do recesso, a ida das mídias e do modem, e a agência. */
export default function PalcoViagem2({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <IdaViagem2 reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

const APURACAO = ['C:\\TC>APURA', '5 + 5', '3 + 7', '1 + 9', '', 'blocos vivos: 0'];

function DisqueteDaVania() {
    return (
        <svg width={300} height={300} viewBox="-130 -130 260 260" role="img" aria-label="Disquete de 5¼ deixado na mesa, com a etiqueta hello.c, NÃO FORMATAR">
            <g transform="rotate(-6)">
                <Disquete525 x={0} y={0} etiqueta="hello.c, NÃO FORMATAR" escala={1.15} />
            </g>
        </svg>
    );
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(r.no);
    const helloFala = r.falante === 'hello';
    // s11: onze anos num salto
    const salto = n >= 11;
    return (
        <Estagio
            rotulo="Laboratório na quinta, 21 de dezembro de 1989, 19:30, véspera do recesso: a apuração na tela e um disquete na mesa"
            hora={19.5}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LAB}
            objetos={{ disquete: <DisqueteDaVania /> }}
            ambiente="ventilador"
            apagar={salto ? 'rgba(7,9,13,0.55)' : null}
            lugares={LUGARES_LAB_1989}
        >
            <g className={reduzir ? 'hp-reduzir' : undefined}>
                <Laboratorio
                    ano={1989}
                    luz="fim"
                    hora={[19, 30]}
                    mes="DEZ"
                    quadro="free(p);"
                    breu={salto ? 0.6 : 0}
                    tela={
                        <g ref={alvos.alvo('tela')}>
                            <TelaTurbo {...TELA_LAB[1989]} titulo="APURA.C" linhas={APURACAO} status="0 erros  0 avisos" destaque={5} brilho={helloFala ? 1 : 0} tremendo={helloFala && r.emocao === 'empolgado'} />
                        </g>
                    }
                    personagens={helloFala ? [1, 0.72, 0.5].map((k) => <circle key={k} cx={840} cy={280} r={240 * k} fill="#FFFF55" opacity={0.04} />) : null}
                    naMesa={
                        <>
                            <CaixaDeDisquetes x={190} y={452} etiquetas={['TC DISCO 1', 'VETOR.C', 'LISTA.C', 'APURA.C']} />
                            {/* o disquete que a Vânia deixou na mesa (c-5-fim) */}
                            <g transform="translate(560 500) rotate(-8)" ref={alvos.alvo('disquete')}>
                                <Disquete525 x={0} y={0} etiqueta="hello.c, NÃO FORMATAR" escala={0.42} />
                            </g>
                        </>
                    }
                />
            </g>
        </Estagio>
    );
}

function Poster() {
    return (
        <svg width={320} height={400} viewBox="0 0 200 250" role="img" aria-label="Pôster emoldurado: CBBS, Chicago, 16 de fevereiro de 1978">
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
    );
}

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const helloFala = r.falante === 'hello';
    // c24: a missão vai para a tela
    const missao = calmo || n >= 24;
    const linhas = missao ? ['<?php', 'echo htmlspecialchars(', '  $_POST["nome"]);'] : ['memória: 64 mega'];
    return (
        <Estagio
            rotulo="Agência de sites numa casa velha de São Paulo, segunda, 14 de agosto de 2000: monitores de tubo, modem, pizza e o pôster da BBS"
            hora={21}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_AGENCIA}
            objetos={{ 'pôster': <Poster /> }}
            ambiente="ventilador"
            calmo={calmo}
            lugares={LUGARES_AGENCIA}
        >
            <g className={reduzir ? 'hp-reduzir' : undefined}>
                <Agencia
                    modemAtivo={r.falante === 'rubao'}
                    conectado
                    lampadaKey={r.piscar}
                    tela={
                        <g ref={alvos.alvo('tela')}>
                            <JanelaHello linhas={linhas} tremendo={helloFala && r.emocao === 'panico'} />
                        </g>
                    }
                    personagens={helloFala ? [1, 0.72, 0.5].map((k) => <circle key={k} cx={680} cy={280} r={240 * k} fill="#8AA6FF" opacity={0.05} />) : null}
                />
            </g>
        </Estagio>
    );
}
