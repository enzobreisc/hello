import type { PalcoProps } from '../palco';
import Escritorio2026, { DevDe2026, type EstadoDeAgente } from '../viagem5/Escritorio2026';
import { LUGARES_2026 } from '../ponte_sql_md/Palco';
import type { Lugares } from '../comum/conversa';
import { FOCOS_2026 } from '../viagem5/Palco';
import Camadas, { RotulosDasCamadas } from './Camadas';
import Estagio, { useAlvos, type Foco } from '../comum/Estagio';
import { useNumeroDoNo } from '../comum/useNumeroDoNo';
import { useReacoes } from '../comum/reacoes';
import { TelaDaEpoca } from './Epocas';
import './final.css';
import Ida from './Ida';
import Molduras from './Molduras';
import { Cracha } from './objetos';
import { BoletoNaParede, CrachaPendurado, FolhaExiste } from '../comum/extras';
import { Conversa2026, Prompt, Recado, Testes, Ticket } from './telas';

const FOCOS: Record<string, Foco> = {
    ...FOCOS_2026,
    estante: { x: 610, y: 150, s: 1.6 },
    molduras: { x: 610, y: 150, s: 1.6 },
};

/** No fim do dia, a Lia senta perto da janela, mais baixa que os adultos; a Tânia, se voltar, fica do outro lado. */
const LUGARES_FINAL: Lugares = {
    ...LUGARES_2026,
    esquerda: { x: 235, y: 602, altura: 320 },
    preferidos: { lia: 'esquerda', tania: 'direita', caio: 'direita' },
};

/** Recados c15 a c19: quem fala e de que época é a faixa. */
const RECADOS: Record<string, number> = { dalva: 0, vania: 1, rubao: 2, marlene: 3, bia: 4 };

/**
 * Final (2026): a saída às 17h50 com o ataque de injeção bloqueado, a ida que volta a
 * fita das seis telas até as molduras, e a chegada às 18h30, quando os recados dos
 * antigos abrem faixas das outras épocas na parede do mesmo escritório.
 */
export default function PalcoFinal({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <Ida reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(r.no);
    const noAr = n >= 7;
    const revisor: EstadoDeAgente = n >= 5 ? 'aprovado' : n >= 4 ? 'revisao' : 'problema';
    // "a tela inteira" treme o quadro todo, não só o monitor
    const ajustado = r.tremer && /inteira/i.test(r.tremer) ? { ...r, tremer: 'quadro' } : r;
    return (
        <Estagio
            rotulo="Escritório do time às 17h50 de uma sexta-feira de dezembro de 2026, minutos antes da apresentação"
            hora={17.83}
            reacoes={ajustado}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS}
            objetos={{ cracha: <Cracha /> }}
            ambiente="ar"
            lugares={LUGARES_2026}
            frente={<DevDe2026 alvo={alvos.alvo} />}
        >
            <Escritorio2026
                devNaFrente
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                minutos={17 * 60 + 50 + Math.min(7, n)}
                luz={noAr ? 'led' : 'tensa'}
                reuniao={noAr ? 'no-ar' : 'parou'}
                agentes={['aprovado', 'aprovado', 'aprovado', revisor]}
                monitor={n >= 5 ? <Testes alvo={alvos.alvo} noAr={noAr} /> : <Ticket bloqueado={n >= 4} />}
                extras={n >= 11 ? <CrachaPendurado x={990} y={200} /> : null}
            />
        </Estagio>
    );
}

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const falando = r.falante && r.falante in RECADOS ? RECADOS[r.falante] : null;
    // cada recado abre uma faixa; as faixas ficam até a Lia falar (c20) e somem no silêncio (c21)
    const quantas = calmo ? 0 : n >= 15 ? Math.min(5, n - 14) : 0;
    const camadasVisiveis = !calmo && n >= 15 && n <= 20;
    const fim = r.no === 'fim';
    // c01: a câmera vai até a estante enquanto a luz passa pelas molduras
    // fim ("Seis PCs depois…"): em vez de apagar tudo, a câmera volta à estante com as seis molduras acesas
    const ajustado = fim ? { ...r, zoom: 'molduras' } : !r.zoom && r.objeto && /moldura/i.test(r.objeto) ? { ...r, objeto: null, zoom: 'molduras' } : r;

    let monitor;
    if (calmo || n >= 26) monitor = <Prompt alvo={alvos.alvo} />;
    else if (falando !== null)
        monitor = (
            <svg x={298} y={298} width={684} height={210} viewBox="0 140 1280 400" preserveAspectRatio="xMidYMid slice">
                <TelaDaEpoca i={falando} />
            </svg>
        );
    else monitor = <Conversa2026 alvo={alvos.alvo} />;

    return (
        <Estagio
            rotulo="Escritório esvaziado às 18h30, luz alaranjada, seis molduras na estante e uma criança na cadeira alta"
            hora={18.5}
            reacoes={ajustado}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS}
            ambiente="ar"
            calmo={calmo && !fim}
            lugares={LUGARES_FINAL}
            frente={<DevDe2026 alvo={alvos.alvo} />}
        >
            <Escritorio2026
                devNaFrente
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                minutos={18 * 60 + 30 + Math.floor(Math.max(0, n - 1) / 3)}
                luz="por-do-sol"
                reuniao="desligada"
                agentes={['aprovado', 'aprovado', 'aprovado', 'aprovado']}
                // a Lia é retrato da conversa (LUGARES_FINAL), não figura do cenário
                lia={calmo}
                estante={<Molduras acender={n === 1 || calmo || fim} chave={r.chave} destaque={falando !== null ? falando : null} />}
                camadas={
                    <g style={{ opacity: camadasVisiveis ? 1 : 0, transition: `opacity ${reduzir ? 1 : 2.4}s ease` }}>
                        {quantas > 0 && <Camadas quantas={quantas} falando={falando} />}
                    </g>
                }
                monitor={monitor}
                extras={
                    /* as três recompensas da versão 1, na parede do fim do dia */
                    <>
                        <FolhaExiste x={1066} y={292} />
                        <BoletoNaParede x={1140} y={300} escala={0.62} />
                        <CrachaPendurado x={1236} y={286} />
                    </>
                }
            />
            <g style={{ opacity: camadasVisiveis ? 1 : 0, transition: `opacity ${reduzir ? 1 : 2.4}s ease` }}>
                {quantas > 0 && <RotulosDasCamadas quantas={quantas} />}
            </g>
            {falando !== null && <Recado key={r.chave} i={falando} />}
        </Estagio>
    );
}
