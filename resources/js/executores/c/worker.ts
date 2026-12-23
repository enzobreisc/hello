/// <reference lib="webworker" />
import { isolarWorker } from '../isolar';
import type { PedidoAoWorker, RespostaDoWorker } from '../executorEmWorker';
import { rodarC } from './corretor';

// O C é interpretado em JavaScript puro: nada a baixar. Corta a rede antes de qualquer código do jogador.
isolarWorker();
const enviar = (m: RespostaDoWorker) => (self as unknown as { postMessage(m: RespostaDoWorker): void }).postMessage(m);
enviar({ tipo: 'pronto' });

self.onmessage = (e: MessageEvent<PedidoAoWorker>) => {
    const p = e.data;
    if (p.tipo !== 'rodar') return;
    try {
        const resultado = rodarC(p.codigo, p.casos, p.limites, { aoTerminar: (r) => enviar({ tipo: 'teste', resultado: r }) });
        enviar({ tipo: 'fim', resultado });
    } catch (err) {
        enviar({ tipo: 'erro', mensagem: `Falha inesperada do executor de C: ${(err as Error).message}` });
    }
};
