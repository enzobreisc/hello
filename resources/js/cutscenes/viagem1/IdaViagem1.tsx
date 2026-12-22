import Faixas from '../abertura/comum/Faixas';
import Laboratorio, { TELA_LAB } from '../abertura/comum/Laboratorio';
import Quadro from '../abertura/comum/Quadro';
import Tela from '../abertura/comum/Tela';
import TelaTurbo from '../abertura/comum/TelaTurbo';
import Tunel from '../abertura/comum/Tunel';
import { Disquete525, PC1985, PC1989 } from '../abertura/comum/objetos';
import { sons } from '../abertura/comum/som';
import { janela, janelaSuave, misturar, misturarCor } from '../abertura/comum/tempo';
import { useIda } from '../abertura/comum/useIda';
import { useMarcos } from '../abertura/comum/useMarcos';

export const DURACAO_IDA_VIAGEM1 = 32;

/**
 * Etiqueta da revista: só a moeda muda (cruzeiro em 1985, cruzado a partir de 1986, cruzado novo
 * depois do Plano Verão, em 1989). Sem valores: preços de época ainda não têm fonte conferida
 * (docs/dialogos/README.md, Pendências).
 */
const PRECOS: Array<[number, string, number]> = [
    [1985, 'Cr$', 4.0],
    [1986, 'Cz$', 6.0],
    [1989, 'NCz$', 11.4],
];

const FRASE = 'O programa cabe em um disquete e passa de mão em mão.';

