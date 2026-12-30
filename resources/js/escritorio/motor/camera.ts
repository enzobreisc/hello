/**
 * A câmera do celular: a cena de 1280 x 800 é vista por um recorte mais estreito (560 x 800) que segue o dev e para nas
 * bordas. Devolve o canto esquerdo do recorte, em unidades de cena.
 */
export function recorteQueSegue(devX: number, larguraDaCena: number, larguraDoRecorte: number): number {
    const recorte = Math.min(larguraDoRecorte, larguraDaCena);
    const ideal = devX - recorte / 2;
    return Math.min(Math.max(0, ideal), larguraDaCena - recorte);
}
