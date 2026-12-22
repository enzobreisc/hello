import '../abertura/comum/palco.css';

import Figura from '../abertura/comum/Figura';
import Laboratorio, { TELA_LAB } from '../abertura/comum/Laboratorio';
import Tela from '../abertura/comum/Tela';
import { Caderno } from '../abertura/comum/objetos';
import Estagio, { useAlvos, type Foco } from '../final/comum/Estagio';
import { useNumeroDoNo } from '../final/comum/ordem';
import { PlacaDeObra } from '../final/comum/Tapume';
import { comDirecao, useReacoes, type Direcao } from '../final/comum/reacoes';
import type { PalcoProps } from '../palco';
import Loja2005, { type TelaDaLoja } from '../viagem3/Loja2005';
import { Xerox } from '../viagem3/objetos';
import Ida from './Ida';
import { FolhaDupla, TorpedoNamorados } from './objetos';

const FOCOS_LAB: Record<string, Foco> = {
    tela: { x: 870, y: 280, s: 2.4 },
    caderno: { x: 495, y: 520, s: 2 },
    dalva: { x: 1100, y: 360, s: 1.6 },
    naldo: { x: 500, y: 360, s: 1.6 },
};
const FOCOS_LOJA: Record<string, Foco> = {
    quadro: { x: 946, y: 168, s: 2.3 },
    tela: { x: 640, y: 360, s: 1.7 },
};

/** O roteiro das pontes não traz efeitos: a câmera e os closes ficam por conta do palco. */
const DIRECAO_SAIDA: Direcao = {
    s03: { zoom: 'tela', som: 'teclado' },
    s04: { piscar: 'tela' },
    s05: { zoom: 'caderno' },
    s10: { zoom: 'tela' },
    s16: { objeto: 'folha' },
    s17: { piscar: 'tela' },
};
const DIRECAO_CHEGADA: Direcao = {
    c01: { som: 'celular vibra' },
    c02: { som: 'celular' },
    c03: { zoom: 'tela' },
    c04: { piscar: 'tela' },
    c14: { zoom: 'tela' },
    c16: { tremer: 'tela', interjeicao: '???' },
    c24: { zoom: 'quadro' },
    c27: { interjeicao: 'DECIMAL!' },
    c30: { zoom: 'tela', som: 'teclado' },
};

/**
 * Ponte 1 da versão 1 (1985 -> 2005): o laboratório na chuva com Dalva e Naldo, a ida
 * por cima de dois tapumes ("versão 2, em breve") e a loja da Dona Marlene em maio.
 */
export default function PalcoPonteAsmSql({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <Ida reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = comDirecao(useReacoes(evento), DIRECAO_SAIDA);
    const alvos = useAlvos();
    const n = useNumeroDoNo(r.no);
    const helloFala = r.falante === 'hello';
    // s03: as três linhas do relatório; s17: o salto deixa as letras minúsculas
    const relatorio = n >= 3 ? ['ROCK IN RIO 85', 'TOTAL: 65000', 'ORDENS: 120', 'A>'] : ['A>FESTIVAL', 'A>'];
    const linhas = n >= 17 ? relatorio.map((l) => l.toLowerCase()) : relatorio;
    const fusao = n >= 17;
    return (
        <Estagio
            rotulo="Laboratório do departamento em dezembro de 1985, de noite, com chuva no vidro e o XT de tela verde"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LAB}
            objetos={{ folha: <FolhaDupla />, 'placa de obra': <PlacaDeObra letra="C" cor="#C9C6BC" ano={1989} /> }}
            ambiente="chuva"
            apagar={fusao ? 'rgba(7,9,13,0.45)' : null}
        >
            <g className={reduzir ? 'hp-reduzir' : undefined}>
                <Laboratorio
                    ano={1985}
                    luz="chuva"
                    hora={[19, 20 + Math.min(n, 17)]}
                    mes="DEZ"
                    breu={n >= 17 ? 0.6 : 0}
                    tela={
                        <g ref={alvos.alvo('tela')}>
                            <Tela
                                id="pas-saida"
                                {...TELA_LAB[1985]}
                                fundo="#07130B"
                                cor="#4FD977"
                                tamanho={28}
                                linhas={linhas}
                                cursor={n >= 17 ? 'pequeno' : true}
                                tremendo={helloFala && r.emocao === 'surpreso'}
                                brilho={helloFala ? 1 : 0.3}
                            />
                        </g>
                    }
                    personagens={
                        <>
                            {helloFala && [1, 0.72, 0.5].map((k) => <circle key={k} cx={870} cy={280} r={230 * k} fill="#5CFF8F" opacity={0.05} />)}
                            <Figura
                                id="naldo"
                                x={500}
                                y={640}
                                escala={0.82}
                                roupa="#7FB8E6"
                                listras="#F5F0E0"
                                cabelo="curto"
                                corCabelo="#2B2A25"
                                pele="#A86F4C"
                                frente
                                falando={r.falante === 'naldo'}
                            />
                            <Figura
                                id="dalva"
                                x={1110}
                                y={640}
                                escala={0.9}
                                roupa="#22334F"
                                pele="#E0B48F"
                                cabelo="coque"
                                corCabelo="#C9C6BC"
                                frente
                                oculos
                                falando={r.falante === 'dalva'}
                            >
                                {n >= 16 ? null : <rect x="70" y="-160" width="70" height="92" rx="3" fill="#FBF7EA" transform="rotate(-10)" />}
                            </Figura>
                        </>
                    }
                    naMesa={
                        <g transform="translate(380 470) rotate(-3)">
                            <Caderno
                                x={0}
                                y={0}
                                w={230}
                                h={112}
                                linhas={['asm-1  soma     ok', 'asm-2  maior    ok', 'asm-3  JCXZ     ok', 'asm-4  fatorial ok', n >= 13 ? 'obras: 89, 2000' : 'asm-5  festival ok']}
                            />
                        </g>
                    }
                />
            </g>
        </Estagio>
    );
}

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = comDirecao(useReacoes(evento), DIRECAO_CHEGADA);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const quadro = calmo || n >= 24;
    const tela: TelaDaLoja = calmo || n >= 30 ? 'create' : n >= 24 ? 'sql' : n >= 14 ? 'planilha' : 'erros';
    const vibra = !calmo && n <= 2;
    const apagar = r.pausa && /fade/i.test(r.pausa) ? '#07090D' : null;
    return (
        <Estagio
            rotulo="Escritório da loja virtual de utensílios nos fundos de um galpão, em maio de 2005, perto do Dia dos Namorados"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LOJA}
            objetos={{ celular: <TorpedoNamorados />, xerox: <Xerox /> }}
            ambiente="ventilador"
            apagar={apagar}
            calmo={calmo}
        >
            <Loja2005 alvo={alvos.alvo} helloFala={r.falante === 'hello'} tela={tela} quadro={quadro} celularVibra={vibra} namorados imprimindo={n >= 5 && n <= 8} />
        </Estagio>
    );
}
