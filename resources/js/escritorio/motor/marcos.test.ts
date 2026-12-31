import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { criarLoteDeMarcos, idDoServidor, INTERVALO_MS, LOTE_MAXIMO } from './marcos';

const aceitos = ['xt', 'telefone', 'bandeja', 'mural', 'passeio', ...Array.from({ length: 30 }, (_, i) => `obj${i}`)];

function montar(extra: Partial<Parameters<typeof criarLoteDeMarcos>[0]> = {}) {
    const enviar = vi.fn<(f: number, o: string[], s: boolean) => void>();
    const lote = criarLoteDeMarcos({ fase: 1, aceitos, enviar, ...extra });
    return { lote, enviar };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('lote de marcos do escritório', () => {
    it('tira o prefixo obj- e só manda ids que o servidor aceita', () => {
        expect(idDoServidor('obj-xt')).toBe('xt');
        const { lote, enviar } = montar();
        lote.marcar('obj-xt');
        lote.marcar('obj-lembrancas'); // derivada do progresso: o servidor não a aceita
        lote.marcar('obj-../etc/passwd');
        lote.marcar('OBJ-XT');
        vi.advanceTimersByTime(0);
        expect(enviar).toHaveBeenCalledTimes(1);
        expect(enviar).toHaveBeenCalledWith(1, ['xt'], false);
    });

    it('agrupa o que é aberto no mesmo instante e não repete id', () => {
        const { lote, enviar } = montar();
        ['obj-xt', 'obj-telefone', 'obj-xt', 'obj-mural'].forEach((id) => lote.marcar(id));
        vi.advanceTimersByTime(0);
        expect(enviar).toHaveBeenCalledTimes(1);
        expect(enviar).toHaveBeenCalledWith(1, ['xt', 'telefone', 'mural'], false);
    });

    it('manda no máximo uma vez a cada 20 s: o resto espera e vai junto', () => {
        const { lote, enviar } = montar();
        lote.marcar('obj-xt');
        vi.advanceTimersByTime(0);
        expect(enviar).toHaveBeenCalledTimes(1);

        vi.advanceTimersByTime(5_000);
        lote.marcar('obj-telefone');
        vi.advanceTimersByTime(5_000);
        lote.marcar('obj-mural');
        vi.advanceTimersByTime(INTERVALO_MS - 10_001);
        expect(enviar).toHaveBeenCalledTimes(1); // ainda dentro dos 20 s
        vi.advanceTimersByTime(2);
        expect(enviar).toHaveBeenCalledTimes(2);
        expect(enviar).toHaveBeenLastCalledWith(1, ['telefone', 'mural'], false);

        // quem abre de novo um id já mandado vai no lote seguinte, também espaçado
        lote.marcar('obj-xt');
        vi.advanceTimersByTime(INTERVALO_MS - 2);
        expect(enviar).toHaveBeenCalledTimes(2);
        vi.advanceTimersByTime(2);
        expect(enviar).toHaveBeenCalledTimes(3);
    });

    it('um lote nunca passa de 20 ids; o que sobra vai no intervalo seguinte', () => {
        const { lote, enviar } = montar();
        for (let i = 0; i < 25; i++) lote.marcar(`obj-obj${i}`);
        vi.advanceTimersByTime(0);
        expect(enviar.mock.calls[0][1]).toHaveLength(LOTE_MAXIMO);
        vi.advanceTimersByTime(INTERVALO_MS);
        expect(enviar).toHaveBeenCalledTimes(2);
        expect(enviar.mock.calls[1][1]).toHaveLength(5);
    });

    it('ao sair descarrega o que falta na hora, com keepalive, em lotes de até 20', () => {
        const { lote, enviar } = montar();
        lote.marcar('obj-xt');
        vi.advanceTimersByTime(0);
        for (let i = 0; i < 25; i++) lote.marcar(`obj-obj${i}`);
        lote.descarregar();
        expect(enviar).toHaveBeenCalledTimes(3);
        expect(enviar.mock.calls[1]).toEqual([1, expect.any(Array), true]);
        expect(enviar.mock.calls[1][1]).toHaveLength(LOTE_MAXIMO);
        expect(enviar.mock.calls[2][1]).toHaveLength(5);
        vi.advanceTimersByTime(INTERVALO_MS * 2);
        expect(enviar).toHaveBeenCalledTimes(3); // nada de relógio sobrando
    });

    it('sem nada na fila, descarregar não manda nada', () => {
        const { lote, enviar } = montar();
        lote.descarregar();
        expect(enviar).not.toHaveBeenCalled();
    });

    it('falha ao enviar (rejeição ou exceção) é silenciosa e não derruba o lote', async () => {
        const enviar = vi.fn().mockRejectedValueOnce(new Error('sem rede')).mockImplementationOnce(() => {
            throw new Error('estourou');
        });
        const lote = criarLoteDeMarcos({ fase: 1, aceitos, enviar });
        lote.marcar('obj-xt');
        vi.advanceTimersByTime(0);
        await Promise.resolve();
        lote.marcar('obj-mural');
        expect(() => vi.advanceTimersByTime(INTERVALO_MS)).not.toThrow();
        expect(enviar).toHaveBeenCalledTimes(2);
    });

    it('sem a lista do servidor não marca nada', () => {
        const { lote, enviar } = montar({ aceitos: [] });
        lote.marcar('obj-xt');
        vi.advanceTimersByTime(INTERVALO_MS);
        expect(enviar).not.toHaveBeenCalled();
    });
});
