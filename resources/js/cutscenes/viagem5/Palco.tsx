import type { PalcoProps } from '../palco';
import Estagio, { useAlvos, type Foco } from '../final/comum/Estagio';
import { useNumeroDoNo } from '../final/comum/ordem';
import { useReacoes } from '../final/comum/reacoes';
import Coworking2015 from '../viagem4/Coworking2015';
import Escritorio2026, { type EstadoDeAgente } from './Escritorio2026';
import Ida from './Ida';
import { Adesivo } from './objetos';
import { Conversa, Plano } from './telas';

const FOCOS_COWORKING: Record<string, Foco> = {
    quadro: { x: 640, y: 104, s: 2.3 },
    tela: { x: 640, y: 360, s: 1.9 },
};
export const FOCOS_2026: Record<string, Foco> = {
    relogio: { x: 1120, y: 190, s: 2.6 },
    'tela de reuniao': { x: 375, y: 110, s: 2.6 },
    tela: { x: 640, y: 360, s: 1.6 },
    testes: { x: 640, y: 400, s: 1.9 },
};

/** Viagem 5: do coworking de 2015 (JavaScript) ao escritório de 2026 (agentes de IA). */
export default function PalcoViagem5({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <Ida reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const fusao = !!r.tela && /fus/i.test(r.tela);
    return (
        <Estagio
            rotulo="Coworking de tijolo aparente no fim de tarde de 2015"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_COWORKING}
            objetos={{ adesivo: <Adesivo /> }}
            ambiente="cafe"
            apagar={fusao ? 'rgba(7,9,13,0.55)' : null}
        >
            <Coworking2015 alvo={alvos.alvo} helloFala={r.falante === 'hello'} tela="contador" quadro="resolvido" fimDeTarde />
        </Estagio>
    );
}

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const missao = calmo || n >= 20;
    const agentes: EstadoDeAgente[] = missao ? ['trabalhando', 'trabalhando', 'trabalhando', 'trabalhando'] : ['ocioso', 'ocioso', 'ocioso', 'ocioso'];
    const apagar = r.pausa && /fade/i.test(r.pausa) ? '#07090D' : null;
    // "Aponta para a tela de reunião": a câmera acompanha o gesto
    const evAjustado = r.acao && /tela de reuni/i.test(r.acao) && !r.zoom ? { ...r, zoom: 'tela de reuniao' } : r;
    return (
        <Estagio
            rotulo="Escritório de um time de produto, sexta-feira, 17h20, dezembro de 2026"
            reacoes={evAjustado}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_2026}
            ambiente="ar"
            apagar={apagar}
            calmo={calmo}
        >
            <Escritorio2026
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                minutos={17 * 60 + 20 + Math.min(n, 28)}
                luz="led"
                reuniao="parou"
                agentes={agentes}
                monitor={missao ? <Plano alvo={alvos.alvo} /> : <Conversa alvo={alvos.alvo} explicando={r.falante === 'hello'} />}
            />
        </Estagio>
    );
}
