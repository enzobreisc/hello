/**
 * Onde um som do escritório é pedido. Duas coisas acontecem sempre juntas:
 *  1. o selo visual é publicado (para quem joga mudo, ou sem ouvir, saber que algo soaria);
 *  2. o som toca, só se o jogador ligou o som e o navegador já liberou o áudio (`audio()` do núcleo único).
 * Nada daqui sai do navegador: sem rede, sem servidor, sem gravar além da preferência já guardada por som.ts.
 */
import { audio } from '../../cutscenes/comum/som';
import { timbreDe } from './epocas';
import type { EventoDeSom, Selo } from './tipos';

type Ouvinte = (s: Selo) => void;

const ouvintes = new Set<Ouvinte>();
let contador = 0;
const ultimo = new Map<EventoDeSom, number>();

/** Intervalo mínimo entre dois sons do mesmo tipo, para uma tecla apertada não virar rajada. */
const INTERVALO_MS: Record<EventoDeSom, number> = { aviso: 600, tecla: 70, porta: 600 };

export function aoSurgirSelo(f: Ouvinte): () => void {
    ouvintes.add(f);
    return () => {
        ouvintes.delete(f);
    };
}

/** `curto`: um toque só, sem repetição (usado com `prefers-reduced-motion`). `agora` é para os testes. */
export function emitirSom(ano: number, evento: EventoDeSom, opcoes: { curto?: boolean; agora?: number } = {}): boolean {
    const timbre = timbreDe(ano, evento);
    if (!timbre) return false;
    const t = opcoes.agora ?? Date.now();
    const antes = ultimo.get(evento);
    if (antes !== undefined && t - antes < INTERVALO_MS[evento]) return false;
    ultimo.set(evento, t);
    // A tecla é tão frequente que o selo dela seria ruído: só os avisos e a porta ganham selo.
    if (evento !== 'tecla') {
        contador += 1;
        const selo: Selo = { id: contador, ano, evento, texto: timbre.selo };
        ouvintes.forEach((f) => f(selo));
    }
    if (audio()) timbre.tocar(opcoes.curto ?? false);
    return true;
}

/** Só para testes. */
export function reiniciarEmissorParaTestes() {
    ouvintes.clear();
    ultimo.clear();
    contador = 0;
}
