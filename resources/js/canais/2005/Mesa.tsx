/**
 * A mesa de 2005 em volta do monitor: parede do escritório nos fundos do galpão, pôster do diagrama do banco,
 * relógio, gabinete escuro com o LED azul, tubo de CD-R, ventilador, caneca e os post-its colados na moldura.
 * Cores de design/svg/quarto-2005.svg e pc-2005.svg. Tudo decorativo (aria-hidden); o celular é o único objeto
 * que se usa e fica em Celular.tsx.
 */

/** Pôster com o diagrama de tabelas (o mesmo desenho da parede de quarto-2005.svg, em maior). */
export function Poster() {
    return (
        <svg className="c5-obj c5-obj--poster" viewBox="0 0 96 124" aria-hidden="true">
            <rect width="96" height="124" fill="#FBF7EA" />
            <rect x="0" y="0" width="96" height="124" fill="none" stroke="#B8AA7E" strokeWidth="2" />
            <rect x="8" y="12" width="34" height="28" fill="#2D6CA2" />
            <rect x="11" y="21" width="28" height="16" fill="#FFFFFF" />
            <rect x="54" y="38" width="34" height="28" fill="#2D6CA2" />
            <rect x="57" y="47" width="28" height="16" fill="#FFFFFF" />
            <rect x="12" y="80" width="34" height="28" fill="#2D6CA2" />
            <rect x="15" y="89" width="28" height="16" fill="#FFFFFF" />
            <path d="M42 26H71V38M71 66V94H46" fill="none" stroke="#FF8A4C" strokeWidth="3" />
            <rect x="14" y="25" width="18" height="2" fill="#A9AEB7" />
            <rect x="14" y="30" width="22" height="2" fill="#A9AEB7" />
            <rect x="60" y="51" width="20" height="2" fill="#A9AEB7" />
            <rect x="60" y="56" width="14" height="2" fill="#A9AEB7" />
            <rect x="18" y="93" width="16" height="2" fill="#A9AEB7" />
            <rect x="18" y="98" width="20" height="2" fill="#A9AEB7" />
            <circle cx="48" cy="4" r="2.5" fill="#C8382E" />
        </svg>
    );
}

/** Relógio de parede com a hora da última mensagem. */
export function Relogio({ hora }: { hora: string | null }) {
    const [h, m] = (hora ?? '09:00').split(':').map(Number);
    const angH = ((h % 12) + m / 60) * 30;
    const angM = m * 6;
    return (
        <svg className="c5-obj c5-obj--relogio" viewBox="0 0 128 128" aria-hidden="true">
            <circle cx="64" cy="64" r="62" fill="#EFE9DA" />
            <circle cx="64" cy="64" r="52" fill="#FFFFFF" />
            {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x="62" y="16" width="4" height="10" fill="#101218" transform={`rotate(${i * 30} 64 64)`} />
            ))}
            <rect x="61" y="34" width="6" height="32" fill="#101218" transform={`rotate(${angH} 64 64)`} />
            <rect x="62" y="20" width="4" height="46" fill="#C2410C" transform={`rotate(${angM} 64 64)`} />
            <circle cx="64" cy="64" r="5" fill="#101218" />
        </svg>
    );
}

/** Gabinete torre escuro com drive de CD e o LED azul aceso. */
export function Gabinete() {
    return (
        <svg className="c5-obj c5-obj--gabinete" viewBox="0 0 112 228" aria-hidden="true">
            <rect width="112" height="228" rx="6" fill="#23252B" />
            <rect x="4" y="4" width="104" height="220" rx="4" fill="none" stroke="#33363E" strokeWidth="2" />
            <rect x="12" y="14" width="88" height="14" fill="#4A4E57" />
            <rect x="70" y="19" width="22" height="3" fill="#2A2C33" />
            <rect x="12" y="34" width="88" height="14" fill="#4A4E57" />
            <rect x="70" y="39" width="22" height="3" fill="#2A2C33" />
            <circle cx="56" cy="78" r="11" fill="#5DB4FF" className="c5-led" />
            <circle cx="56" cy="78" r="5" fill="#C7E6FF" />
            <rect x="26" y="104" width="60" height="3" fill="#33363E" />
            {Array.from({ length: 8 }, (_, i) => (
                <rect key={i} x="20" y={150 + i * 8} width="72" height="3" rx="1.5" fill="#2A2C33" />
            ))}
            <rect x="80" y="74" width="6" height="3" fill="#FF8A4C" />
        </svg>
    );
}

