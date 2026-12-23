import { useEffect } from 'react';

import type { PalcoProps } from '../palco';
import FundoCalmo from '../comum/FundoCalmo';
import { telaDoHello } from '../comum/hello';
import Laboratorio, { TELA_LAB } from '../comum/Laboratorio';
import '../comum/quadro.css';
import { Cacto, PostIt } from '../comum/extras';
import type { Lugares } from '../comum/conversa';
import Estagio, { type Foco } from '../comum/Estagio';
import { useReacoes, type Reacoes } from '../comum/reacoes';
import { LUGARES_LAB_1985 } from '../ponte_asm_sql/Palco';
import type { MapaDoPalco } from '../comum/reacao';
import { useReacao } from '../comum/reacao';
import { laço } from '../comum/somAbertura';
import Tela from '../comum/Tela';
import { useSomLigado } from '../comum/som';
import IdaAbertura from './IdaAbertura';
import Loja from './Loja';
import { passou } from './ordem';

const MAPA_LOJA: MapaDoPalco = {
    alvos: {
        geral: { x: 640, y: 400, s: 1 },
        caderno: { x: 1110, y: 590, s: 2.3 },
        tadeu: { x: 520, y: 330, s: 1.5 },
        dalva: { x: 270, y: 360, s: 1.5 },
        vitrine: { x: 1000, y: 300, s: 1.6 },
    },
    palavras: [
        [/caderno|margem/i, 'caderno'],
        [/vitrine|vidro|xt/i, 'vitrine'],
    ],
    falantes: { tadeu: 'tadeu', dalva: 'dalva' },
    objetos: [],
};

const MAPA_LAB: MapaDoPalco = {
    alvos: {
        geral: { x: 640, y: 400, s: 1 },
        tela: { x: 870, y: 280, s: 2.4 },
        caderno: { x: 1120, y: 330, s: 2 },
        naldo: { x: 500, y: 360, s: 1.6 },
        dalva: { x: 1100, y: 360, s: 1.6 },
        dupla: { x: 820, y: 400, s: 1.25 },
        mesa: { x: 640, y: 520, s: 1.3 },
    },
    palavras: [
        [/tela|cursor/i, 'tela'],
        [/caderno/i, 'caderno'],
        [/lado a lado|os dois/i, 'dupla'],
        [/mesa/i, 'mesa'],
    ],
    falantes: { naldo: 'naldo', dalva: 'dalva', hello: 'tela' },
    objetos: [],
};

/** Palco da abertura (1984 → 1985): loja de componentes, a ida e o laboratório do departamento. */
export default function PalcoAbertura({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') {
        return <IdaAbertura reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    }
    if (cena === 'cartoes') {
        return (
            <div className={`hp-quadro hp-entra${reduzirMovimento ? ' hp-reduzir' : ''}`}>
                <FundoCalmo fundo="#07090D" cor="#5CFF8F" faixa="#5CFF8F" sinais={['A>_', 'MOV AX, 7', 'INT 21h', '256K', 'JCXZ', 'hello, world', 'LOOP', '0078']} rotulo="Fundo calmo para os cartões Quem foi, em verde de fósforo" />
            </div>
        );
    }
    return cena === 'saida' ? <SaidaLoja evento={evento} reduzir={reduzirMovimento} /> : <ChegadaLab evento={evento} reduzir={reduzirMovimento} />;
}

/** Na loja, a Dalva entra pela porta (à esquerda) e o Tadeu fica atrás do balcão. */
const LUGARES_LOJA: Lugares = {
    esquerda: { x: 280, y: 562, altura: 370 },
    direita: { x: 640, y: 562, altura: 380 },
    hello: { x: 900, y: 210, lado: 'esquerda' },
    preferidos: { dalva: 'esquerda', tadeu: 'direita' },
};

const FOCOS_LOJA: Record<string, Foco> = {
    caderno: { x: 1110, y: 590, s: 2.1 },
    vitrine: { x: 1000, y: 300, s: 1.5 },
};

const FOCOS_LAB: Record<string, Foco> = {
    tela: { x: 870, y: 280, s: 2.2 },
    caderno: { x: 1120, y: 330, s: 1.8 },
    mesa: { x: 640, y: 520, s: 1.3 },
};

