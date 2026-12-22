import { useEffect, useState } from 'react';

import Quadro from '../comum/Quadro';
import Tela from '../comum/Tela';
import { PC1985, Teclado } from '../comum/objetos';

/**
 * Tela de espera enquanto o servidor acorda (docs/estrutura.md: "um PC antigo ligando e contando
 * a memória"). Usa o XT da abertura: conta até 256K, mostra A> e recomeça até `pronto`.
 */
export default function EsperaDoServidor({ pronto = false, reduzirMovimento }: { pronto?: boolean; reduzirMovimento: boolean }) {
    const [k, setK] = useState(0);
    useEffect(() => {
        if (reduzirMovimento) return;
        const id = window.setInterval(() => setK((v) => (v + 1) % 40), 90);
        return () => window.clearInterval(id);
    }, [reduzirMovimento]);
    const mem = reduzirMovimento ? 256 : Math.min(256, Math.round((k / 28) * 256));
    const linhas = pronto ? ['MEMORIA', '256K OK', '', 'A>'] : ['MEMORIA', `${String(mem).padStart(3, '0')}K${mem >= 256 ? ' OK' : ''}`, '', mem >= 256 ? 'AGUARDE...' : ''];
    return (
        <Quadro rotulo="Um PC de 1985 ligando e contando a memória enquanto o servidor acorda" reduzir={reduzirMovimento} camera={{ x: 640, y: 380, s: 1.35 }} botaoSom={false}>
            <rect width="1280" height="800" fill="#07090D" />
            <circle cx="640" cy="360" r="300" fill="#5CFF8F" opacity="0.04" />
            <PC1985 x={430} y={200} tela={<Tela id="espera" x={97} y={36} w={226} h={176} fundo="#07130B" cor="#4FD977" linhas={linhas} tamanho={28} />} />
            <Teclado x={455} y={596} />
            <text x="640" y="700" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="20" fill="#B9BCC8" role="status">
                {pronto ? 'Pronto.' : 'Ligando o servidor. Pode levar alguns segundos.'}
            </text>
        </Quadro>
    );
}
