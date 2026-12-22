/**
 * As seis telas de "hello, world", uma por época, desenhadas num quadro de 1280 × 800.
 * Aparecem inteiras na 'ida' do Final e em miniatura dentro das seis molduras da estante.
 */
const VT = 'VT323, monospace';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const COURIER = '"Courier New", monospace';
const TAHOMA = 'Tahoma, Verdana, Arial, sans-serif';
const VERDANA = 'Verdana, Arial, sans-serif';
const TIMES = '"Times New Roman", Times, serif';

export interface Epoca {
    ano: number;
    ext: string;
    /** cor da extensão (texto) e da barra do símbolo */
    cor: string;
    barra: string;
}

export const EPOCAS: Epoca[] = [
    { ano: 1985, ext: '.asm', cor: '#5CFF8F', barra: '#5CFF8F' },
    { ano: 1989, ext: '.c', cor: '#C9C6BC', barra: '#C9C6BC' },
    { ano: 2000, ext: '.php', cor: '#8AA6FF', barra: '#4F74E8' },
    { ano: 2005, ext: '.sql', cor: '#FF9A5C', barra: '#FF8A4C' },
    { ano: 2015, ext: '.js', cor: '#FFD84A', barra: '#FFD84A' },
    { ano: 2026, ext: '.md', cor: '#B79CFF', barra: '#B79CFF' },
];

export function TelaDaEpoca({ i }: { i: number }) {
    switch (i) {
        case 0:
            return (
                <g>
                    <rect width={1280} height={800} fill="#07130B" />
                    <g fontFamily={VT} fill="#4FD977" fontSize={88}>
                        <text x={120} y={250}>
                            A&gt;HELLO
                        </text>
                        <text x={120} y={380} fill="#D8FFE3">
                            hello, world
                        </text>
                        <text x={120} y={510}>
                            A&gt;
                        </text>
                    </g>
                    <rect x={262} y={448} width={44} height={70} fill="#4FD977" className="pp-pisca" />
                </g>
            );
        case 1:
            return (
                <g>
                    <rect width={1280} height={800} fill="#0000A8" />
                    <rect width={1280} height={56} fill="#A8A8A8" />
                    <text x={40} y={40} fontFamily={VT} fontSize={40} fill="#000000">
                        Arquivo Editar Executar Compilar
                    </text>
                    <rect x={60} y={110} width={1160} height={560} fill="none" stroke="#E8E8E8" strokeWidth={6} />
                    <rect x={72} y={122} width={1136} height={536} fill="none" stroke="#E8E8E8" strokeWidth={3} />
                    <rect x={100} y={90} width={200} height={44} fill="#0000A8" />
                    <text x={116} y={124} fontFamily={VT} fontSize={44} fill="#FFFFFF">
                        HELLO.C
                    </text>
                    <g fontFamily={VT} fontSize={72} fill="#FFFF55">
                        <text x={120} y={280}>
                            main() {'{'}
                        </text>
                        <text x={120} y={380} style={{ whiteSpace: 'pre' }}>
                            {'  printf("hello, world\\n");'}
                        </text>
                        <text x={120} y={480}>
                            {'}'}
                        </text>
                    </g>
                    <rect y={744} width={1280} height={56} fill="#A8A8A8" />
                    <text x={40} y={786} fontFamily={VT} fontSize={40} fill="#8C0000">
                        F1 <tspan fill="#000000">Ajuda</tspan>
                    </text>
                </g>
            );
        case 2:
            return (
                <g>
                    <rect width={1280} height={800} fill="#2C7A7B" />
                    <rect x={120} y={70} width={1040} height={620} fill="#D2D2CB" />
                    <path d="M120 690V70H1160" fill="none" stroke="#FFFFFF" strokeWidth={5} />
                    <path d="M120 690H1160V70" fill="none" stroke="#6B6B66" strokeWidth={5} />
                    <rect x={130} y={80} width={1020} height={56} fill="#7A2E5D" />
                    <text x={150} y={118} fontFamily={VERDANA} fontWeight={700} fontSize={30} fill="#FFFFFF">
                        hello: navegador
                    </text>
                    <rect x={150} y={160} width={980} height={500} fill="#FFFFFF" />
                    <text x={640} y={420} textAnchor="middle" fontFamily={TIMES} fontWeight={700} fontSize={110} fill="#101218">
                        hello, world
                    </text>
                    <rect y={740} width={1280} height={60} fill="#D2D2CB" />
                </g>
            );
        case 3:
            return (
                <g>
                    <rect width={1280} height={800} fill="#7E96AA" />
                    <rect x={90} y={80} width={1100} height={640} rx={8} fill="#F1EFE8" />
                    <rect x={90} y={80} width={1100} height={60} rx={8} fill="#2D6CA2" />
                    <text x={120} y={122} fontFamily={TAHOMA} fontWeight={700} fontSize={32} fill="#FFFFFF">
                        Consulta: hello.sql
                    </text>
                    <rect x={120} y={170} width={1040} height={200} fill="#FFFFFF" stroke="#A9AEB7" strokeWidth={3} />
                    <text x={150} y={290} fontFamily={COURIER} fontWeight={700} fontSize={60} fill="#1F4FA8">
                        SELECT <tspan fill="#8C1D1D">'hello, world'</tspan>;
                    </text>
                    <rect x={120} y={410} width={1040} height={70} fill="#D9E4EE" />
                    <text x={150} y={458} fontFamily={TAHOMA} fontWeight={700} fontSize={36} fill="#101218">
                        ?column?
                    </text>
                    <rect x={120} y={480} width={1040} height={80} fill="#FFFFFF" />
                    <text x={150} y={536} fontFamily={COURIER} fontSize={48} fill="#101218">
                        hello, world
                    </text>
                    <text x={150} y={640} fontFamily={TAHOMA} fontSize={32} fill="#1E5C3A">
                        1 linha
                    </text>
                </g>
            );
        case 4:
            return (
                <g>
                    <rect width={1280} height={800} fill="#23272F" />
                    <rect width={1280} height={70} fill="#1B1E25" />
                    <rect x={40} width={240} height={70} fill="#23272F" />
                    <rect x={40} width={240} height={5} fill="#FFD84A" />
                    <text x={70} y={48} fontFamily={MONO} fontSize={30} fill="#E6E8EF">
                        hello.js
                    </text>
                    <text x={80} y={220} fontFamily={MONO} fontSize={56} fill="#7FB8F5">
                        console<tspan fill="#A5D67B">.</tspan>log<tspan fill="#A5D67B">('hello, world');</tspan>
                    </text>
                    <rect x={0} y={420} width={1280} height={380} fill="#16191F" />
                    <text x={80} y={530} fontFamily={MONO} fontSize={52} fill="#FFD84A">
                        $ node hello.js
                    </text>
                    <text x={80} y={630} fontFamily={MONO} fontSize={52} fill="#FFD84A">
                        hello, world
                    </text>
                </g>
            );
        default:
            return (
                <g>
                    <rect width={1280} height={800} fill="#14161D" />
                    <g fontFamily={MONO} fontSize={56}>
                        <text x={110} y={190} fill="#B79CFF">
                            você
                        </text>
                        <text x={170} y={280} fill="#E6E8EF">
                            escreva um hello, world
                        </text>
                        <text x={110} y={420} fill="#B79CFF">
                            agente
                        </text>
                        <text x={170} y={510} fill="#E6E8EF">
                            pronto: hello, world.
                        </text>
                        <text x={170} y={600} fill="#E6E8EF">
                            quer que eu explique?
                        </text>
                    </g>
                </g>
            );
    }
}
