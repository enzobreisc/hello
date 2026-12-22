import Escritorio2026 from '../viagem5/Escritorio2026';
import { cam } from '../comum/camera';
import CenaDeIda, { type Legenda } from '../comum/CenaDeIda';
import { entre, type Passo, type RoteiroDaIda } from '../comum/ida';
import { EPOCAS, TelaDaEpoca } from './Epocas';
import Molduras, { MOLDURA } from './Molduras';
import { Testes } from './telas';

/**
 * Ida do Final (17h57 -> 18h30), linha do tempo de 30 s (dura 10.0 s com RITMO_DA_IDA). Não é uma viagem para outra época: é a fita voltando.
 * 0-3     o login entra no ar; a câmera mergulha na tela.
 * 3-18,5  rebobina: as telas de hello, world das seis épocas passam de trás para frente,
 *         2026 -> 1985, com linhas de rebobinagem e o ano contando para trás.
 * 18,5-22 as seis telas se arrumam lado a lado, todas acesas ao mesmo tempo.
 * 22-27   o escritório vazio aparece; cada tela encolhe e voa para a sua moldura na estante.
 * 27-30   a luz laranja do fim do dia passa pelas molduras.
 */
const D = 30;
const ID = 'translate(0px, 0px) scale(1)';
const p = (passos: Passo[]) => passos;

/** Do mais novo ao mais velho: 2026, 2015, 2005, 2000, 1989, 1985. */
const REBOBINA = [5, 4, 3, 2, 1, 0];
const T0 = 3.2;
const PASSO = 2.5;
const inicioDe = (k: number) => T0 + k * PASSO;

/** Grade de 3 × 2 no centro do quadro, em ordem cronológica. */
const GRADE = { l: 360, a: 225, x0: 70, y0: 80, dx: 390, dy: 270 };
const grade = (i: number) => ({ x: GRADE.x0 + (i % 3) * GRADE.dx, y: GRADE.y0 + Math.floor(i / 3) * GRADE.dy, s: GRADE.l / 1280 });
/** Câmera parada sobre a estante enquanto as telas pousam (22 s a 27 s). */
const CAM_ESTANTE = { x: 610, y: 220, s: 1.5 };
/** A moldura i já vista por essa câmera: as telas voam em coordenadas de tela. */
const moldura = (i: number) => {
    const { x, y, s } = CAM_ESTANTE;
    return {
        x: 640 - x * s + (MOLDURA.x0 + i * MOLDURA.passo + MOLDURA.tela.dx) * s,
        y: 368 - y * s + (MOLDURA.y + MOLDURA.tela.dy) * s,
        s: (MOLDURA.tela.l / 1280) * s,
    };
};
const pos = ({ x, y, s }: { x: number; y: number; s: number }) => `translate(${x}px, ${y}px) scale(${s})`;

