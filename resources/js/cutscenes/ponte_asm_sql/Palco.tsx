import '../comum/quadro.css';

import Laboratorio, { TELA_LAB } from '../comum/Laboratorio';
import Tela from '../comum/Tela';
import { Caderno } from '../comum/objetos';
import { Cacto, Folhinha, PilhaDeFormulario, PostIt } from '../comum/extras';
import type { Lugares } from '../comum/conversa';
import Estagio, { useAlvos, type Foco } from '../comum/Estagio';
import { useNumeroDoNo } from '../comum/useNumeroDoNo';
import { PlacaDeObra } from '../comum/Tapume';
import { comDirecao, useReacoes, type Direcao } from '../comum/reacoes';
import type { PalcoProps } from '../palco';
import Loja2005, { DevDe2005, type TelaDaLoja } from '../viagem3/Loja2005';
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
    // o quadro final: a janela "Consulta: hello.sql" enche a tela, acima da caixa do diálogo
    editor: { x: 572, y: 372, s: 1.9 },
};

/** Conversa no laboratório: Naldo do lado da janela, Dalva do lado do calendário; o XT no meio. */
export const LUGARES_LAB_1985: Lugares = {
    esquerda: { x: 430, y: 524 },
    direita: { x: 1100, y: 524 },
    hello: { x: 762, y: 214, lado: 'esquerda', foco: { x: 840, y: 330, s: 1.12 } },
    helloCheio: { x: 830, y: 420 },
    preferidos: { naldo: 'esquerda', dalva: 'direita' },
};

/** Conversa na loja de 2005: quem chega fica à esquerda, perto das caixas; o segundo, atrás da impressora. */
export const LUGARES_LOJA_2005: Lugares = {
    esquerda: { x: 300, y: 604 },
    direita: { x: 1135, y: 604 },
    hello: { x: 826, y: 262, lado: 'direita', foco: { x: 700, y: 380, s: 1.12 } },
    helloAlt: { x: 452, y: 262, lado: 'esquerda' },
    helloCheio: { x: 640, y: 540 },
    voce: { x: 905, y: 470 },
    preferidos: { marlene: 'esquerda', gustavo: 'direita' },
};

/** O roteiro das pontes não traz efeitos: a câmera e os closes ficam por conta do palco. */
const DIRECAO_SAIDA: Direcao = {
    s03: { zoom: 'tela', som: 'teclado' },
    s04: { piscar: 'tela' },
    s10: { zoom: 'tela' },
    s16: { objeto: 'folha' },
    s17: { piscar: 'tela' },
};
const DIRECAO_CHEGADA: Direcao = {
    c01: { som: 'celular vibra' },
    c02: { som: 'celular' },
    c04: { piscar: 'tela' },
    c14: { zoom: 'tela' },
    c16: { tremer: 'tela', interjeicao: '???' },
    c27: { interjeicao: 'DECIMAL!' },
    c30: { zoom: 'tela', som: 'teclado' },
    // "fade para o editor": em vez de apagar tudo (o quadro ficava preto em tela cheia), a câmera entra na janela
    // da consulta, com o CREATE TABLE e o cursor piscando. Mesmo nó, mesmo tempo: a cena não fica mais longa.
    fim: { zoom: 'editor' },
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
            hora={19.33}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LAB}
            objetos={{ folha: <FolhaDupla />, 'placa de obra': <PlacaDeObra letra="C" cor="#C9C6BC" ano={1989} /> }}
            ambiente="chuva"
            apagar={fusao ? 'rgba(7,9,13,0.45)' : null}
            lugares={LUGARES_LAB_1985}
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
                        </>
                    }
                    naMesa={
                        <>
                        {/* onze meses depois, o cacto do laboratório tem braço e flor */}
                        <Cacto x={62} y={522} idade={3} />
                        {/* o relatório do festival, impresso: a pilha cresce com as três linhas */}
                        <PilhaDeFormulario x={118} y={518} folhas={n >= 3 ? 9 : 4} />
                        {/* um bilhete por tarefa do ano, colados no gabinete */}
                        <PostIt x={688} y={440} largura={60} texto={['asm-1', 'ok']} />
                        <PostIt x={752} y={446} largura={60} giro={4} cor="#F2C94C" texto={['asm-2', 'asm-3']} />
                        {n >= 3 ? <PostIt x={816} y={438} largura={60} giro={-7} cor="#A8D8B9" texto={['asm-5', 'ok!']} /> : null}
                        <g transform="translate(380 470) rotate(-3)">
                            <Caderno
                                x={0}
                                y={0}
                                w={230}
                                h={112}
                                linhas={['asm-1  soma     ok', 'asm-2  inverte  ok', 'asm-3  decimal  ok', 'asm-4  fatorial ok', n >= 12 ? 'obras: 89, 2000' : 'asm-5  festival ok']}
                            />
                        </g>
                        </>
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
    const paraOEditor = !!(r.pausa && /fade/i.test(r.pausa));
    return (
        <Estagio
            rotulo="Escritório da loja virtual de utensílios nos fundos de um galpão, em maio de 2005, perto do Dia dos Namorados"
            hora={11}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LOJA}
            objetos={{ celular: <TorpedoNamorados />, xerox: <Xerox /> }}
            ambiente="ventilador"
            calmo={calmo && !paraOEditor}
            lugares={LUGARES_LOJA_2005}
            frente={<DevDe2005 alvo={alvos.alvo} />}
        >
            <Loja2005
                devNaFrente
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                tela={tela}
                quadro={quadro}
                celularVibra={vibra}
                namorados
                imprimindo={n >= 5 && n <= 8}
                extras={
                    <>
                        <Folhinha x={150} y={612} escala={0.62} mes="MAIO" dia={3} ano={2005} cor="#2D6CA2" />
                        {n >= 27 ? <PostIt x={772} y={424} giro={7} texto={['DECIMAL', 'nunca', 'FLOAT']} /> : null}
                    </>
                }
            />
        </Estagio>
    );
}
