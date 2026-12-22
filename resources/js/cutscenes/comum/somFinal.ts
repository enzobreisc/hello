import { alternarSom, aoMudarSom, audio, normalizar, somLigado } from './som';

export { normalizar, useSomLigado } from './som';

/**
 * Timbres do final, das pontes e das viagens 3 a 5, sem arquivo de áudio. O contexto, o volume e o mudo
 * vêm de ./som.ts (um só para o jogo todo): desligar silencia tudo na hora.
 */
export type Deixa =
    | 'tremor'
    | 'piscar'
    | 'interjeicao'
    | 'vibra'
    | 'tique'
    | 'modem'
    | 'whoosh'
    | 'digita'
    | 'impressora'
    | 'notificacao'
    | 'clique'
    | 'objeto'
    | 'acorde'
    | 'bip'
    | 'gaveta';

export type Ambiente = 'ventilador' | 'ar' | 'cafe' | 'chuva' | null;

class Som {
    private amb: { fonte: AudioBufferSourceNode; ganho: GainNode } | null = null;
    private ambNome: Ambiente = null;

    constructor() {
        // Som desligado: o ruído de fundo cala. Áudio liberado ou ligado: volta o que a cena pediu.
        aoMudarSom(() => {
            if (!audio()) {
                this.pararAmbiente();
                return;
            }
            const pedido = this.ambNome;
            this.ambNome = null;
            this.ambiente(pedido);
        });
    }

    get ligado() {
        return somLigado();
    }

    alternar = () => alternarSom();

    private tom(freq: number, inicio: number, dur: number, tipo: OscillatorType = 'sine', vol = 0.2, freqFim?: number) {
        const { ctx, mestre } = audio()!;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = tipo;
        o.frequency.setValueAtTime(freq, inicio);
        if (freqFim) o.frequency.exponentialRampToValueAtTime(freqFim, inicio + dur);
        g.gain.setValueAtTime(0.0001, inicio);
        g.gain.exponentialRampToValueAtTime(vol, inicio + Math.min(0.02, dur / 4));
        g.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
        o.connect(g).connect(mestre);
        o.start(inicio);
        o.stop(inicio + dur + 0.05);
    }

