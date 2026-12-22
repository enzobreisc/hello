import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alternarSom, aoMudarSom, audio, CHAVE_DO_SOM, reiniciarSomParaTestes, somLigado } from './som';

let criados = 0;

class ContextoFalso {
    state: 'suspended' | 'running' = 'suspended';
    sampleRate = 8000;
    currentTime = 0;
    destination = {};
    constructor() {
        criados += 1;
    }
    createGain() {
        return { gain: { value: 0 }, connect: vi.fn() };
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

beforeEach(() => {
    criados = 0;
    localStorage.clear();
    vi.stubGlobal('AudioContext', ContextoFalso);
    (window as unknown as { AudioContext: unknown }).AudioContext = ContextoFalso;
    reiniciarSomParaTestes();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('som compartilhado', () => {
    it('começa desligado e sem contexto', () => {
        expect(somLigado()).toBe(false);
        expect(audio()).toBeNull();
        expect(criados).toBe(0);
    });

    it('liga e desliga num só lugar, grava a escolha e usa um único contexto', async () => {
        const avisos = vi.fn();
        aoMudarSom(avisos);

        alternarSom();
        await Promise.resolve();
        expect(somLigado()).toBe(true);
        expect(localStorage.getItem(CHAVE_DO_SOM)).toBe('1');
        expect(audio()).not.toBeNull();
        expect(avisos).toHaveBeenCalled();

        alternarSom();
        expect(somLigado()).toBe(false);
        expect(localStorage.getItem(CHAVE_DO_SOM)).toBe('0');
        expect(audio()).toBeNull();

        alternarSom();
        await Promise.resolve();
        expect(audio()).not.toBeNull();
        expect(criados).toBe(1);
    });

    it('lembra do som ligado na próxima visita, mas só libera o áudio no primeiro gesto', async () => {
        localStorage.setItem(CHAVE_DO_SOM, '1');
        reiniciarSomParaTestes();
        expect(somLigado()).toBe(true);
        expect(audio()).toBeNull();
        expect(criados).toBe(0);

        const avisos = vi.fn();
        aoMudarSom(avisos);
        window.dispatchEvent(new Event('pointerdown'));
        await Promise.resolve();
        await Promise.resolve();
        expect(criados).toBe(1);
        expect(audio()).not.toBeNull();
        expect(avisos).toHaveBeenCalled();
    });

    it('um armazenamento bloqueado não derruba o botão', () => {
        const ruim = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('bloqueado');
        });
        expect(() => alternarSom()).not.toThrow();
        expect(somLigado()).toBe(true);
        ruim.mockRestore();
    });
});
