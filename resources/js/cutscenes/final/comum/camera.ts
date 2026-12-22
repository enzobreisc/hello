/**
 * Transformação de câmera para uma <g> de cena: põe o ponto (x, y) no centro da
 * área visível e aplica a escala s. Na 'ida', o centro visível fica entre as faixas
 * (48 px em cima, 112 embaixo), em y = 368.
 */
export function cam(x: number, y: number, s: number, cy = 368): string {
    return `translate(${(640 - x * s).toFixed(1)}px, ${(cy - y * s).toFixed(1)}px) scale(${s})`;
}

/** Ponto em coordenadas do relógio: minutos desde 0h para texto "17h20". */
export function horaTexto(minutos: number): string {
    const h = Math.floor(minutos / 60) % 24;
    const m = Math.floor(minutos % 60);
    return `${h}h${String(m).padStart(2, '0')}`;
}
