import Estagio, { useAlvos, type Foco } from '../final/comum/Estagio';
import { useNumeroDoNo } from '../final/comum/ordem';
import { PlacaDeObra } from '../final/comum/Tapume';
import { comDirecao, useReacoes, type Direcao } from '../final/comum/reacoes';
import type { PalcoProps } from '../palco';
import Loja2005, { type TelaDaLoja } from '../viagem3/Loja2005';
import Escritorio2026, { type EstadoDeAgente } from '../viagem5/Escritorio2026';
import { FOCOS_2026 } from '../viagem5/Palco';
import { Conversa, Plano } from '../viagem5/telas';
import Ida from './Ida';
import { Bolacha, BoletoEmoldurado, Ficha } from './objetos';

const FOCOS_LOJA: Record<string, Foco> = {
    quadro: { x: 946, y: 168, s: 2.3 },
    tela: { x: 640, y: 360, s: 1.7 },
    impressora: { x: 1150, y: 540, s: 2.4 },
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
 * por cima do tapume de 2015 ("volto já") e o escritório do time às 17h20.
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
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LOJA}
            objetos={{ boleto: <BoletoEmoldurado />, bolacha: <Bolacha />, 'placa de obra': <PlacaDeObra letra="J" cor="#FFD84A" ano={2015} /> }}
            ambiente="ventilador"
            apagar={fusao ? 'rgba(7,9,13,0.55)' : null}
        >
            <Loja2005 alvo={alvos.alvo} helloFala={r.falante === 'hello'} tela={tela} quadro={false} namorados imprimindo={n <= 1} />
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
            rotulo="Escritório de um time de produto, sexta-feira, 17h20, dezembro de 2026, com o alerta de login na tela de reunião"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_2026}
            objetos={{ ficha: <Ficha />, 'placa de obra': <PlacaDeObra letra="J" cor="#FFD84A" ano={2015} bilhete="volto já" /> }}
            ambiente="ar"
            apagar={apagar}
            calmo={calmo}
        >
            <Escritorio2026
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                // "São 17h25" no esc3, logo depois do c23
                minutos={17 * 60 + 20 + Math.min(5, Math.floor(n / 5))}
                luz="led"
                reuniao="parou"
                agentes={agentes}
                monitor={missao ? <Plano alvo={alvos.alvo} /> : <Conversa alvo={alvos.alvo} explicando={r.falante === 'hello'} />}
            />
        </Estagio>
    );
}