    private chiado(inicio: number, dur: number, freq: number, q = 1, vol = 0.2, tipo: BiquadFilterType = 'bandpass') {
        const { ctx, mestre, ruido } = audio()!;
        const f = ctx.createBufferSource();
        f.buffer = ruido;
        const filtro = ctx.createBiquadFilter();
        filtro.type = tipo;
        filtro.frequency.value = freq;
        filtro.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, inicio);
        g.gain.exponentialRampToValueAtTime(vol, inicio + Math.min(0.03, dur / 3));
        g.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
        f.connect(filtro).connect(g).connect(mestre);
        f.start(inicio, Math.random());
        f.stop(inicio + dur + 0.05);
    }

    tocar(deixa: Deixa) {
        const a = audio();
        if (!a) return;
        const t = a.ctx.currentTime + 0.01;
        switch (deixa) {
            case 'tremor':
                this.tom(70, t, 0.45, 'sine', 0.5, 38);
                this.chiado(t, 0.3, 120, 0.7, 0.25, 'lowpass');
                break;
            case 'piscar':
                this.tom(1320, t, 0.06, 'square', 0.05);
                this.tom(1320, t + 0.12, 0.06, 'square', 0.05);
                break;
            case 'interjeicao':
                this.tom(660, t, 0.12, 'triangle', 0.18);
                this.tom(990, t + 0.09, 0.22, 'triangle', 0.18);
                break;
            case 'vibra':
                for (let i = 0; i < 3; i++) this.tom(150, t + i * 0.32, 0.2, 'sawtooth', 0.07);
                break;
            case 'tique':
                this.chiado(t, 0.03, 3200, 4, 0.12);
                break;
            case 'modem': {
                // aperto de mão do discador: tom de discagem, chiados e o "chiii" da portadora
                const notas = [941, 1336, 852, 1477, 770, 1209, 697, 1633];
                notas.forEach((n, i) => this.tom(n, t + i * 0.09, 0.07, 'sine', 0.08));
                this.tom(2100, t + 0.9, 0.6, 'sine', 0.07);
                this.chiado(t + 1.5, 0.9, 1800, 0.6, 0.08);
                this.tom(1200, t + 2.4, 0.3, 'square', 0.03, 2400);
                this.chiado(t + 2.7, 1.2, 2400, 0.4, 0.07);
                break;
            }
            case 'whoosh':
                this.chiado(t, 1.1, 600, 0.8, 0.22);
                this.tom(220, t, 1.1, 'sine', 0.06, 880);
                break;
            case 'digita':
                for (let i = 0; i < 6; i++) this.chiado(t + i * 0.07 + Math.random() * 0.03, 0.025, 2600 + Math.random() * 900, 3, 0.1);
                break;
            case 'impressora':
                for (let i = 0; i < 14; i++) this.chiado(t + i * 0.055, 0.04, 1500 + (i % 3) * 300, 2, 0.09);
                break;
            case 'notificacao':
                this.tom(880, t, 0.12, 'sine', 0.12);
                this.tom(1175, t + 0.1, 0.2, 'sine', 0.12);
                break;
            case 'clique':
                this.chiado(t, 0.02, 4000, 2, 0.15);
                break;
            case 'objeto':
                this.tom(523, t, 0.18, 'triangle', 0.12);
                this.tom(784, t + 0.08, 0.3, 'triangle', 0.1);
                break;
            case 'acorde':
                [261.6, 329.6, 392, 523.3, 659.3].forEach((n, i) => this.tom(n, t + i * 0.12, 2.6, 'triangle', 0.07));
                break;
            case 'bip':
                this.tom(1000, t, 0.12, 'square', 0.05);
                break;
            case 'gaveta':
                this.chiado(t, 0.4, 300, 0.9, 0.15, 'lowpass');
                break;
        }
    }

    private pararAmbiente() {
        if (!this.amb) return;
        const { fonte, ganho } = this.amb;
        const ctx = ganho.context as AudioContext;
        ganho.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
        fonte.stop(ctx.currentTime + 0.8);
        this.amb = null;
    }

    /** Ruído de fundo contínuo (ventilador, ar-condicionado, chuva). null para parar. */
    ambiente(nome: Ambiente) {
        const a = audio();
        if (nome === this.ambNome && (this.amb || !a)) return;
        this.ambNome = nome;
        if (!a) return;
        this.pararAmbiente();
        if (!nome) return;
        const { ctx, mestre, ruido } = a;
        const fonte = ctx.createBufferSource();
        fonte.buffer = ruido;
        fonte.loop = true;
        const filtro = ctx.createBiquadFilter();
        // chuva no vidro: chiado mais agudo, sem o ronco grave do ventilador
        filtro.type = nome === 'chuva' ? 'bandpass' : 'lowpass';
        filtro.frequency.value = nome === 'ventilador' ? 380 : nome === 'ar' ? 900 : nome === 'chuva' ? 2600 : 1400;
        if (nome === 'chuva') filtro.Q.value = 0.5;
        const ganho = ctx.createGain();
        ganho.gain.value = 0.0001;
        ganho.gain.setTargetAtTime(nome === 'cafe' ? 0.03 : nome === 'chuva' ? 0.08 : 0.06, ctx.currentTime, 0.5);
        fonte.connect(filtro).connect(ganho).connect(mestre);
        fonte.start();
        this.amb = { fonte, ganho };
    }
}

export const som = new Som();

/** Escolhe a deixa de um efeito {tipo: 'som'} pelo texto do roteiro. */
export function deixaDoTexto(valor: string): Deixa | null {
    const v = normalizar(valor);
    if (/celular|vibra/.test(v)) return 'vibra';
    if (/impressora/.test(v)) return 'impressora';
    if (/teclado/.test(v)) return 'digita';
    if (/relogio|segundo/.test(v)) return 'tique';
    if (/notifica/.test(v)) return 'notificacao';
    if (/clique|botao/.test(v)) return 'clique';
    return null;
}

export function ambienteDoTexto(valor: string): Ambiente {
    const v = normalizar(valor);
    if (/ventilador/.test(v)) return 'ventilador';
    if (/ar-condicionado|ar condicionado/.test(v)) return 'ar';
    if (/cafe/.test(v)) return 'cafe';
    if (/chuva/.test(v)) return 'chuva';
    return null;
}

