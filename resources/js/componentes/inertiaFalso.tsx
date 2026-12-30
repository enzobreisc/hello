import type { ReactNode } from 'react';
import { useState } from 'react';
import { vi } from 'vitest';

/** Só para os testes: um `@inertiajs/react` mínimo (Link, router, usePage e um useForm que guarda estado). */
export const post = vi.fn();
export const put = vi.fn();
export const apagar = vi.fn();
export const routerPost = vi.fn();
export const props: { current: Record<string, unknown> } = {
    current: { jogador: null },
};
/** Erros que o próximo `post` do formulário devolve, como o servidor faria. */
export const errosDoServidor: { current: Record<string, string> } = {
    current: {},
};

export function useForm<T extends Record<string, unknown>>(inicial: T) {
    const [data, setDataEstado] = useState<T>(inicial);
    const [errors, setErrors] = useState<Record<string, string>>({});
    return {
        data,
        errors,
        processing: false,
        setData: (chave: keyof T, valor: unknown) => setDataEstado((d) => ({ ...d, [chave]: valor })),
        reset: (...campos: (keyof T)[]) =>
            setDataEstado((d) => ({
                ...d,
                ...Object.fromEntries(campos.map((c) => [c, inicial[c]])),
            })),
        put: (url: string) => {
            put(url, data);
        },
        delete: (url: string) => {
            apagar(url, data);
        },
        post: (url: string, opcoes?: { onError?: () => void }) => {
            post(url, data);
            if (Object.keys(errosDoServidor.current).length > 0) {
                setErrors(errosDoServidor.current);
                opcoes?.onError?.();
            }
        },
    };
}

export const falso = {
    Head: () => null,
    Link: ({ href, children, className, ...resto }: { href: string; children: ReactNode; className?: string; 'data-seguro'?: boolean }) => (
        <a href={href} className={className} {...resto}>
            {children}
        </a>
    ),
    router: { post: routerPost, visit: vi.fn() },
    usePage: () => ({ props: props.current }),
    useForm,
};
