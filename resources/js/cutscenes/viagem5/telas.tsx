import type { Alvos } from '../final/comum/Estagio';

/** Conteúdos do terminal do monitor de 2026 (área 298..982 × 298..508). */
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

export function Conversa({ alvo, explicando }: { alvo?: Alvos['alvo']; explicando?: boolean }) {
    return (
        <g fontFamily={MONO} fontSize={17}>
            <text x={318} y={334} fill="#B79CFF">
                você
            </text>
            <text x={342} y={360} fill="#E6E8EF">
                escreva um hello, world
            </text>
            <text x={318} y={398} fill="#B79CFF">
                agente
            </text>
            <text x={342} y={424} fill="#E6E8EF">
                pronto: hello, world.
            </text>
            <text x={342} y={450} fill={explicando ? '#FFD08A' : '#E6E8EF'}>
                quer que eu explique?
            </text>
            <rect x={566} y={436} width={10} height={18} fill="#B79CFF" className="pp-pisca" ref={alvo?.('cursor')} />
            <g className="e26-aviso">
                <rect x={760} y={464} width={214} height={36} rx={6} fill="#2A2D39" />
                <circle cx={778} cy={482} r={5} fill="#FFB23E" />
                <text x={792} y={487} fontSize={13} fill="#E6E8EF">
                    Caio: aceitei tudo!
                </text>
            </g>
        </g>
    );
}

export function Plano({ alvo }: { alvo?: Alvos['alvo'] }) {
    const linhas: Array<[string, string]> = [
        ['$ cat hello.md', '#B9BCC8'],
        ['# login parou', '#E6E8EF'],
        ['Ninguém consegue entrar.', '#E6E8EF'],
        ['O cliente apresenta às 18:00.', '#FFD08A'],
        ['○ nenhum agente começou', '#9AA0B0'],
    ];
    return (
        <g fontFamily={MONO} fontSize={17}>
            {linhas.map(([t, c], i) => (
                <text key={i} x={318} y={334 + i * 32} fill={c}>
                    {t}
                </text>
            ))}
            <rect x={318} y={480} width={10} height={18} fill="#FFB23E" className="pp-pisca" ref={alvo?.('cursor')} />
        </g>
    );
}