/** Sem som aqui: a abertura toca os próprios sons (somAbertura), pelo useReacao. */
const semSom = (r: Reacoes): Reacoes => ({ ...r, som: null });

function SaidaLoja({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    useReacao(evento, MAPA_LOJA);
    const r = useReacoes(evento);
    const no = r.no;
    const sino = no === 's09' ? 's09' : null;
    return (
        <Estagio
            rotulo="Loja de componentes no centro de São Paulo, fim de 1984, com um XT nacional na vitrine"
            hora={15}
            reacoes={semSom(r)}
            reduzir={reduzir}
            focos={FOCOS_LOJA}
            fundo="#2B2A25"
            lugares={LUGARES_LOJA}
        >
            <g className={reduzir ? 'hp-reduzir' : undefined}>
                <Loja
                    semPessoas
                    falante={r.falante}
                    dalvaEntrou={passou(no, 's09')}
                    dalvaNoBalcao={passou(no, 's12')}
                    sinoKey={sino}
                    radioTocando={no === null || no === 's01' || r.falante === 'tadeu'}
                    cadernoFechado={passou(no, 's19')}
                    acesa
                />
            </g>
        </Estagio>
    );
}

function ChegadaLab({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const antigo = useReacao(evento, MAPA_LAB);
    const r = useReacoes(evento);
    const somLigado = useSomLigado();
    const no = r.no;
    const ligou = passou(no, 'c12');
    useEffect(() => {
        laço('ventoinha', somLigado);
        return () => laço('ventoinha', false);
    }, [somLigado]);

    const base = ligou ? ['A>'] : ['10 MOV AX,0', '20 MOV CX,[N]', '30 JCXZ FIM', '40 ADD AX,[SI]'];
    const tela = ligou ? telaDoHello(antigo, base, '256K', true) : { linhas: base, cursor: true as const, tremendo: false, brilho: 0 };
    // c12 "Você liga a máquina": a tela apaga e acende de novo, com o cursor.
    const religando = no === 'c12';

    return (
        <Estagio
            rotulo="Laboratório do departamento em janeiro de 1985: bancadas de fórmica, janelas altas e o XT nacional"
            hora={passou(no, 'c12') ? 8.33 : 8.08}
            reacoes={semSom(r)}
            reduzir={reduzir}
            focos={FOCOS_LAB}
            lugares={LUGARES_LAB_1985}
        >
            <g className={reduzir ? 'hp-reduzir' : undefined}>
                <Laboratorio
                    ano={1985}
                    luz="manha"
                    hora={[8, passou(no, 'c12') ? 20 : 5]}
                    mes="JAN"
                    plastico
                    radioTocando={!passou(no, 'c12') || r.falante === 'naldo'}
                    tela={
                        <g key={religando ? 'religa' : 'tela'} style={religando && !reduzir ? { animation: 'hp-entra 1.4s ease both' } : undefined}>
                            <Tela id="lab85" {...TELA_LAB[1985]} fundo="#07130B" cor="#4FD977" tamanho={ligou ? 34 : 22} linhas={tela.linhas} cursor={tela.cursor} tremendo={tela.tremendo} brilho={tela.brilho} />
                        </g>
                    }
                    naMesa={
                        <>
                            {/* o cacto sem nome do laboratório: em dezembro (ponte 1985 → 2005) ele terá flor */}
                            <Cacto x={70} y={522} idade={0} />
                            {/* a missão vira bilhete colado no gabinete; o JCXZ, outro */}
                            {passou(no, 'c23') ? <PostIt x={700} y={442} texto={['asm-1', 'somar', 'em AX']} /> : null}
                            {passou(no, 'c27') ? <PostIt x={782} y={448} giro={5} cor="#F2C94C" texto={['JCXZ!', 'lista', 'vazia']} /> : null}
                        </>
                    }
                    personagens={
                        /* brilho verde do Hello quando ele fala */
                        r.falante === 'hello' ? [1, 0.72, 0.5].map((k) => <circle key={k} cx={870} cy={280} r={230 * k} fill="#5CFF8F" opacity={0.05} />) : null
                    }
                />
            </g>
        </Estagio>
    );
}
