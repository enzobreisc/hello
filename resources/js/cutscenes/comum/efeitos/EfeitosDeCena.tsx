import './efeitos.css';

import { useEffect, type RefObject } from 'react';

import { luzDaHora } from './luzDaHora';

interface Props {
    /** O palco: recebe as variáveis da paralaxe (--plx-x, --plx-y, de -1 a 1). */
    palco: RefObject<HTMLDivElement | null>;
    /** A hora da cena, de 0 a 24 (18.5 = 18h30). Sem hora, sem luz. */
    hora?: number | null;
}

/**
 * Luz pela hora do dia e paralaxe de fundo em camadas. Vem num pacote à parte, carregado só quando o jogador não
 * pediu movimento reduzido: o Estagio nem importa este arquivo nesse caso.
 *
 * A paralaxe segue o ponteiro (mouse ou dedo) devagar: o cenário anda pouco, o elenco um pouco mais e o que está
 * na frente da câmera mais ainda, como camadas a distâncias diferentes.
 */
export default function EfeitosDeCena({ palco, hora = null }: Props) {
    useEffect(() => {
        const el = palco.current;
        if (!el) return;
        let alvoX = 0;
        let alvoY = 0;
        let x = 0;
        let y = 0;
        let quadro = 0;
        const passo = () => {
            x += (alvoX - x) * 0.08;
            y += (alvoY - y) * 0.08;
            el.style.setProperty('--plx-x', x.toFixed(3));
            el.style.setProperty('--plx-y', y.toFixed(3));
            quadro = Math.abs(alvoX - x) + Math.abs(alvoY - y) > 0.002 ? requestAnimationFrame(passo) : 0;
        };
        const mover = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return;
            alvoX = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
            alvoY = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
            if (!quadro) quadro = requestAnimationFrame(passo);
        };
        el.dataset.paralaxe = '';
        window.addEventListener('pointermove', mover, { passive: true });
        return () => {
            window.removeEventListener('pointermove', mover);
            if (quadro) cancelAnimationFrame(quadro);
            delete el.dataset.paralaxe;
            el.style.removeProperty('--plx-x');
            el.style.removeProperty('--plx-y');
        };
    }, [palco]);

    if (hora == null) return null;
    const luz = luzDaHora(hora);

    return <div className="pp-luz-hora" aria-hidden="true" data-hora={hora} style={{ background: luz.tinta, opacity: luz.forca }} />;
}
