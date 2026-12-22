import { useCallback, useEffect, useState } from 'react';

export interface OpcoesDaMaquina {
    /** Falso enquanto o diálogo está escondido (viagem em curso): não escreve nada. */
    ativo: boolean;
    /** Movimento reduzido: o texto aparece inteiro, sem digitar. */
    instantaneo: boolean;
    /** Espera antes de começar (efeito `pausa`). */
    atrasoMs?: number;
    msPorCaractere?: number;
}

export interface MaquinaDeEscrever {
    visivel: string;
    completo: boolean;
    completar(): void;
}

/** Revela o texto aos poucos. Conta por caractere Unicode, para não cortar emoji ao meio. */
export function useMaquinaDeEscrever(
    texto: string,
    { ativo, instantaneo, atrasoMs = 0, msPorCaractere = 28 }: OpcoesDaMaquina,
): MaquinaDeEscrever {
    const letras = Array.from(texto);
    const [estado, setEstado] = useState({ texto, n: 0 });

    // Texto novo começa do zero (estado derivado, ajustado durante a renderização).
    if (estado.texto !== texto) {
        setEstado({ texto, n: 0 });
    }
    const n = estado.texto === texto ? estado.n : 0;
    const completo = instantaneo || n >= letras.length;

    useEffect(() => {
        if (!ativo || instantaneo || letras.length === 0) {
            return;
        }
        let intervalo: ReturnType<typeof setInterval> | undefined;
        const inicio = setTimeout(() => {
            intervalo = setInterval(() => {
                setEstado((atual) => {
                    if (atual.texto !== texto) {
                        return atual;
                    }
                    if (atual.n + 1 >= letras.length && intervalo) {
                        clearInterval(intervalo);
                    }
                    return { texto, n: Math.min(atual.n + 1, letras.length) };
                });
            }, msPorCaractere);
        }, atrasoMs);
        return () => {
            clearTimeout(inicio);
            if (intervalo) {
                clearInterval(intervalo);
            }
        };
        // `letras` deriva de `texto`.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [texto, ativo, instantaneo, atrasoMs, msPorCaractere]);

    const completar = useCallback(() => setEstado({ texto, n: Array.from(texto).length }), [texto]);

    return {
        visivel: completo ? texto : letras.slice(0, n).join(''),
        completo,
        completar,
    };
}
