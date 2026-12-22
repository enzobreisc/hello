/**
 * Som sintetizado com WebAudio. Nada de arquivo de áudio: cada efeito é gerado aqui.
 * O contexto só nasce depois de um gesto do jogador (botão de som), e o padrão é mudo.
 */

type Ouvinte = (ligado: boolean) => void;

let contexto: AudioContext | null = null;
let mestre: GainNode | null = null;
let ligado = false;
const ouvintes = new Set<Ouvinte>();
const laços = new Map<string, { parar(): void }>();

export function somLigado() {
    return ligado;
}

export function aoMudarSom(f: Ouvinte) {
    ouvintes.add(f);
    return () => {
        ouvintes.delete(f);
    };
}

/** Chamar só dentro de um clique do jogador. */
export function alternarSom() {
    if (!contexto) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) {
            return;
        }
        contexto = new Ctor();
        mestre = contexto.createGain();
        mestre.gain.value = 0.5;
        mestre.connect(contexto.destination);
    }
    ligado = !ligado;
    if (ligado) {
        void contexto.resume();
    } else {
        laços.forEach((l) => l.parar());
        laços.clear();
    }
    ouvintes.forEach((f) => f(ligado));
}

function pronto(): [AudioContext, GainNode] | null {
    if (!ligado || !contexto || !mestre) {
        return null;
    }
    return [contexto, mestre];
}

function tom(freq: number, dur: number, tipo: OscillatorType = 'square', vol = 0.15, atraso = 0) {
    const p = pronto();
    if (!p) return;
    const [ctx, saida] = p;
    const t0 = ctx.currentTime + atraso;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.005);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.01, dur - 0.03));
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g).connect(saida);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
}

function ruido(dur: number, vol = 0.1, filtro = 2000, atraso = 0, tipoFiltro: BiquadFilterType = 'lowpass') {
    const p = pronto();
    if (!p) return null;
    const [ctx, saida] = p;
    const tam = Math.max(1, Math.floor(ctx.sampleRate * Math.min(dur, 2)));
    const buf = ctx.createBuffer(1, tam, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < tam; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = dur > 2;
    const f = ctx.createBiquadFilter();
    f.type = tipoFiltro;
    f.frequency.value = filtro;
    const g = ctx.createGain();
    const t0 = ctx.currentTime + atraso;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.setValueAtTime(vol, t0 + Math.max(0.02, dur - 0.05));
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(f).connect(g).connect(saida);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
    return src;
}

/** Efeitos curtos, chamados pelas cenas. */
export const sons = {
    bipe: () => tom(880, 0.18, 'square', 0.08),
    tecla: () => ruido(0.03, 0.12, 3500, 0, 'bandpass'),
    estalo: () => ruido(0.06, 0.25, 900),
    sininho: () => {
        tom(1568, 0.5, 'sine', 0.12);
        tom(2093, 0.4, 'sine', 0.07, 0.12);
    },
    pancada: () => {
        tom(70, 0.25, 'sine', 0.35);
        ruido(0.15, 0.2, 400);
    },
    tique: () => tom(2400, 0.02, 'square', 0.04),
    whoosh: (dur = 1.2) => ruido(dur, 0.12, 900, 0, 'bandpass'),
    chiado: (dur = 1) => ruido(dur, 0.05, 6000, 0, 'highpass'),
    disquete: () => {
        for (let i = 0; i < 6; i++) tom(110 + (i % 2) * 30, 0.05, 'sawtooth', 0.05, i * 0.09);
    },
    /** Discagem por tom (DTMF) de um número qualquer. */
    discar: (digitos: string) => {
        const lin = [697, 770, 852, 941];
        const col = [1209, 1336, 1477];
        [...digitos].forEach((c, i) => {
            const n = c === '0' ? 10 : Number(c) - 1;
            if (Number.isNaN(n)) return;
            tom(lin[Math.floor(n / 3)] ?? 941, 0.09, 'sine', 0.08, i * 0.13);
            tom(col[n % 3] ?? 1336, 0.09, 'sine', 0.08, i * 0.13);
        });
    },
    ocupado: () => {
        for (let i = 0; i < 3; i++) {
            tom(425, 0.25, 'sine', 0.08, i * 0.5);
        }
    },
    handshake: () => {
        tom(2100, 0.6, 'sine', 0.06);
        tom(1200, 0.3, 'square', 0.04, 0.6);
        ruido(1.6, 0.08, 2400, 0.9, 'bandpass');
        tom(980, 0.4, 'sawtooth', 0.03, 1.4);
    },
};

/** Sons contínuos (chuva, ventoinha). Param quando o som desliga ou a cena sai. */
export function laço(nome: 'chuva' | 'ventoinha' | 'ventilador', ativo: boolean) {
    const atual = laços.get(nome);
    if (!ativo) {
        atual?.parar();
        laços.delete(nome);
        return;
    }
    if (atual || !pronto()) return;
    const cfg = { chuva: [0.05, 1800, 'lowpass'], ventoinha: [0.035, 220, 'lowpass'], ventilador: [0.03, 380, 'lowpass'] } as const;
    const [vol, f, tipo] = cfg[nome];
    const src = ruido(3600, vol, f, 0, tipo);
    if (src) {
        laços.set(nome, {
            parar: () => {
                try {
                    src.stop();
                } catch {
                    /* já parou */
                }
            },
        });
    }
}

/** Som pedido por um efeito de nó ({tipo: 'som', valor}): escolhe pelo texto. */
export function somDoEfeito(valor: string) {
    const v = valor.toLowerCase();
    if (v.includes('sininho') || v.includes('sino')) sons.sininho();
    else if (v.includes('bipe')) sons.bipe();
    else if (v.includes('estalo') || v.includes('relé')) sons.estalo();
    else if (v.includes('telefone') || v.includes('ocupado')) sons.ocupado();
    else if (v.includes('disquete')) sons.disquete();
    else if (v.includes('rádio') || v.includes('radinho')) sons.chiado(1.2);
    else if (v.includes('teclado')) {
        for (let i = 0; i < 6; i++) setTimeout(sons.tecla, i * 90);
    }
}
