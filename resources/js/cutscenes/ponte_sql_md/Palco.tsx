import type { Lugares } from '../comum/conversa';
import Estagio, { useAlvos, type Foco } from '../comum/Estagio';
import { LUGARES_LOJA_2005 } from '../ponte_asm_sql/Palco';
import { useNumeroDoNo } from '../comum/useNumeroDoNo';
import { PlacaDeObra } from '../comum/Tapume';
import { comDirecao, useReacoes, type Direcao } from '../comum/reacoes';
import type { PalcoProps } from '../palco';
import Loja2005, { DevDe2005, type TelaDaLoja } from '../viagem3/Loja2005';
import Escritorio2026, { DevDe2026, type EstadoDeAgente } from '../viagem5/Escritorio2026';
import { FOCOS_2026 } from '../viagem5/Palco';
import { Conversa, Plano } from '../viagem5/telas';
import Ida from './Ida';
import { Bolacha, BoletoEmoldurado, Ficha } from './objetos';
import { BoletoNaParede, Folhinha, PostIt } from '../comum/extras';

const FOCOS_LOJA: Record<string, Foco> = {
    quadro: { x: 946, y: 168, s: 2.3 },
    tela: { x: 640, y: 360, s: 1.7 },
    impressora: { x: 1150, y: 540, s: 2.4 },
};

/** Escritório de 2026: a Tânia chega pela esquerda, perto da janela; o Caio fica do lado do relógio. */
export const LUGARES_2026: Lugares = {
    esquerda: { x: 250, y: 602 },
    direita: { x: 1150, y: 602 },
    hello: { x: 292, y: 240, lado: 'esquerda', foco: { x: 640, y: 380, s: 1.14 } },
    helloAlt: { x: 990, y: 250, lado: 'direita' },
    helloCheio: { x: 640, y: 560 },
    voce: { x: 905, y: 470 },
    preferidos: { tania: 'esquerda', caio: 'direita', lia: 'esquerda' },
};

/** O roteiro das pontes não traz efeitos: a câmera e os closes ficam por conta do palco. */
const DIRECAO_SAIDA: Direcao = {
    s01: { som: 'impressora' },
    s03: { zoom: 'tela' },
    s04: { zoom: 'tela', som: 'teclado' },
    s05: { interjeicao: '1 de 20!' },
    s06: { zoom: 'quadro' },
    s11: { objeto: 'boleto' },
    s15: { objeto: 'bolacha' },
    s16: { piscar: 'tela' },
};
const DIRECAO_CHEGADA: Direcao = {
    c01: { zoom: 'tela de reuniao' },
    c02: { piscar: 'tela' },
    c04: { piscar: 'tela' },
    c06: { zoom: 'tela', som: 'clique' },
    c09: { objeto: 'ficha' },
    c19: { zoom: 'tela de reuniao', som: 'relogio' },
    c20: { tremer: 'tela' },
    c26: { zoom: 'tela', som: 'teclado' },
};

/**
 * Ponte 2 da versão 1 (2005 -> 2026): a loja depois do Dia dos Namorados, a ida
 * por cima do tapume de 2015 ("volto já") e o escritório do time às 17h40.
 */
export default function PalcoPonteSqlMd({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <Ida reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = comDirecao(useReacoes(evento), DIRECAO_SAIDA);
    const alvos = useAlvos();
    const n = useNumeroDoNo(r.no);
    const tela: TelaDaLoja = n >= 4 ? 'explain' : 'ok';
    // s16: "fusão: galpão vira escritório de LED"
    const fusao = n >= 16 || (!!r.tela && /fus/i.test(r.tela));
    return (
        <Estagio
            rotulo="Escritório da loja virtual em 13 de junho de 2005, com as caixas de kit jantar a dois que sobraram"
            hora={16}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LOJA}
            objetos={{ boleto: <BoletoEmoldurado />, bolacha: <Bolacha />, 'placa de obra': <PlacaDeObra letra="J" cor="#FFD84A" ano={2015} /> }}
            ambiente="ventilador"
            apagar={fusao ? 'rgba(7,9,13,0.55)' : null}
            lugares={LUGARES_LOJA_2005}
            frente={<DevDe2005 alvo={alvos.alvo} />}
        >
            <Loja2005
                devNaFrente
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                tela={tela}
                quadro={false}
                namorados
                imprimindo={n <= 1}
                extras={
                    <>
                        {/* um mês e dez dias depois da chegada: a folhinha já está em junho */}
                        <Folhinha x={150} y={612} escala={0.62} mes="JUNHO" dia={13} ano={2005} cor="#2D6CA2" />
                        <PostIt x={760} y={418} giro={6} texto={['sql-1..4', 'ok']} />
                        <PostIt x={706} y={430} giro={-5} cor="#FF9A5C" texto={['12/6', 'pago 1x']} />
                        {/* a recompensa vai para a parede (s11) */}
                        {n >= 11 ? <BoletoNaParede x={580} y={104} escala={0.86} /> : null}
                    </>
                }
            />
        </Estagio>
    );
}

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = comDirecao(useReacoes(evento), DIRECAO_CHEGADA);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const missao = calmo || n >= 19;
    const apagar = r.pausa && /fade/i.test(r.pausa) ? '#07090D' : null;
    const agentes: EstadoDeAgente[] = missao ? ['trabalhando', 'trabalhando', 'trabalhando', 'trabalhando'] : ['ocioso', 'ocioso', 'ocioso', 'ocioso'];
    return (
        <Estagio
            rotulo="Escritório de um time de produto, sexta-feira, 17h40, dezembro de 2026, com o alerta de login na tela de reunião"
            hora={17.67}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_2026}
            objetos={{ ficha: <Ficha />, 'placa de obra': <PlacaDeObra letra="J" cor="#FFD84A" ano={2015} bilhete="volto já" /> }}
            ambiente="ar"
            apagar={apagar}
            calmo={calmo}
            lugares={LUGARES_2026}
            frente={<DevDe2026 alvo={alvos.alvo} />}
        >
            <Escritorio2026
                devNaFrente
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                // o relógio anda devagar a partir das 17h40 (c01)
                minutos={17 * 60 + 40 + Math.min(5, Math.floor(n / 5))}
                luz="led"
                reuniao="parou"
                agentes={agentes}
                monitor={missao ? <Plano alvo={alvos.alvo} /> : <Conversa alvo={alvos.alvo} explicando={r.falante === 'hello'} />}
                extras={missao ? <PostIt x={936} y={448} giro={5} cor="#B79CFF" texto={['18:00', 'cliente']} /> : null}
            />
        </Estagio>
    );
}