/** Tubo de CD-R virgem, meio usado, com o rótulo inventado. */
export function TuboDeCd() {
    return (
        <svg className="c5-obj c5-obj--cd" viewBox="0 0 90 96" aria-hidden="true">
            <ellipse cx="45" cy="86" rx="42" ry="9" fill="#6F4A2E" opacity=".35" />
            <rect x="4" y="60" width="82" height="24" fill="#2A2C33" rx="4" />
            {Array.from({ length: 7 }, (_, i) => (
                <ellipse key={i} cx="45" cy={60 - i * 3} rx="40" ry="8" fill={i % 2 ? '#D7DAE0' : '#C7DAEB'} stroke="#A9AEB7" strokeWidth=".8" />
            ))}
            <ellipse cx="45" cy="42" rx="6" ry="1.6" fill="#4A4E57" />
            <path d="M8 40V8q0-6 37-6t37 6v32" fill="#FFFFFF" fillOpacity=".28" stroke="#A9AEB7" strokeWidth="1.5" />
            <rect x="42" y="4" width="6" height="40" fill="#4A4E57" />
            <rect x="12" y="66" width="38" height="12" fill="#FF8A4C" />
            <text x="31" y="75.5" textAnchor="middle" fontFamily="Tahoma, Verdana, sans-serif" fontSize="8" fontWeight="700" fill="#16202B">
                CD-R 52x
            </text>
        </svg>
    );
}

/** Ventilador de mesa; as pás giram (param com movimento reduzido). */
export function Ventilador() {
    return (
        <svg className="c5-obj c5-obj--ventilador" viewBox="0 0 120 150" aria-hidden="true">
            <rect x="52" y="96" width="16" height="38" fill="#D7DAE0" />
            <ellipse cx="60" cy="138" rx="40" ry="10" fill="#D7DAE0" stroke="#A9AEB7" strokeWidth="2" />
            <circle cx="60" cy="56" r="50" fill="#F1EFE8" stroke="#A9AEB7" strokeWidth="3" />
            <g className="c5-pas">
                {[0, 120, 240].map((a) => (
                    <path key={a} d="M60 56C52 30 60 12 72 14S76 44 60 56z" fill="#6AA8FF" fillOpacity=".75" transform={`rotate(${a} 60 56)`} />
                ))}
            </g>
            {Array.from({ length: 10 }, (_, i) => (
                <line key={i} x1="60" y1="56" x2="60" y2="8" stroke="#A9AEB7" strokeWidth="1.2" transform={`rotate(${i * 36} 60 56)`} />
            ))}
            <circle cx="60" cy="56" r="45" fill="none" stroke="#A9AEB7" strokeWidth="1.2" />
            <circle cx="60" cy="56" r="9" fill="#2D6CA2" />
            <circle cx="60" cy="56" r="3" fill="#C7DAEB" />
        </svg>
    );
}

/** Caneca de café com o símbolo do banco escrito à mão. */
export function Caneca() {
    return (
        <svg className="c5-obj c5-obj--caneca" viewBox="0 0 70 72" aria-hidden="true">
            <path d="M48 24h8a10 10 0 0 1 0 22h-8" fill="none" stroke="#B65A3A" strokeWidth="6" />
            <rect x="6" y="14" width="44" height="54" rx="6" fill="#B65A3A" />
            <ellipse cx="28" cy="15" rx="22" ry="5" fill="#3E281A" />
            <path d="M18 36h20M18 44h14M18 52h18" stroke="#FBF7EA" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}

/** Base e pé do monitor LCD (pc-2005.svg), por baixo da moldura. */
export function PeDoMonitor() {
    return (
        <svg className="c5-obj c5-obj--pe" viewBox="0 0 180 96" preserveAspectRatio="none" aria-hidden="true">
            <rect x="54" y="0" width="72" height="78" fill="#4A4E57" />
            <rect x="62" y="0" width="8" height="78" fill="#5B606B" />
            <rect x="0" y="72" width="180" height="22" rx="8" fill="#4A4E57" />
            <rect x="6" y="74" width="168" height="4" rx="2" fill="#5B606B" />
        </svg>
    );
}

/** Post-its colados na moldura do monitor. */
export function PostIts() {
    return (
        <>
            <div className="c5-postit c5-postit--1" aria-hidden="true">
                BACKUP
                <br />
                SEXTA!!
            </div>
            <div className="c5-postit c5-postit--2" aria-hidden="true">
                ramal da
                <br />
                Rosa: 2231
            </div>
            <div className="c5-postit c5-postit--3" aria-hidden="true">
                senha do FTP:
                <br />
                <s>não anota aqui</s>
            </div>
        </>
    );
}
