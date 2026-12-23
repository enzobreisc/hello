import '../comum/quadro.css';

import type { Lugares } from '../comum/conversa';
import Estagio, { useAlvos, type Foco } from '../comum/Estagio';
import Laboratorio, { TELA_LAB } from '../comum/Laboratorio';
import { Caderno, CaixaDeDisquetes } from '../comum/objetos';
import { PostIt } from '../comum/extras';
import { useReacoes } from '../comum/reacoes';
import Tela from '../comum/Tela';
import TelaTurbo from '../comum/TelaTurbo';
import { useNumeroDoNo } from '../comum/useNumeroDoNo';
import type { PalcoProps } from '../palco';
import { LUGARES_LAB_1985 } from '../ponte_asm_sql/Palco';
import IdaViagem1 from './IdaViagem1';
import { FolhaDaDalva, PaginaDoKR } from './objetos';

const FOCOS_1985: Record<string, Foco> = {
    tela: { x: 870, y: 280, s: 2.4 },
    caderno: { x: 495, y: 520, s: 2 },
};
const FOCOS_1989: Record<string, Foco> = {
    tela: { x: 840, y: 280, s: 2.2 },
    quadro: { x: 468, y: 185, s: 2 },
    chapeu: { x: 1100, y: 360, s: 1.6 },
};

/** Conversa no laboratório de 1989: a Vânia do lado do quadro, o Seu Orestes do lado do calendário; o PC no meio. */
export const LUGARES_LAB_1989: Lugares = {
    esquerda: { x: 420, y: 524 },
    direita: { x: 1110, y: 524 },
    hello: { x: 720, y: 200, lado: 'esquerda', foco: { x: 830, y: 320, s: 1.12 } },
    helloCheio: { x: 840, y: 420 },
    preferidos: { vania: 'esquerda', orestes: 'direita' },
};

/** Palco da viagem 1 (1985 → 1989): o relatório do festival na chuva, a ida dos disquetes e o laboratório do Turbo C. */
export default function PalcoViagem1({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    if (cena === 'ida') return <IdaViagem1 reduzir={reduzirMovimento} onIdaFim={onIdaFim} />;
    if (cena === 'saida') return <Saida evento={evento} reduzir={reduzirMovimento} />;
    return <Chegada evento={evento} reduzir={reduzirMovimento} calmo={cena === 'cartoes'} />;
}

const RELATORIO = ['ROCK IN RIO 85', 'TOTAL: 65000', 'ORDENS: 120', 'A>'];

function Saida({ evento, reduzir }: { evento: PalcoProps['evento']; reduzir: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(r.no);
    const helloFala = r.falante === 'hello';
    // s15: quatro anos num salto; a sala escurece antes da ida
    const salto = n >= 15;
    return (
        <Estagio
            rotulo="Laboratório do departamento na segunda, 16 de dezembro de 1985, 17:58, com chuva no vidro e o relatório do festival no XT"
            hora={17.97}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_1985}
            objetos={{ folha: <FolhaDaDalva /> }}
            ambiente="chuva"
            apagar={salto ? 'rgba(7,9,13,0.6)' : null}
            lugares={LUGARES_LAB_1985}
        >
            <g className={reduzir ? 'hp-reduzir' : undefined}>
                <Laboratorio
                    ano={1985}
                    luz="chuva"
                    hora={[17, 58]}
                    mes="DEZ"
                    breu={salto ? 0.6 : 0}
                    tela={
                        <g ref={alvos.alvo('tela')}>
                            <Tela
                                id="v1-saida"
                                {...TELA_LAB[1985]}
                                fundo="#07130B"
                                cor="#4FD977"
                                tamanho={28}
                                linhas={RELATORIO}
                                cursor={n >= 13 ? 'pequeno' : true}
                                tremendo={helloFala && (r.emocao === 'surpreso' || r.emocao === 'empolgado')}
                                brilho={helloFala ? 1 : 0.3}
                            />
                        </g>
                    }
                    personagens={helloFala ? [1, 0.72, 0.5].map((k) => <circle key={k} cx={870} cy={280} r={230 * k} fill="#5CFF8F" opacity={0.05} />) : null}
                    naMesa={
                        <>
                            {n >= 2 ? <PostIt x={816} y={438} largura={60} giro={-7} cor="#A8D8B9" texto={['asm-5', 'ok!']} /> : null}
                            <g transform="translate(380 470) rotate(-3)" ref={alvos.alvo('caderno')}>
                                <Caderno x={0} y={0} w={230} h={112} linhas={['asm-1  soma     ok', 'asm-2  inverte  ok', 'asm-3  decimal  ok', 'asm-4  fatorial ok', 'asm-5  festival ok']} />
                            </g>
                        </>
                    }
                />
            </g>
        </Estagio>
    );
}

const VETOR = ['#include <stdlib.h>', '', 'p = realloc(p, n * 2);', 'if (p == NULL) {', '  /* guarde o velho */', '}'];

function Chegada({ evento, reduzir, calmo }: { evento: PalcoProps['evento']; reduzir: boolean; calmo: boolean }) {
    const r = useReacoes(evento);
    const alvos = useAlvos();
    const n = useNumeroDoNo(calmo ? null : r.no);
    const helloFala = r.falante === 'hello';
    // c22: a missão vai para o quadro e para a tela
    const missao = calmo || n >= 22;
    const tremendo = helloFala && (r.emocao === 'panico' || r.emocao === 'surpreso');
    return (
        <Estagio
            rotulo="Laboratório na segunda, 6 de novembro de 1989, 17:40: ventilador de teto, disquetes na mesa e quadro-negro"
            hora={17.67}
            reacoes={r}
            reduzir={reduzir}
            alvos={alvos}
            focos={FOCOS_1989}
            objetos={{ 'página': <PaginaDoKR /> }}
            ambiente="ventilador"
            calmo={calmo}
            lugares={LUGARES_LAB_1989}
        >
            <g className={reduzir ? 'hp-reduzir' : undefined}>
                <Laboratorio
                    ano={1989}
                    luz="tarde"
                    hora={[17, 40]}
                    mes="NOV"
                    quadro={missao ? 'realloc' : 'C'}
                    radioTocando={n <= 1}
                    tela={
                        <g ref={alvos.alvo('tela')}>
                            {missao ? (
                                <TelaTurbo {...TELA_LAB[1989]} titulo="VETOR.C" linhas={VETOR} status="F1 Ajuda  F9 Compilar" destaque={2} brilho={helloFala ? 1 : 0} tremendo={tremendo} />
                            ) : (
                                <Tela id="v1-chegada" {...TELA_LAB[1989]} fundo="#0B0D12" cor="#C9C6BC" tamanho={30} raio={0} linhas={['C:\\>CD TC', 'A:\\>']} cursor tremendo={tremendo} brilho={helloFala ? 1 : 0.3} />
                            )}
                        </g>
                    }
                    personagens={helloFala ? [1, 0.72, 0.5].map((k) => <circle key={k} cx={840} cy={280} r={240 * k} fill="#C9C6BC" opacity={0.06} />) : null}
                    naMesa={<CaixaDeDisquetes x={190} y={452} etiquetas={['TC DISCO 1', 'TC DISCO 2', 'hello.c', 'EXEMPLOS', 'VETOR.C']} />}
                />
            </g>
        </Estagio>
    );
}
