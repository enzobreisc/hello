import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alternarSom, CHAVE_DO_SOM, reiniciarSomParaTestes } from '../../cutscenes/comum/som';
import { EPOCAS } from './epocas';
import { aoSurgirSelo, emitirSom, reiniciarEmissorParaTestes } from './emissor';
import SonsDoEscritorio from './SonsDoEscritorio';
import { ANOS, EVENTOS } from './tipos';
import type { Selo } from './tipos';

let osciladores = 0;
let ruidos = 0;

function parametro() {
    return { value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() };
}
const no = () => ({ connect: (x: unknown) => x });

class ContextoFalso {
    state: 'suspended' | 'running' = 'suspended';
    sampleRate = 8000;
    currentTime = 0;
    destination = {};
    createGain() {
        return { gain: parametro(), connect: (x: unknown) => x };
    }
    createOscillator() {
        osciladores += 1;
        return { ...no(), type: 'sine', frequency: parametro(), start: vi.fn(), stop: vi.fn() };
    }
    createBufferSource() {
        ruidos += 1;
        return { ...no(), buffer: null, loop: false, start: vi.fn(), stop: vi.fn() };
    }
    createBiquadFilter() {
        return { ...no(), type: 'lowpass', frequency: parametro() };
    }
    createBuffer(_c: number, n: number) {
        return { getChannelData: () => new Float32Array(n) };
    }
    resume() {
        this.state = 'running';
        return Promise.resolve();
    }
    suspend() {
        this.state = 'suspended';
        return Promise.resolve();
    }
}

async function ligarSom() {
    await act(async () => {
        alternarSom();
        await Promise.resolve();
    });
}

