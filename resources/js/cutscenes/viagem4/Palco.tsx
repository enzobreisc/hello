import type { PalcoProps } from '../palco';
import Estagio, { useAlvos, type Foco } from '../comum/Estagio';
import { useNumeroDoNo } from '../comum/useNumeroDoNo';
import { useReacoes } from '../comum/reacoes';
import Loja2005 from '../viagem3/Loja2005';
import Coworking2015, { type QuadroDoCoworking, type TelaDoCoworking } from './Coworking2015';
import Ida from './Ida';
import { Panela } from './objetos';

const FOCOS_LOJA: Record<string, Foco> = {
    quadro: { x: 946, y: 168, s: 2.3 },
    impressora: { x: 1150, y: 540, s: 2.4 },
};
const FOCOS_COWORKING: Record<string, Foco> = {
    quadro: { x: 640, y: 104, s: 2.3 },
    tela: { x: 640, y: 360, s: 1.9 },
};

/** Viagem 4: da loja de 2005 (SQL, Dia dos Namorados) ao coworking de 2015 (JavaScript, vinte abas). */
export default function PalcoViagem4({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <Ida reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(r.no);
    const fusao = !!r.tela && /fus/i.test(r.tela);
    return (
        <Estagio
            rotulo="Escritório da loja virtual no Dia dos Namorados de 2005"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_LOJA}
            objetos={{ panela: <Panela /> }}
            ambiente="ventilador"
            apagar={fusao ? 'rgba(7,9,13,0.55)' : null}
        >
            <Loja2005
                alvo={alvos.alvo}
                helloFala={r.falante === 'hello'}
                tela={n >= 4 ? 'ok' : 'dobro'}
                quadro={false}
                namorados
                imprimindo={n <= 2}
            />
        </Estagio>
    );
}

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const tela: TelaDoCoworking = calmo || n >= 26 ? 'pronto' : n >= 19 ? 'debounce' : 'abas';
    const quadro: QuadroDoCoworking = calmo ? 'resolvido' : n >= 21 ? 'explicado' : 'riscado';
    const apagar = r.pausa && /fade/i.test(r.pausa) ? '#07090D' : null;
    return (
        <Estagio
            rotulo="Coworking de tijolo aparente em junho de 2015, com vinte abas abertas no monitor"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_COWORKING}
            ambiente="cafe"
            apagar={apagar}
            calmo={calmo}
        >
            <Coworking2015 alvo={alvos.alvo} helloFala={r.falante === 'hello'} tela={tela} quadro={quadro} />
        </Estagio>
    );
}
