import type { PalcoProps } from '../palco';
import Estagio, { useAlvos, type Foco } from '../final/comum/Estagio';
import { useNumeroDoNo } from '../final/comum/ordem';
import { useReacoes } from '../final/comum/reacoes';
import Agencia2000 from './Agencia2000';
import Ida from './Ida';
import Loja2005, { type TelaDaLoja } from './Loja2005';
import { Cracha2000, TelaDoCelular, Xerox } from './objetos';

const FOCOS: Record<string, Foco> = {
    quadro: { x: 946, y: 168, s: 2.3 },
    tela: { x: 640, y: 360, s: 1.7 },
    relogio: { x: 1120, y: 190, s: 2.4 },
};

/** Viagem 3: da agência de 2000 (PHP, linha discada) à loja virtual de 2005 (SQL, banda larga). */
export default function PalcoViagem3({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <Ida reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(r.no);
    const luzApagada = n >= 12 || /apaga a luz/i.test(r.acao ?? '');
    const fusao = !!r.tela && /fus/i.test(r.tela);
    return (
        <Estagio
            rotulo="Agência de sites no recesso de fim de ano de 2000, de noite"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS}
            objetos={{ 'crachá': <Cracha2000 /> }}
            ambiente="ventilador"
            apagar={fusao ? 'rgba(7,9,13,0.55)' : null}
        >
            <Agencia2000 alvo={alvos.alvo} helloFala={r.falante === 'hello'} luzApagada={luzApagada} fusao={fusao} />
        </Estagio>
    );
}

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const quadro = calmo || n >= 22;
    const tela: TelaDaLoja = calmo || n >= 29 ? 'create' : n >= 22 ? 'sql' : 'erros';
    const vibra = !calmo && (n <= 2 || /vibra/i.test(r.som ?? ''));
    const apagar = r.pausa && /fade/i.test(r.pausa) ? '#07090D' : null;
    return (
        <Estagio
            rotulo="Escritório da loja virtual de utensílios, nos fundos de um galpão, em novembro de 2005"
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS}
            objetos={{ celular: <TelaDoCelular />, xerox: <Xerox /> }}
            ambiente="ventilador"
            apagar={apagar}
            calmo={calmo}
        >
            <Loja2005 alvo={alvos.alvo} helloFala={r.falante === 'hello'} tela={tela} quadro={quadro} celularVibra={vibra} />
        </Estagio>
    );
}
