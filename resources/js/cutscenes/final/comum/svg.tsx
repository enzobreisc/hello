import { memo } from 'react';

/**
 * Os desenhos de design/svg/ usam todos o mesmo sistema de coordenadas (1280 × 800):
 * quarto, PC, dev e tela se encaixam sem ajuste. Aqui eles viram camadas <g> de uma
 * cena maior, sem o <svg> externo nem o <title> (a cena tem um rótulo só).
 */
export function interiorDoSvg(bruto: string): string {
    return bruto
        .replace(/<\?xml[^>]*>/, '')
        .replace(/<svg[^>]*>/, '')
        .replace(/<\/svg>\s*$/, '')
        .replace(/<title>[^<]*<\/title>/g, '');
}

/**
 * Prepara um quarto-<ano>.svg para ser animado: marca o céu da janela e os dois
 * ponteiros do relógio com classes, para a cena trocar a cor e girar os ponteiros.
 */
export function prepararQuarto(bruto: string): string {
    let svg = interiorDoSvg(bruto);
    svg = svg.replace(/<rect x="68" y="122" width="172" height="212" fill="([^"]*)"/, '<rect class="pp-ceu" x="68" y="122" width="172" height="212" fill="$1"');
    const ponteiros = [...svg.matchAll(/<g transform="rotate\(([0-9.]+) 1120 190\)">/g)];
    if (ponteiros.length >= 2) {
        const [hora, minuto] = ponteiros.slice(-2);
        // troca de trás para a frente para não deslocar os índices
        for (const [m, classe] of [
            [minuto, 'pp-ponteiro-min'],
            [hora, 'pp-ponteiro-hora'],
        ] as const) {
            const i = m.index ?? 0;
            svg = svg.slice(0, i) + `<g class="${classe}" transform="rotate(${m[1]} 1120 190)">` + svg.slice(i + m[0].length);
        }
    }
    return svg;
}

/** Uma camada de desenho estático. O HTML vem dos nossos próprios arquivos de design/svg/. */
export const Camada = memo(function Camada({ svg, className }: { svg: string; className?: string }) {
    return <g className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
});

/** Gira os ponteiros de um quarto preparado. minutos = minutos desde 0h. */
export function acertarRelogio(raiz: Element | null, minutos: number): void {
    if (!raiz) return;
    const h = raiz.querySelector('.pp-ponteiro-hora');
    const m = raiz.querySelector('.pp-ponteiro-min');
    h?.setAttribute('transform', `rotate(${((minutos / 2) % 360).toFixed(2)} 1120 190)`);
    m?.setAttribute('transform', `rotate(${((minutos * 6) % 360).toFixed(2)} 1120 190)`);
}

export function pintarCeu(raiz: Element | null, cor: string): void {
    raiz?.querySelector('.pp-ceu')?.setAttribute('fill', cor);
}