/** Ida da viagem 1: o XT desliga, quatro anos passam na bancada, o disquete entra e a tela fica azul. */
export default function IdaViagem1({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const D = DURACAO_IDA_VIAGEM1;
    const { t, pular, terminou } = useIda(D, reduzir, onIdaFim);

    useMarcos(t, [
        [2.6, sons.estalo],
        [6.0, sons.tique],
        [7.8, sons.tique],
        [9.6, sons.tique],
        [11.4, sons.tique],
        [12.4, () => sons.whoosh(1)],
        [16.6, sons.disquete],
        [17.6, sons.disquete],
        [22.0, sons.bipe],
        [24.0, () => sons.whoosh(6)],
        ...Array.from({ length: 16 }, (_, i) => [19.4 + i * 0.15, sons.tique] as [number, () => void]),
    ]);

    // ---------- 0–3,4: a tela verde de 1985 e o colapso do tubo ----------
    const colapso = janela(t, 2.6, 3.3);
    // ---------- 4–12: os anos na bancada ----------
    const anos = janela(t, 4.0, 11.8);
    const ciclo = (Math.sin(anos * Math.PI * 8 - Math.PI / 2) + 1) / 2;
    const anoAtual = t < 4 ? 1985 : Math.min(1989, 1985 + Math.floor(janela(t, 4.0, 11.6) * 4.999));
    const preco = [...PRECOS].reverse().find(([, , q]) => t >= q)?.[1] ?? PRECOS[0]![1];
    const ceuBase = anos < 1 ? misturarCor('#141A3C', '#A9BEDD', ciclo) : '#EC9258';
    // ---------- 12–14,5: troca de máquina ----------
    const sai = janelaSuave(t, 12.0, 13.4);
    const entra = janelaSuave(t, 12.9, 14.4);
    // ---------- 14,5–19: o disquete ----------
    const disco = janela(t, 14.6, 19.2);
    const voo = janelaSuave(t, 14.6, 16.4);
    const insere = janelaSuave(t, 17.4, 18.4);
    // ---------- 19–23,6: boot ----------
    const mem = Math.round(janela(t, 19.4, 21.8) * 640);
    const boot = t < 19.2 ? [] : t < 21.9 ? ['MEMORIA', `${String(mem).padStart(3, '0')}K`] : t < 22.6 ? ['MEMORIA 640K OK', 'DISCO A: OK'] : ['MEMORIA 640K OK', 'DISCO A: OK', '', 'A:\\>TC HELLO.C'];
    const ide = t >= 23.0;
    // ---------- câmera ----------
    let camera = { x: 870, y: 312, s: 2.5 }; // colado no XT
    if (t > 3.4 && t < 14.6) {
        const abre = janelaSuave(t, 3.4, 5.0);
        camera = { x: misturar(870, 640, abre), y: misturar(312, 420, abre), s: misturar(2.5, 1, abre) };
    } else if (t >= 14.6 && t < 19.2) {
        camera = { x: 640, y: 432, s: 1 };
    } else if (t >= 19.2) {
        const perto = janelaSuave(t, 19.2, 20.4);
        const mergulho = janelaSuave(t, 22.8, 24.4);
        camera = { x: misturar(640, 840, perto), y: misturar(420, 312, perto), s: misturar(1, 2.2, perto) * misturar(1, 3.2, mergulho * mergulho) };
    }

    const noTunel = t >= 24.4 && t < 30.6;
    const noLab = t >= 30.0;
    const ano = noTunel || noLab ? 1989 : anoAtual;
    const fraseVisivel = t > 12.5;

    if (reduzir || terminou) {
        return (
            <Quadro rotulo="Laboratório em dezembro de 1989, fim de tarde, com o PC novo e a tela azul" reduzir botaoSom={false} sobre={<Faixas ano={1989} extensao="c" corExtensao="#C9C6BC" frase={FRASE} mostrarFrase onPular={pular} rotuloPular="Continuar" />}>
                <Laboratorio ano={1989} luz="tarde" hora={[17, 40]} mes="DEZ" tela={<TelaTurbo {...TELA_LAB[1989]} titulo="HELLO.C" linhas={['main()', '{', '  printf("hello, world\\n");', '}']} status="F1 Ajuda  F9 Compilar" />} />
            </Quadro>
        );
    }

    return (
        <Quadro
            rotulo="Viagem de 1985 a 1989: a tela verde desliga, os anos passam, o disquete entra e a tela fica azul"
            reduzir={false}
            camera={noTunel || noLab ? { x: 640, y: 400, s: 1 } : camera}
            cameraDireta
            botaoSom={false}
            sobre={<Faixas ano={ano} extensao={ano >= 1989 && t > 12.5 ? 'c' : 'asm'} corExtensao={ano >= 1989 && t > 12.5 ? '#C9C6BC' : '#5CFF8F'} frase={FRASE} mostrarFrase={fraseVisivel} onPular={pular} />}
        >
            {!noTunel && !noLab && (
                <g>
                    <Laboratorio
                        ano={1985}
                        luz={anos >= 1 ? 'tarde' : t < 4 ? 'chuva' : 'manha'}
                        hora={[anos >= 1 ? 17 : 22, anos >= 1 ? 40 : 10]}
                        mes={anoAtual === 1989 ? 'DEZ' : 'JAN'}
                        precoRevista={preco}
                        anoCalendario={anoAtual}
                        ceu={anos > 0 && anos < 1 ? ceuBase : undefined}
                        semPC
                        breu={t < 4 ? 0.75 : 0}
                        tela={null}
                    />
                    {anos > 0 && anos < 1 && <rect width="1280" height="800" fill="#070A1C" opacity={(1 - ciclo) * 0.35} />}
                    {/* o XT sai para a direita, o PC de 1989 entra pela esquerda */}
                    <g transform={`translate(${sai * 900} 0)`} opacity={1 - sai}>
                        <PC1985
                            x={660}
                            y={156}
                            tela={
                                <g transform={`translate(0 ${124 * colapso}) scale(1 ${Math.max(0.01, 1 - colapso)})`} opacity={t > 3.3 ? 0 : 1}>
                                    <Tela id="v1-xt" x={97} y={36} w={226} h={176} fundo="#07130B" cor="#4FD977" linhas={['AX=0078', '= 120', '', 'A>']} tamanho={32} cursor={t < 2.6} />
                                </g>
                            }
                            led={t < 2.6}
                        />
                    </g>
                    {t > 3.2 && t < 3.5 && <rect x="700" y="300" width="300" height="2" fill="#D8FFE3" opacity={1 - janela(t, 3.2, 3.5)} />}
                    {entra > 0 && (
                        <g transform={`translate(${(1 - entra) * -1000} 0)`}>
                            <PC1989
                                x={600}
                                y={132}
                                led={insere >= 1 && t < 19.6}
                                tela={
                                    t >= 19.2 ? (
                                        ide ? (
                                            <g opacity={janela(t, 23.0, 23.4)}>
                                                <TelaTurbo x={100} y={38} w={280} h={220} titulo="HELLO.C" linhas={['#include <stdio.h>', '', 'main()', '{', '  printf("hello, world\\n");', '}']} status="F1 Ajuda  F9 Compilar" destaque={4} />
                                            </g>
                                        ) : (
                                            <Tela id="v1-boot" x={100} y={38} w={280} h={220} fundo="#0B0D12" cor="#C9C6BC" linhas={boot} tamanho={26} raio={0} />
                                        )
                                    ) : null
                                }
                            />
                        </g>
                    )}
                    {/* o disquete: entra girando e desce na fenda do drive */}
                    {disco > 0 && insere < 1 && (
                        <g transform={`translate(${misturar(380, 970, insere)} ${misturar(misturar(-200, 300, voo), 470, insere)}) scale(${misturar(1.1, 0.25, insere)} ${misturar(1.1, 0.06, insere)})`}>
                            <Disquete525 x={0} y={0} etiqueta="hello.c" giro={t * 140} />
                        </g>
                    )}
                    {disco > 0 && insere < 1 && t > 15.6 && t < 17.4 && (
                        <text x="380" y="430" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="20" fontWeight="600" fill="#F2F0E8">
                            360 KB · 5¼
                        </text>
                    )}
                </g>
            )}
            {noTunel && (
                <Tunel
                    u={t - 24.4}
                    dur={6.2}
                    fundo="#0000A8"
                    cor="#FFFF55"
                    destaque="#A8A8A8"
                    estilo="janela-dupla"
                    fonte="'VT323', 'IBM Plex Mono', monospace"
                    fichas={['#include <stdio.h>', 'main()', 'printf', '"hello, world\\n"', 'malloc', 'free(p)', 'realloc', 'NULL', '*p', '{ }', 'int', 'return 0;', 'A:\\>', '640K']}
                    letreiro="DEZ 1989 · 17:40"
                    corLetreiro="#FFFFFF"
                    seed={1989}
                />
            )}
            {noLab && (
                <g opacity={janela(t, 30.0, 31.2)}>
                    <Laboratorio ano={1989} luz="tarde" hora={[17, 40]} mes="DEZ" quadro="" tela={<TelaTurbo {...TELA_LAB[1989]} titulo="HELLO.C" linhas={['main()', '{', '  printf("hello, world\\n");', '}']} status="F1 Ajuda  F9 Compilar" />} />
                </g>
            )}
            {noLab && <rect width="1280" height="800" fill="#FFFFFF" opacity={0.8 * (1 - janela(t, 30.0, 30.6))} />}
        </Quadro>
    );
}
