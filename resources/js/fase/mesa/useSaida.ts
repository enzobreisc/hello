import { useEffect, useRef, useState } from 'react';

/** Quanto dura a saída da mesa, em ms (igual à entrada, em mesa.css). */
export const DURACAO_DA_SAIDA = 200;

/**
 * Mantém a mesa montada por um instante depois de fechar, para ela sair com a mesma suavidade com que entrou.
 * `montada` diz se a camada deve estar na tela; `saindo`, se ela está só terminando a saída (sem aceitar clique nem
 * tecla). Reabrir no meio da saída cancela a saída.
 */
export function useSaida(aberta: boolean, duracao = DURACAO_DA_SAIDA): { montada: boolean; saindo: boolean } {
    const [saindo, setSaindo] = useState(false);
    const [antes, setAntes] = useState(aberta);

    // Ajuste durante o render (e não num efeito): assim não existe um quadro com a mesa desmontada antes da saída.
    if (antes !== aberta) {
        setAntes(aberta);
        setSaindo(!aberta && duracao > 0);
    }

    useEffect(() => {
        if (!saindo) return;
        const t = setTimeout(() => setSaindo(false), duracao);

        return () => clearTimeout(t);
    }, [saindo, duracao]);

    return { montada: aberta || saindo, saindo: saindo && !aberta };
}

/**
 * Quando a mesa termina de sair (montada: verdadeiro → falso), o foco vai para o botão "Abrir a conversa", que é por
 * onde se volta a ela (o aviso que também a abre some junto). Ao carregar a página com a mesa fechada, nada muda.
 */
export function useFocoAoFechar(montada: boolean, seletor = '.pedido-conversa'): void {
    const estava = useRef(montada);

    useEffect(() => {
        const fechou = estava.current && !montada;
        estava.current = montada;
        if (fechou) document.querySelector<HTMLElement>(seletor)?.focus({ preventScroll: true });
    }, [montada, seletor]);
}
