import Faixas from '../comum/Faixas';
import Laboratorio, { TELA_LAB } from '../comum/Laboratorio';
import Quadro from '../comum/Quadro';
import Tela from '../comum/Tela';
import Tunel from '../comum/Tunel';
import { Caderno, CaixaFragil, Calendario, Caneca, Janela, PC1985, Planta, Relogio, Teclado } from '../comum/objetos';
import { sons } from '../comum/somAbertura';
import { digitado, janela, janelaSuave, limitar, misturar, misturarCor } from '../comum/tempo';
import { useIda } from '../comum/useIda';
import { useMarcos } from '../comum/useMarcos';

/** Duração da ida da abertura, em segundos. */
export const DURACAO_IDA_ABERTURA = 30;

const CADERNO = ['MOV  AX, 7', 'ADD  AX, 5', '; quanto dá?', '', 'hello, world'];

const BOLHAS = Array.from({ length: 14 }, (_, i) => ({ dx: (i - 7) * 26, alt: 120 + ((i * 53) % 90), atraso: (i % 5) * 0.06 }));

/** Ida da abertura: 1984 → 1985. O caderno, três semanas, a caixa FRÁGIL, o boot e o túnel verde. */
export default function IdaAbertura({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const D = DURACAO_IDA_ABERTURA;
    const { t, pular, terminou } = useIda(D, reduzir, onIdaFim);

    useMarcos(t, [
        [0.6, sons.tecla],
        [1.4, sons.tecla],
        [10.0, sons.sininho],
        [11.2, sons.pancada],
        [12.0, () => sons.chiado(0.5)],
        [15.4, sons.estalo],
        [19.0, sons.bipe],
        [21.2, () => sons.whoosh(6.5)],
        ...Array.from({ length: 14 }, (_, i) => [16.3 + i * 0.19, sons.tique] as [number, () => void]),
    ]);

    // ---------- fases ----------
    const noTunel = t >= 22.4 && t < 28.6;
    const noLab = t >= 28.0;

    // Dias e noites: 5 a 10 s, três voltas de céu.
    const dias = janela(t, 4.6, 9.6);
    const ciclo = (Math.sin(dias * Math.PI * 6 - Math.PI / 2) + 1) / 2; // 0 noite, 1 dia
    const ceu = dias > 0 && dias < 1 ? misturarCor('#141A3C', '#A9BEDD', ciclo) : '#141A3C';
    const escuridao = misturar(0.46, 0.05, dias > 0 && dias < 1 ? ciclo : 0);
    const minutosCorridos = 23 * 60 + 10 + dias * 60 * 24 * 3;
    const hh = Math.floor(minutosCorridos / 60) % 24;
    const mm = Math.floor(minutosCorridos % 60);
    const mesNovo = t > 8.4;

    // Caixa: cai 10,3–11,2, abre 11,8–12,8, o PC sobe 13–14,6, a caixa sai 14–15.
    const queda = janela(t, 10.3, 11.2);
    const quique = queda < 1 ? queda * queda : 1 + Math.sin(janela(t, 11.2, 11.7) * Math.PI) * -0.04;
    const caixaY = misturar(-420, 356, quique);
    const abre = janelaSuave(t, 11.8, 12.8);
    const sobe = janelaSuave(t, 13, 14.6);
    const caixaSai = janelaSuave(t, 14.0, 15.0);
    const pcVisivel = t >= 12.9;

    // Boot: 15,4 liga, 15,5–16,2 aquece o tubo, 16,3–19 conta memória.
    const ligado = t >= 15.4;
    const aquece = janela(t, 15.5, 16.2);
    const mem = Math.round(janela(t, 16.3, 18.9) * 256);
    const linhasBoot = t < 16.2 ? [] : t < 19 ? ['MEMORIA', `${String(mem).padStart(3, '0')}K`] : ['MEMORIA', '256K OK', '', 'A>'];

    // Câmera: começa colada no caderno, abre o quarto, depois mergulha na tela.
    const abreQuarto = janelaSuave(t, 3.0, 5.6);
    const chegaTela = janelaSuave(t, 19.4, 22.4);
    let camera = { x: misturar(745, 640, abreQuarto), y: misturar(640, 380, abreQuarto), s: misturar(2.7, 1, abreQuarto) };
    if (t > 19.4) {
        const mergulho = chegaTela * chegaTela;
        camera = { x: 640, y: misturar(380, 300, chegaTela), s: misturar(1, 6.2, mergulho) };
    }
    const tremor = t > 11.2 && t < 11.6 ? Math.sin(t * 90) * 6 * (1 - janela(t, 11.2, 11.6)) : 0;

    // Faixas: ano e frase acompanham o calendário.
    const ano = mesNovo ? 1985 : 1984;
    const frase = t < 9.4 ? 'Ainda não tem computador em casa. O programa fica no caderno.' : 'O PC é nacional. O código vem da revista, digitado linha por linha.';
    const fraseVisivel = (t > 1 && t < 8.9) || t > 10.2;

    if (reduzir || terminou) {
        return (
            <Quadro rotulo="Laboratório do departamento em 1985, com o XT nacional ligado" reduzir botaoSom={false} sobre={<Faixas ano={1985} extensao="asm" corExtensao="#5CFF8F" frase="O PC é nacional. O código vem da revista, digitado linha por linha." mostrarFrase onPular={pular} rotuloPular="Continuar" />}>
                <Laboratorio ano={1985} luz="manha" hora={[8, 0]} mes="JAN" plastico tela={<Tela id="ida-fim" {...TELA_LAB[1985]} fundo="#07130B" cor="#4FD977" linhas={['A>']} tamanho={28} />} />
            </Quadro>
        );
    }

    return (
        <Quadro
            rotulo="Viagem de 1984 a 1985: o caderno, a caixa do primeiro PC e o boot da tela verde"
            reduzir={false}
            camera={noTunel || noLab ? { x: 640, y: 400, s: 1 } : camera}
            cameraDireta
            botaoSom={false}
            sobre={<Faixas ano={ano} extensao="asm" corExtensao="#5CFF8F" frase={frase} mostrarFrase={fraseVisivel} onPular={pular} />}
        >
            {!noTunel && !noLab && (
                <g transform={`translate(0 ${tremor - 60})`}>
                    {/* quarto de 1984 (quarto-1984.svg redesenhado) */}
                    <rect width="1280" height="600" fill="#6B4A32" />
                    {Array.from({ length: 17 }, (_, i) => (
                        <rect key={i} x={i * 80} y="0" width="3" height="600" fill="#573A26" />
                    ))}
                    <Janela x={90} y={110} w={200} h={230} ceu={ceu} cidade estrelas={ciclo < 0.4} />
                    <Relogio x={1120} y={170} horas={hh} minutos={mm} />
                    <g key={mesNovo ? 'jan' : 'dez'} style={{ animation: 'hp-entra .35s ease both' }}>
                        <Calendario x={890} y={110} mes={mesNovo ? 'JAN' : 'DEZ'} ano={mesNovo ? 1985 : 1984} />
                    </g>
                    <rect y="600" width="1280" height="200" fill="#8A5A34" />
                    <rect y="600" width="1280" height="8" fill="#5E3B20" />
                    <Planta x={226} y={560} folhas={dias > 0.5 ? 3 : 2} />
                    {/* prateleira com livros e o pôster do foguete (quarto-1985.svg) */}
                    <rect x="1050" y="420" width="200" height="10" fill="#5E3B20" />
                    {[
                        [1066, 372, 16, '#7D2F3A'],
                        [1084, 380, 14, '#2F4A7D'],
                        [1100, 376, 18, '#D9CFAE'],
                        [1120, 384, 12, '#3E7D4A'],
                        [1134, 370, 20, '#E8785A'],
                    ].map(([x, y, w, c]) => (
                        <rect key={x as number} x={x as number} y={y as number} width={w as number} height={420 - (y as number)} fill={c as string} />
                    ))}
                    <g transform="translate(340 120) rotate(-2)">
                        <rect width="150" height="200" fill="#EFE3C2" />
                        <path d="M75 30Q100 70 92 130H58Q50 70 75 30z" fill="#D9533B" />
                        <path d="M58 110L40 150H60zM92 110L110 150H90z" fill="#2F4A7D" />
                        <circle cx="75" cy="80" r="10" fill="#EFE3C2" />
                        <path d="M62 140L75 176L88 140z" fill="#FFB23E" />
                    </g>
                    <Caneca x={1010} y={548} />

                    {/* caixa FRÁGIL e o PC saindo dela */}
                    {t > 10.2 && (
                        <g transform={`translate(0 ${caixaSai * 420})`} opacity={1 - caixaSai}>
                            <CaixaFragil x={452} y={caixaY - 30} abertura={abre} />
                            {abre > 0.2 &&
                                BOLHAS.map((b, i) => {
                                    const p = limitar((abre - 0.2 - b.atraso) / 0.8);
                                    return <circle key={i} cx={640 + b.dx * p * 1.4} cy={caixaY - 10 - b.alt * Math.sin(p * Math.PI)} r={6} fill="#FFFFFF" opacity={0.7 * (1 - p)} />;
                                })}
                        </g>
                    )}
                    {pcVisivel && (
                        <g transform={`translate(0 ${misturar(260, 0, sobe)})`} opacity={limitar(sobe * 3)}>
                            <PC1985
                                x={430}
                                y={236}
                                led={ligado}
                                tela={
                                    ligado ? (
                                        <g transform={`translate(0 ${124 * (1 - Math.max(0.01, aquece))}) scale(1 ${Math.max(0.01, aquece)})`}>
                                            <Tela id="ida-boot" x={97} y={36} w={226} h={176} fundo="#07130B" cor="#4FD977" linhas={linhasBoot} tamanho={28} cursor={t > 19} />
                                        </g>
                                    ) : null
                                }
                            />
                            <Teclado x={455} y={632} />
                        </g>
                    )}
                    {/* luz do quarto */}
                    <rect width="1280" height="800" fill="#070A1C" opacity={ligado ? Math.max(0.05, escuridao * 0.4) : escuridao} pointerEvents="none" />
                    {ligado &&
                        [1, 0.7, 0.45].map((k) => <circle key={k} cx={640} cy={360} r={misturar(60, 300, aquece) * k} fill="#5CFF8F" opacity={0.035} />)}

                    {/* caderno: escrito à mão no começo; some quando a caixa chega */}
                    <g opacity={1 - janela(t, 10.4, 11.0)}>
                        <g transform="translate(630 612) rotate(-2)">
                            <Caderno x={0} y={0} w={240} h={110} linhas={CADERNO.map((l, i) => digitado(l, janela(t, 0.4 + i * 0.6, 0.9 + i * 0.6)))} />
                            {t < 3.6 && <Caneta t={t} />}
                        </g>
                    </g>
                </g>
            )}

            {noTunel && (
                <Tunel
                    u={t - 22.4}
                    dur={6.2}
                    fundo="#07130B"
                    cor="#5CFF8F"
                    estilo="crt"
                    fonte="'VT323', 'IBM Plex Mono', monospace"
                    fichas={['MOV', 'AX', 'INT 21h', 'LOOP', 'JCXZ', '0078', 'ADD', 'CX', 'A>', '256K', 'DEBUG', 'MASM', 'hello', 'PUSH', 'RET', 'FFFF']}
                    letreiro="16 JAN 1985 · 08:00"
                    corLetreiro="#D8FFE3"
                    seed={1984}
                />
            )}

            {noLab && (
                <g opacity={janela(t, 28.0, 29.2)}>
                    <Laboratorio ano={1985} luz="manha" hora={[8, 0]} mes="JAN" plastico tela={<Tela id="ida-lab" {...TELA_LAB[1985]} fundo="#07130B" cor="#4FD977" linhas={['A>']} tamanho={28} />} />
                </g>
            )}
            {noLab && <rect width="1280" height="800" fill="#5CFF8F" opacity={0.85 * (1 - janela(t, 28.0, 28.6))} />}
            {t > 27.6 && t < 28.0 && <rect width="1280" height="800" fill="#D8FFE3" opacity={janela(t, 27.6, 28.0)} />}
        </Quadro>
    );
}

/** Caneta que acompanha a escrita do caderno. */
function Caneta({ t }: { t: number }) {
    const li = Math.min(CADERNO.length - 1, Math.max(0, Math.floor((t - 0.4) / 0.6)));
    const p = janela(t, 0.4 + li * 0.6, 0.9 + li * 0.6);
    const x = 26 + (CADERNO[li] ?? '').length * 7.2 * p;
    const y = 19 + li * 16;
    return (
        <g transform={`translate(${x} ${y})`}>
            <path d="M0 0L6 -6L60 -60L54 -66L0 -12z" fill="#2F4A7D" />
            <path d="M0 0L6 -6L0 -12z" fill="#101218" />
        </g>
    );
}
