/**
 * Peças de síntese do escritório, em cima do núcleo único de ../../cutscenes/comum/som.ts.
 * Sem arquivo de áudio: tudo nasce de osciladores e de ruído. Com o som mudo (o padrão) ou antes do primeiro gesto,
 * `audio()` é nulo e todas as peças viram um não-fazer-nada.
 */
import { audio } from '../../cutscenes/comum/som';

/** Um tom. `ate` faz o tom deslizar até outra frequência (campainha, sirene, modem). */
export function tom(freq: number, dur: number, tipo: OscillatorType = 'square', vol = 0.1, atraso = 0, ate?: number) {
    const a = audio();
    if (!a) return;
    const { ctx, mestre } = a;
    const t0 = ctx.currentTime + atraso;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t0);
    if (ate !== undefined) o.frequency.linearRampToValueAtTime(ate, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.012, dur - 0.03));
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g).connect(mestre);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
}

/** Uma rajada de ruído filtrado: tecla, carimbo, agulha da matricial, chiado de linha. */
export function sopro(dur: number, vol = 0.08, filtro = 2000, atraso = 0, tipoFiltro: BiquadFilterType = 'lowpass') {
    const a = audio();
    if (!a) return;
    const { ctx, mestre, ruido } = a;
    const t0 = ctx.currentTime + atraso;
    const src = ctx.createBufferSource();
    src.buffer = ruido;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = tipoFiltro;
    f.frequency.value = filtro;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.008, dur - 0.02));
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(f).connect(g).connect(mestre);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
}

/** Uma sequência de tons curtos (arpejos de notificação, discagem). */
export function notas(freqs: number[], passo: number, dur: number, tipo: OscillatorType = 'sine', vol = 0.1, atraso = 0) {
    freqs.forEach((f, i) => tom(f, dur, tipo, vol, atraso + i * passo));
}
