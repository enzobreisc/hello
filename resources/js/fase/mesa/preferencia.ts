const CHAVE = 'hello:mesa:pular';

/** O jogador pediu para ir direto ao código, sem abrir a mesa a cada tarefa. Vale neste navegador. */
export function lerPularMesa(): boolean {
    try {
        return typeof window !== 'undefined' && window.localStorage.getItem(CHAVE) === '1';
    } catch {
        return false;
    }
}

export function guardarPularMesa(pular: boolean): void {
    try {
        if (pular) window.localStorage.setItem(CHAVE, '1');
        else window.localStorage.removeItem(CHAVE);
    } catch {
        // Sem armazenamento a escolha vale só até recarregar.
    }
}
