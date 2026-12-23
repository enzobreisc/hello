// Só os testes importam este arquivo.

/** Um corpo de resposta que entrega os pedaços de texto um a um, como a rede faria. */
export function fluxo(pedacos: string[]): ReadableStream<Uint8Array> {
    const codificador = new TextEncoder();
    return new ReadableStream({
        start(controle) {
            for (const p of pedacos) controle.enqueue(codificador.encode(p));
            controle.close();
        },
    });
}

export const sse = (tipo: string, dados: unknown) => `event: ${tipo}\ndata: ${JSON.stringify(dados)}\n\n`;
