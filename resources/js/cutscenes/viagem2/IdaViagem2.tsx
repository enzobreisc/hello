import Faixas from '../abertura/comum/Faixas';
import Quadro from '../abertura/comum/Quadro';
import Tunel from '../abertura/comum/Tunel';
import { Disquete525, Relogio } from '../abertura/comum/objetos';
import { sons } from '../abertura/comum/som';
import { janela, janelaSuave, misturar } from '../abertura/comum/tempo';
import { useIda } from '../abertura/comum/useIda';
import { useMarcos } from '../abertura/comum/useMarcos';
import Agencia, { JanelaHello, TELA_AGENCIA } from './Agencia';
import { CD, Disquete35, JanelaBisel } from './objetos2000';

export const DURACAO_IDA_VIAGEM2 = 34;

const FRASE = 'Depois da meia-noite, a internet custa um pulso só.';

/** Ano e memória do Hello durante a troca de mídia (0–9 s). */
const MARCOS_DE_MIDIA: Array<[number, number, string]> = [
    [0, 1989, '640k'],
    [3.0, 1991, '4 mega'],
    [4.0, 1993, '4 mega'],
    [5.0, 1995, '16 mega'],
    [6.2, 1997, '16 mega'],
    [7.4, 1999, '64 mega'],
    [8.4, 2000, '64 mega'],
];

