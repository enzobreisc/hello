import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Corpo, mencionaJogador, pedacos, previa } from './texto';

describe('corpo da mensagem', () => {
    it('lê negrito, código, menção e quebra de linha', () => {
        const { container } = render(<Corpo texto={'@{jogador} o login **parou**.\nOlha `src/auth/index.ts` com @Caio'} nomeDoJogador="Ana" />);
        expect(container.querySelector('strong')?.textContent).toBe('parou');
        expect(container.querySelector('code')?.textContent).toBe('src/auth/index.ts');
        expect(container.querySelectorAll('br')).toHaveLength(1);
        const mencoes = container.querySelectorAll('.c26-mencao');
        expect([...mencoes].map((m) => m.textContent)).toEqual(['@Ana', '@Caio']);
        expect(mencoes[0]).toHaveAttribute('data-eu');
        expect(mencoes[1]).not.toHaveAttribute('data-eu');
    });

    it('HTML no corpo vira texto, nunca elemento', () => {
        const hostil = '<script>alert(1)</script><img src=x onerror="alert(2)"> **<b>oi</b>**';
        const { container } = render(<Corpo texto={hostil} nomeDoJogador="Ana" />);
        expect(container.querySelector('script')).toBeNull();
        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('b')).toBeNull();
        expect(container.textContent).toContain('<script>alert(1)</script>');
        expect(container.textContent).toContain('onerror="alert(2)"');
    });

    it('nome do jogador com espaço e caracteres especiais', () => {
        expect(mencionaJogador('@{jogador}, olha isso', 'Ana Paula')).toBe(true);
        expect(mencionaJogador('@Ana, olha isso', 'Ana Paula')).toBe(false);
        expect(pedacos('@a.b+c? oi', 'a.b+c?').find((p) => p.tipo === 'mencao')?.valor).toBe('@a.b+c?');
    });

    it('prévia tira a marcação e corta', () => {
        expect(previa('**Oi**, `x`\nlinha dois', 'Ana')).toBe('Oi, x linha dois');
        expect(previa('a'.repeat(200), 'Ana', 20)).toHaveLength(20);
    });
});
