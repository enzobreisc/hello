import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Loja from './Loja';

describe('Loja da abertura', () => {
    it('as prateleiras (as etiquetas de componentes) ficam fora da árvore de acessibilidade', () => {
        const { container } = render(
            <svg>
                <Loja falante={null} dalvaEntrou={false} dalvaNoBalcao={false} sinoKey={null} radioTocando={false} cadernoFechado={false} acesa semPessoas />
            </svg>,
        );
        // As etiquetas das prateleiras existem no desenho, e todas ficam dentro de um grupo escondido do leitor de tela.
        const etiquetas = Array.from(container.querySelectorAll('text')).filter((t) => ['10K', '220Ω', '1K', '4K7'].includes(t.textContent ?? ''));
        expect(etiquetas).toHaveLength(12); // 30 caixas; as quatro etiquetas se repetem três vezes cada
        expect(etiquetas.every((t) => t.closest('[aria-hidden="true"]') !== null)).toBe(true);
    });
});