/** Ida da viagem 2: o disquete vira CD, o relógio passa da meia-noite e o modem disca a 56.000 bps. */
export default function IdaViagem2({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const D = DURACAO_IDA_VIAGEM2;
    const { t, pular, terminou } = useIda(D, reduzir, onIdaFim);

    useMarcos(t, [
        [0.3, sons.disquete],
        [3.0, () => sons.whoosh(0.5)],
        [5.0, () => sons.whoosh(0.5)],
        [11.6, sons.tique],
        [12.0, sons.bipe],
        [13.4, () => sons.discar('0800123456')],
        [16.2, sons.ocupado],
        [17.8, () => sons.discar('0800123456')],
        [19.6, sons.handshake],
        [24.6, () => sons.whoosh(6)],
    ]);

    // ---------- A: mídias (0–9 s) ----------
    const [, anoMidia, memoria] = [...MARCOS_DE_MIDIA].reverse().find(([q]) => t >= q) ?? MARCOS_DE_MIDIA[0]!;
    const flip1 = janela(t, 2.7, 3.3);
    const flip2 = janela(t, 4.7, 5.3);
    const escalaX = (f: number) => Math.abs(Math.cos(f * Math.PI));
    const midia = t < 3.0 ? '525' : t < 5.0 ? '35' : 'cd';
    const giro = midia === 'cd' ? t * 520 : t * 90;
    const sxMidia = midia === '525' ? escalaX(flip1) : midia === '35' ? (t < 3.3 ? escalaX(flip1) : escalaX(flip2)) : t < 5.3 ? escalaX(flip2) : 1;
    const voaCD = janelaSuave(t, 7.6, 9.2);
    // ---------- B: agência, meia-noite (9–13 s) ----------
    const naAgencia = t >= 8.8 && t < 26.0;
    const iris = janelaSuave(t, 8.8, 9.8);
    const minuto = Math.min(60 * 24, 23 * 60 + 57 + Math.floor(janela(t, 9.6, 12.0) * 3.999));
    const meiaNoite = minuto >= 24 * 60 || t >= 12.0;
    // ---------- C: discagem (13–24 s) ----------
    const fase = t < 13.2 ? null : t < 16.2 ? 'discando' : t < 17.8 ? 'ocupado' : t < 19.6 ? 'rediscando' : t < 22.2 ? 'negociando' : 'conectado';
    const modemAtivo = fase === 'discando' || fase === 'rediscando' || fase === 'negociando';
    // ---------- câmera ----------
    const tela = { x: TELA_AGENCIA.x + TELA_AGENCIA.w / 2, y: TELA_AGENCIA.y + TELA_AGENCIA.h / 2 };
    let camera = { x: 640, y: 432, s: 1 };
    if (naAgencia) {
        const aproxima = janelaSuave(t, 12.4, 13.6);
        const mergulho = janelaSuave(t, 23.8, 26.0);
        camera = {
            x: misturar(640, misturar(880, tela.x, mergulho), aproxima),
            y: misturar(400, misturar(360, tela.y + 20, mergulho), aproxima),
            s: misturar(1, 1.6, aproxima) * misturar(1, 4.2, mergulho * mergulho),
        };
    }
    const noTunel = t >= 26.0 && t < 32.4;
    const noFim = t >= 31.8;
    const ano = t < 9 ? anoMidia : 2000;
    const extensao = t < 9 && anoMidia < 1995 ? 'c' : 'php';

    if (reduzir || terminou) {
        return (
            <Quadro rotulo="Agência de sites em agosto de 2000, de madrugada, com o modem conectado" reduzir botaoSom={false} sobre={<Faixas ano={2000} extensao="php" corExtensao="#8AA6FF" frase={FRASE} mostrarFrase onPular={pular} rotuloPular="Continuar" />}>
                <Agencia modemAtivo={false} conectado tela={<JanelaHello linhas={['memória: 64 mega', 'conectado a 56.000 bps']} tremendo={false} />} />
            </Quadro>
        );
    }

    return (
        <Quadro
            rotulo="Viagem de 1989 a 2000: o disquete vira CD, o relógio passa da meia-noite e o modem disca"
            reduzir={false}
            camera={noTunel || noFim ? { x: 640, y: 400, s: 1 } : camera}
            cameraDireta
            botaoSom={false}
            sobre={<Faixas ano={ano} extensao={extensao} corExtensao={extensao === 'c' ? '#C9C6BC' : '#8AA6FF'} frase={FRASE} mostrarFrase={t > 11.8} onPular={pular} />}
        >
            {/* A: as mídias passando de mão em mão */}
            {t < 9.8 && (
                <g>
                    <rect width="1280" height="800" fill="#07090D" />
                    {[1, 0.7, 0.45].map((k) => (
                        <circle key={k} cx="640" cy="380" r={360 * k} fill="#FFE3A0" opacity="0.04" />
                    ))}
                    <g transform={`translate(${misturar(640, 1176, voaCD)} ${misturar(380, 490, voaCD)}) scale(${misturar(1.5, 0.12, voaCD)})`}>
                        <g transform={`scale(${Math.max(0.02, sxMidia)} 1)`}>
                            {midia === '525' && <Disquete525 x={0} y={0} etiqueta="hello.c NÃO FORMATAR" giro={giro} />}
                            {midia === '35' && <Disquete35 x={0} y={0} etiqueta="hello.c" />}
                            {midia === 'cd' && <CD x={0} y={0} etiqueta="hello + fotos" giro={giro} />}
                        </g>
                    </g>
                    <text x="640" y="160" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="30" fill="#8AA6FF" opacity={1 - voaCD}>
                        memória: {memoria}
                    </text>
                    <text x="640" y="640" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="20" fill="#B9BCC8" opacity={1 - voaCD}>
                        {midia === '525' ? '5¼ · 360 KB' : midia === '35' ? '3½ · 1,44 MB' : 'CD · 650 MB'}
                    </text>
                </g>
            )}

            {/* B e C: a agência de madrugada */}
            {naAgencia && (
                <g>
                    <defs>
                        <clipPath id="hp-iris-v2">
                            <circle cx="1176" cy="490" r={misturar(8, 1600, iris)} />
                        </clipPath>
                    </defs>
                    <g clipPath={iris < 1 ? 'url(#hp-iris-v2)' : undefined}>
                        <Agencia
                            modemAtivo={modemAtivo}
                            conectado={fase === 'conectado'}
                            tela={
                                <g>
                                    {fase && <Discador fase={fase} t={t} />}
                                    {t > 22.6 && <JanelaHello linhas={['memória: 64 mega', 'conectado.']} tremendo={false} x={552} y={238} />}
                                </g>
                            }
                        />
                        <Relogio x={942} y={100} escala={0.6} horas={Math.floor(minuto / 60) % 24} minutos={minuto % 60} />
                        {meiaNoite && t < 13.6 && (
                            <g opacity={1 - janela(t, 13.0, 13.6)}>
                                <rect x="822" y="146" width="240" height="40" fill="#07090D" />
                                <text x="942" y="173" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="20" fill="#FFB23E">
                                    00:00 · 1 pulso
                                </text>
                            </g>
                        )}
                    </g>
                </g>
            )}

            {/* D: a tela vira corredor de janelas com bisel */}
            {noTunel && (
                <Tunel
                    u={t - 26.0}
                    dur={6.4}
                    fundo="#2C7A7B"
                    cor="#F2F0E8"
                    destaque="#7A2E5D"
                    estilo="bisel"
                    fonte="'Courier New', monospace"
                    fichas={['<?php', 'echo', '$_POST', 'htmlspecialchars', '<form>', '</html>', '56.000 bps', 'Fale conosco', 'index.php', 'FTP', '<br>', 'hello']}
                    letreiro="AGO 2000 · 00:12"
                    corLetreiro="#FFFFFF"
                    seed={2000}
                />
            )}
            {noFim && (
                <g opacity={janela(t, 31.8, 33.0)}>
                    <Agencia modemAtivo={false} conectado tela={<JanelaHello linhas={['memória: 64 mega']} tremendo={false} />} />
                </g>
            )}
            {noFim && <rect width="1280" height="800" fill="#FFFFFF" opacity={0.7 * (1 - janela(t, 31.8, 32.4))} />}
        </Quadro>
    );
}

/** Janela do discador: discando, ocupado, de novo, a negociação e o "Conectado a 56.000 bps". */
function Discador({ fase, t }: { fase: 'discando' | 'ocupado' | 'rediscando' | 'negociando' | 'conectado'; t: number }) {
    const x = 540;
    const y = 172;
    const texto =
        fase === 'discando' || fase === 'rediscando'
            ? 'Discando...'
            : fase === 'ocupado'
              ? 'Ocupado. Tentando de novo...'
              : fase === 'negociando'
                ? 'Verificando a conexão...'
                : 'Conectado a 56.000 bps';
    const barras = Array.from({ length: 22 }, (_, i) => {
        const a = fase === 'negociando' ? 0.4 + 0.6 * Math.abs(Math.sin(t * 23 + i * 1.7)) : fase === 'ocupado' ? (Math.floor(t * 2) % 2 ? 0.5 : 0.05) : fase === 'conectado' ? 0.08 : 0.2 + 0.5 * Math.abs(Math.sin(t * 9 + i));
        return a;
    });
    return (
        <JanelaBisel x={x} y={y} w={280} h={150} titulo="Conexão discada">
            <rect x={x + 14} y={y + 34} width="28" height="22" fill="#E8E3D3" stroke="#77776F" />
            <rect x={x + 20} y={y + 40} width="16" height="4" fill="#26282B" />
            <text x={x + 52} y={y + 50} fontFamily="Verdana, Arial, sans-serif" fontSize="13" fill="#101218">
                {texto}
            </text>
            <rect x={x + 14} y={y + 68} width="252" height="44" fill="#FFFFFF" stroke="#77776F" />
            {barras.map((a, i) => (
                <rect key={i} x={x + 20 + i * 11.2} y={y + 90 - a * 18} width="7" height={a * 36} fill={fase === 'conectado' ? '#1E5C3A' : '#4F74E8'} />
            ))}
            <rect x={x + 186} y={y + 120} width="80" height="22" fill="#D2D2CB" stroke="#77776F" />
            <text x={x + 226} y={y + 135} textAnchor="middle" fontFamily="Verdana, Arial, sans-serif" fontSize="11" fill="#101218">
                Cancelar
            </text>
        </JanelaBisel>
    );
}