export default function Ida({ reduzir, onIdaFim }: { reduzir: boolean; onIdaFim(): void }) {
    const criarRoteiro = (legenda: Legenda): RoteiroDaIda => ({
        duracao: D,
        marcos: [1.6, ...REBOBINA.map((_, k) => inicioDe(k) + 1.4), 20.5, 26, D],
        deixas: [
            [0.6, 'notificacao'],
            [2.6, 'whoosh'],
            ...REBOBINA.map((_, k) => [inicioDe(k), 'tique'] as [number, 'tique']),
            [18.6, 'acorde'],
            ...EPOCAS.map((_, i) => [22.6 + i * 0.5, 'clique'] as [number, 'clique']),
            [27.4, 'acorde'],
        ],
        trilhas: [
            // 17h57: login no ar, mergulho na tela
            { sel: '[data-t="hoje-cam"]', passos: p([[0, { transform: ID }], [1.2, { transform: ID }], [3.2, { transform: cam(640, 360, 1.83) }]]) },
            { sel: '[data-t="hoje"]', passos: p([[3, { opacity: 1 }], [3.4, { opacity: 0 }]]) },
            // rebobinar: cada tela entra puxada para trás e sai encolhendo
            ...REBOBINA.map((i, k) => ({
                sel: `[data-t="rebobina-${i}"]`,
                passos: p([
                    [inicioDe(k) - 0.3, { opacity: 0, transform: 'translate(0px, 0px) scale(1.08)' }],
                    [inicioDe(k), { opacity: 1, transform: ID }],
                    [inicioDe(k) + PASSO - 0.3, { opacity: 1, transform: 'translate(0px, 0px) scale(0.98)' }],
                    // a última (1985) fica até as seis se arrumarem lado a lado
                    ...(k === REBOBINA.length - 1
                        ? ([[18.7, { opacity: 0, transform: 'translate(0px, 0px) scale(0.96)' }]] as Passo[])
                        : ([[inicioDe(k) + PASSO + 0.05, { opacity: 0, transform: 'translate(0px, 0px) scale(0.96)' }]] as Passo[])),
                ]),
            })),
            {
                sel: '[data-t="riscos"]',
                passos: p([
                    [3.0, { opacity: 0 }],
                    [3.3, { opacity: 0.9 }],
                    [18.2, { opacity: 0.9 }],
                    [18.6, { opacity: 0 }],
                ]),
            },
            { sel: '[data-t="riscos-rolam"]', passos: p([[3.0, { transform: 'translateY(0px)' }], [18.6, { transform: 'translateY(-4800px)' }]]) },
            // as seis lado a lado
            { sel: '[data-t="mural"]', passos: p([[18.2, { opacity: 0 }], [18.7, { opacity: 1 }]]) },
            ...EPOCAS.map((_, i) => ({
                sel: `[data-t="voo-${i}"]`,
                passos: p([
                    [18.4 + i * 0.12, { transform: `translate(${grade(i).x}px, ${grade(i).y + 30}px) scale(${grade(i).s})`, opacity: 0 }],
                    [19.1 + i * 0.12, { transform: pos(grade(i)), opacity: 1 }],
                    [22.4 + i * 0.5, { transform: pos(grade(i)), opacity: 1 }],
                    [23.5 + i * 0.5, { transform: pos(moldura(i)), opacity: 1 }],
                    [27.2, { transform: pos(moldura(i)), opacity: 1 }],
                    [27.6, { transform: pos(moldura(i)), opacity: 0 }],
                ]),
            })),
            { sel: '[data-t="mural-fundo"]', passos: p([[21.8, { opacity: 1 }], [23, { opacity: 0 }]]) },
            // 18h30: o escritório vazio por baixo
            { sel: '[data-t="noite"]', passos: p([[21.8, { opacity: 0 }], [23, { opacity: 1 }]]) },
            { sel: '[data-t="noite-cam"]', passos: p([[22, { transform: cam(CAM_ESTANTE.x, CAM_ESTANTE.y, CAM_ESTANTE.s) }], [27, { transform: cam(CAM_ESTANTE.x, CAM_ESTANTE.y, CAM_ESTANTE.s) }], [29.6, { transform: ID }]]) },
            { sel: '[data-t="brilho"]', passos: p([[27.2, { opacity: 0 }], [27.4, { opacity: 1 }]]) },
        ],
        quadro(s) {
            let k = -1;
            for (let j = 0; j < REBOBINA.length; j++) if (s >= inicioDe(j)) k = j;
            const e = s < 18.5 ? EPOCAS[REBOBINA[Math.max(0, k)]] : EPOCAS[5];
            // o ano corre para trás entre uma tela e a seguinte
            let ano = 2026;
            if (s >= T0 && s < 18.5) {
                const atual = EPOCAS[REBOBINA[k]].ano;
                const prox = k + 1 < REBOBINA.length ? EPOCAS[REBOBINA[k + 1]].ano : atual;
                ano = Math.round(atual - (atual - prox) * entre(s, inicioDe(k) + PASSO * 0.55, inicioDe(k) + PASSO));
            }
            const frase =
                s < T0
                    ? '17h57. login no ar. O Hello aproveita para lembrar de onde veio.'
                    : s < 18.5
                      ? 'A fita volta: o mesmo hello, world em seis máquinas.'
                      : s < 22.4
                        ? 'Seis épocas, um arquivo. Só a extensão muda.'
                        : '18h30. Cada tela encontra a sua moldura.';
            legenda.mostrar(ano, e.ext, e.cor, frase);
        },
    });

    return (
        <CenaDeIda
            rotulo="Viagem de volta pelas seis épocas: as telas de hello, world de 2026 a 1985 viram molduras na estante"
            reduzir={reduzir}
            onIdaFim={onIdaFim}
            criarRoteiro={criarRoteiro}
            inicio={{ ano: 2026, ext: '.md', cor: '#B79CFF' }}
        >
            {/* 18h30, por baixo de tudo; as telas pousam nas molduras dentro da mesma câmera */}
            <g data-t="noite" opacity={0}>
                <g data-t="noite-cam">
                    <Escritorio2026
                        helloFala={false}
                        minutos={18 * 60 + 30}
                        luz="por-do-sol"
                        reuniao="desligada"
                        agentes={['aprovado', 'aprovado', 'aprovado', 'aprovado']}
                        lia
                        estante={
                            <g>
                                <Molduras acender={false} chave={0} />
                                <g data-t="brilho" opacity={0}>
                                    <Molduras acender chave={1} />
                                </g>
                            </g>
                        }
                        monitor={<Testes noAr />}
                    />
                </g>
            </g>

            {/* 17h57 */}
            <g data-t="hoje">
                <g data-t="hoje-cam">
                    <Escritorio2026
                        helloFala={false}
                        minutos={17 * 60 + 57}
                        luz="led"
                        reuniao="no-ar"
                        agentes={['aprovado', 'aprovado', 'aprovado', 'aprovado']}
                        monitor={<Testes noAr />}
                    />
                </g>
            </g>

            {/* rebobinar */}
            {REBOBINA.map((i) => (
                <g key={i} data-t={`rebobina-${i}`} opacity={0} style={{ transformOrigin: '640px 400px', transformBox: 'view-box' }}>
                    <TelaDaEpoca i={i} />
                </g>
            ))}
            <g data-t="riscos" opacity={0} aria-hidden="true" style={{ mixBlendMode: 'screen' }}>
                <g data-t="riscos-rolam">
                    {Array.from({ length: 28 }, (_, j) => (
                        <rect key={j} x={0} y={j * 200 + ((j * 37) % 90)} width={1280} height={4 + (j % 3) * 3} fill="#FFFFFF" opacity={0.08 + (j % 4) * 0.04} />
                    ))}
                </g>
                <path d="M1180 60l-40 30 40 30zM1230 60l-40 30 40 30z" fill="#FFFFFF" opacity={0.85} />
            </g>

            {/* as seis telas, que depois voam para a estante */}
            <g data-t="mural" opacity={0}>
                <rect data-t="mural-fundo" width={1280} height={800} fill="#14161D" />
                <g>
                    {EPOCAS.map((e, i) => (
                        <g key={e.ext} data-t={`voo-${i}`} opacity={0} style={{ transformOrigin: '0px 0px', transformBox: 'view-box' }}>
                            <rect x={-40} y={-40} width={1360} height={880} fill={e.barra} />
                            <TelaDaEpoca i={i} />
                        </g>
                    ))}
                </g>
            </g>
        </CenaDeIda>
    );
}