function mediaReduzida(reduzir: boolean) {
    window.matchMedia = ((q: string) => ({
        matches: reduzir && q.includes('reduce'),
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
    osciladores = 0;
    ruidos = 0;
    localStorage.clear();
    (window as unknown as { AudioContext: unknown }).AudioContext = ContextoFalso;
    mediaReduzida(false);
    reiniciarSomParaTestes();
    reiniciarEmissorParaTestes();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('sons do escritório: síntese', () => {
    it('toda época tem aviso, tecla e porta, cada um com selo em português', () => {
        for (const ano of ANOS) {
            for (const evento of EVENTOS) {
                const t = EPOCAS[ano][evento];
                expect(t.selo.length, `${ano} ${evento}`).toBeGreaterThan(3);
                expect(typeof t.tocar).toBe('function');
            }
        }
    });

    it('mudo por padrão: o selo aparece, mas nenhum oscilador nasce', () => {
        const selos: Selo[] = [];
        aoSurgirSelo((s) => selos.push(s));
        expect(emitirSom(1985, 'aviso', { agora: 1000 })).toBe(true);
        expect(selos).toHaveLength(1);
        expect(selos[0].texto).toBe('Telefone tocando');
        expect(osciladores + ruidos).toBe(0);
    });

    it('com o som ligado, cada timbre de cada época soa sem erro', async () => {
        await ligarSom();
        let t = 0;
        for (const ano of ANOS) {
            for (const evento of EVENTOS) {
                const antes = osciladores + ruidos;
                t += 10_000;
                expect(() => emitirSom(ano, evento, { agora: t })).not.toThrow();
                expect(osciladores + ruidos, `${ano} ${evento}`).toBeGreaterThan(antes);
            }
        }
    });

    it('a versão curta (reduced motion) toca menos que a completa', async () => {
        await ligarSom();
        for (const ano of [1985, 1989, 2000] as const) {
            osciladores = ruidos = 0;
            emitirSom(ano, 'aviso', { agora: ano * 100_000 });
            const longo = osciladores + ruidos;
            osciladores = ruidos = 0;
            emitirSom(ano, 'aviso', { agora: ano * 100_000 + 50_000, curto: true });
            expect(osciladores + ruidos, String(ano)).toBeLessThan(longo);
        }
    });

    it('tecla apertada em rajada não vira rajada de som', async () => {
        await ligarSom();
        expect(emitirSom(2015, 'tecla', { agora: 1000 })).toBe(true);
        expect(emitirSom(2015, 'tecla', { agora: 1020 })).toBe(false);
        expect(emitirSom(2015, 'tecla', { agora: 1100 })).toBe(true);
    });

    it('época desconhecida não soa nem quebra', () => {
        expect(emitirSom(1999, 'aviso')).toBe(false);
    });

    it('nada vai ao servidor: sem rede nos arquivos e só a chave do som no armazenamento', () => {
        const fontes = Object.entries(import.meta.glob<string>(['./*.ts', './*.tsx', '!./*.test.*'], { query: '?raw', import: 'default', eager: true }));
        expect(fontes.length).toBeGreaterThan(4);
        for (const [f, texto] of fontes) {
            expect(texto, f).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|axios|router\.|dangerouslySetInnerHTML|innerHTML/);
            expect(texto, f).not.toMatch(/localStorage|sessionStorage/);
        }
    });
});

describe('sons do escritório: componente', () => {
    const base = { ano: 1985, naoLidas: 0, liberada: false, ativo: true };

    it('começa mudo e sem selo; nada é gravado', () => {
        const { container } = render(<SonsDoEscritorio {...base} />);
        expect(container.querySelector('.esc-selo')).toBeNull();
        expect(localStorage.getItem(CHAVE_DO_SOM)).toBeNull();
        expect(osciladores).toBe(0);
    });

    it('mensagem nova mostra o selo "som desligado" quando mudo, sem tocar', () => {
        const { rerender, container } = render(<SonsDoEscritorio {...base} />);
        rerender(<SonsDoEscritorio {...base} naoLidas={1} />);
        const selo = container.querySelector('.esc-selo');
        expect(selo).not.toBeNull();
        expect(selo?.getAttribute('data-som')).toBe('mudo');
        expect(selo?.getAttribute('aria-hidden')).toBe('true');
        expect(selo?.textContent).toContain('Telefone tocando');
        expect(selo?.textContent).toContain('som desligado');
        expect(osciladores).toBe(0);
    });

    it('com o som ligado o mesmo aviso toca e o selo some sozinho', async () => {
        await ligarSom();
        vi.useFakeTimers();
        const { rerender, container } = render(<SonsDoEscritorio {...base} ano={1989} />);
        rerender(<SonsDoEscritorio {...base} ano={1989} naoLidas={2} />);
        expect(container.querySelector('.esc-selo')?.getAttribute('data-som')).toBe('ligado');
        expect(container.textContent).toContain('Fax chegando');
        expect(osciladores + ruidos).toBeGreaterThan(0);
        act(() => {
            vi.advanceTimersByTime(4000);
        });
        expect(container.querySelector('.esc-selo')).toBeNull();
    });

    it('a porta que destrava soa; mensagem já lida ou fora de vista não', () => {
        const { rerender, container } = render(<SonsDoEscritorio {...base} ano={2000} />);
        rerender(<SonsDoEscritorio {...base} ano={2000} liberada />);
        expect(container.textContent).toContain('Sininho da porta');
        const fora = render(<SonsDoEscritorio {...base} ativo={false} />);
        fora.rerender(<SonsDoEscritorio {...base} ativo={false} naoLidas={3} />);
        expect(fora.container.querySelector('.esc-selo')).toBeNull();
    });

    it('com prefers-reduced-motion o selo não anima', () => {
        mediaReduzida(true);
        const { rerender, container } = render(<SonsDoEscritorio {...base} />);
        rerender(<SonsDoEscritorio {...base} naoLidas={1} />);
        expect(container.querySelector('.esc-selo')?.hasAttribute('data-reduzir')).toBe(true);
    });

    it('atalhos 1 a 9 soam como tecla; digitar num campo não', async () => {
        await ligarSom();
        render(
            <>
                <SonsDoEscritorio {...base} ano={2015} />
                <input aria-label="campo" />
            </>,
        );
        act(() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
        });
        expect(osciladores + ruidos).toBe(0);
        act(() => {
            screen.getByLabelText('campo').dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
        });
        expect(osciladores + ruidos).toBe(0);
        act(() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
        });
        expect(osciladores + ruidos).toBeGreaterThan(0);
    });

    it('o texto do selo é texto, nunca marcação', () => {
        const { rerender, container } = render(<SonsDoEscritorio {...base} />);
        rerender(<SonsDoEscritorio {...base} naoLidas={1} />);
        expect(container.querySelector('.esc-selo img, .esc-selo script')).toBeNull();
    });
});
