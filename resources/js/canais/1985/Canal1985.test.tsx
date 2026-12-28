import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { CanalProps, MensagemDeTarefa } from '../tipos';
import Canal1985, { quebrar, telaDoMicro } from './Canal1985';
import { MENSAGENS_ASM1 } from './exemplos';
import { canal } from './index';
import { papelDa, respondida } from './modelo';

const [MEMO, BILHETE, RESPOSTA, LIGACAO, LISTAGEM, ELOGIO] = MENSAGENS_ASM1;

function montar(props: Partial<CanalProps> = {}) {
    const onAbrir = vi.fn();
    const onResponder = vi.fn();
    const todas: CanalProps = {
        era: 1985,
        mensagens: MENSAGENS_ASM1,
        ativaId: null,
        lidas: new Set<string>(),
        novaId: null,
        nomeDoJogador: 'Ana',
        reduzirMovimento: false,
        onAbrir,
        onResponder,
        ...props,
    };
    const r = render(<Canal1985 {...todas} />);
    return { ...r, onAbrir, onResponder, props: todas };
}

const pilha = () => screen.getByRole('navigation', { name: 'Pilha de papéis' });

describe('Canal de 1985', () => {
    it('cumpre o contrato comum dos canais', () => {
        expect(canal).toBe(Canal1985);
    });

    it('empilha os papéis com o mais novo em cima e marca os não lidos', () => {
        montar({ lidas: new Set([MEMO.id, BILHETE.id]) });
        const itens = within(pilha()).getAllByRole('button');
        expect(itens).toHaveLength(MENSAGENS_ASM1.length);
        expect(itens[0]).toHaveAccessibleName(/Bilhete de Profa\. Dalva Quintanilha, 16:30, não lido/);
        expect(itens.at(-1)).toHaveAccessibleName(/Memorando de Ademir Bastos.*, lido/);
        expect(within(pilha()).getByText('3 novos')).toBeInTheDocument();
        expect(itens.find((b) => /seu/.test(b.getAttribute('aria-label') ?? ''))).toHaveTextContent('CÓPIA');
    });

    it('abre o papel clicado na pilha', () => {
        const { onAbrir } = montar();
        fireEvent.click(within(pilha()).getByRole('button', { name: /Ligação de Seu Tadeu/ }));
        expect(onAbrir).toHaveBeenCalledWith(LIGACAO.id);
    });

    it('mostra a mesa vazia e a mesa sem nada aberto', () => {
        const { unmount } = montar({ mensagens: [] });
        expect(screen.getByText(/Mesa limpa/)).toBeInTheDocument();
        unmount();
        montar();
        expect(screen.getByText(/Nada aberto/)).toBeInTheDocument();
    });

    it('imprime o memorando com timbre do CPD, destinatário e o pedido', () => {
        montar({ ativaId: MEMO.id, lidas: new Set([MEMO.id]) });
        const papel = screen.getByRole('article', { name: /Memorando de Ademir Bastos: Soma das vendas/ });
        expect(within(papel).getByText('CPD')).toBeInTheDocument();
        expect(within(papel).getByText('Ana, programação')).toBeInTheDocument();
        expect(within(papel).getByText(MEMO.pedido!)).toBeInTheDocument();
        expect(within(papel).getByText('LIDO')).toBeInTheDocument();
        expect(within(papel).getByText('NUMS').tagName).toBe('CODE');
        expect(within(papel).getByText('AX').tagName).toBe('STRONG');
    });

    it('carimba URGENTE a listagem de urgência alta e mostra os anexos impressos', () => {
        montar({ ativaId: LISTAGEM.id });
        const papel = screen.getByRole('article', { name: /Listagem de Ademir Bastos/ });
        expect(within(papel).getByRole('img', { name: 'Carimbo: urgente' })).toBeInTheDocument();
        expect(within(papel).getByText('NÃO LIDO')).toBeInTheDocument();
        const tabela = within(papel).getByRole('table');
        expect(within(tabela).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Hora', 'Peça', 'Valor']);
        expect(within(tabela).getAllByRole('row')).toHaveLength(5);
        expect(within(papel).getByLabelText('Anexo: Saída do DEBUG')).toHaveTextContent('AX=05B7');
    });

    it('numera a listagem de código como o EDLIN', () => {
        montar({ ativaId: MEMO.id });
        const anexo = screen.getByLabelText('Anexo: HELLO.ASM (listagem do EDLIN)');
        expect(anexo.querySelector('pre')?.textContent).toMatch(/^   1:DADOS   SEGMENT\n/);
        expect(anexo.querySelector('pre')?.textContent).toContain('  16:        END  INICIO');
    });

    it('grampeia o desenho como imagem segura e mostra o disquete', () => {
        montar({ ativaId: ELOGIO.id });
        const img = screen.getByRole('img', { name: /Desenho à mão/ });
        expect(img.getAttribute('src')).toMatch(/^data:image\/svg\+xml;utf8,/);
        expect(document.querySelector('.c85-anexo-imagem svg')).toBeNull();
        expect(screen.getByLabelText('Anexo: disquete HELLO.ASM, 2 KB')).toHaveTextContent('Disquete 5¼, 2 KB');
        expect(screen.getByRole('img', { name: 'Carimbo: conferido' })).toBeInTheDocument();
    });

    it('trata o corpo como texto, nunca como HTML', () => {
        const hostil: MensagemDeTarefa = { ...MEMO, id: 'x', corpo: '<script>alert(1)</script> **<img src=x onerror=alert(2)>**' };
        montar({ mensagens: [hostil], ativaId: 'x' });
        expect(document.querySelector('.c85 script')).toBeNull();
        expect(document.querySelector('.c85 img[src="x"]')).toBeNull();
        expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
    });

    it('canal de outra época vira memorando', () => {
        const email: MensagemDeTarefa = { ...MEMO, id: 'e', canal: 'email' };
        expect(papelDa(email)).toBe('memorando');
        montar({ mensagens: [email], ativaId: 'e' });
        expect(screen.getByRole('article', { name: /^Memorando de Ademir/ })).toBeInTheDocument();
    });

    it('a resposta do jogador aparece como cópia em carbono', () => {
        montar({ ativaId: RESPOSTA.id });
        expect(screen.getByRole('article', { name: 'Cópia do seu bilhete' })).toHaveTextContent('CÓPIA · seu bilhete');
    });

    it('a ligação mostra a fala no balão e o que foi anotado', () => {
        montar({ ativaId: LIGACAO.id });
        const papel = screen.getByRole('article', { name: 'Ligação de Seu Tadeu' });
        expect(within(papel).getByText('nada').closest('strong')).not.toBeNull();
        expect(within(papel).getByText(/Anotado no caderno/)).toBeInTheDocument();
        expect(within(papel).getByRole('img', { name: 'Carimbo: cobrança' })).toBeInTheDocument();
    });

    describe('chegada', () => {
        it('memorando novo sai da impressora; com menos movimento, só aparece', () => {
            const { unmount } = montar({ ativaId: MEMO.id, novaId: MEMO.id });
            expect(screen.getByRole('article', { name: /Memorando/ })).toHaveAttribute('data-chegada', 'impressora');
            unmount();
            montar({ ativaId: MEMO.id, novaId: MEMO.id, reduzirMovimento: true });
            expect(screen.getByRole('article', { name: /Memorando/ })).toHaveAttribute('data-chegada', 'fade');
        });

        it('bilhete cola e ligação toca', () => {
            const { unmount } = montar({ ativaId: BILHETE.id, novaId: BILHETE.id });
            expect(screen.getByRole('article', { name: /Bilhete de Naldo/ })).toHaveAttribute('data-chegada', 'cola');
            unmount();
            montar({ ativaId: LIGACAO.id, novaId: LIGACAO.id });
            expect(screen.getByRole('article', { name: /Ligação/ })).toHaveAttribute('data-chegada', 'toque');
        });

        it('anima uma vez só: abrir outro papel e voltar não imprime de novo', () => {
            const { rerender, props } = montar({ ativaId: MEMO.id, novaId: MEMO.id });
            rerender(<Canal1985 {...props} ativaId={MEMO.id} lidas={new Set([MEMO.id])} />);
            expect(screen.getByRole('article', { name: /Memorando/ })).toHaveAttribute('data-chegada', 'impressora');
            rerender(<Canal1985 {...props} ativaId={BILHETE.id} />);
            rerender(<Canal1985 {...props} ativaId={MEMO.id} />);
            expect(screen.getByRole('article', { name: /Memorando/ })).not.toHaveAttribute('data-chegada');
        });

        it('a impressora segue a ordem do papel, de cima para baixo', () => {
            montar({ ativaId: LISTAGEM.id, novaId: LISTAGEM.id });
            const papel = screen.getByRole('article', { name: /Listagem/ });
            const ordem = [...papel.querySelectorAll<HTMLElement>('.c85-linha')].map((el) => {
                const v = el.style.getPropertyValue('--i') || /--i:\s*(\d+)/.exec(el.getAttribute('style') ?? '')?.[1];
                return Number(v);
            });
            expect(ordem.length).toBeGreaterThan(10);
            expect(ordem).toEqual(ordem.map((_, i) => i));
            expect(Number(papel.style.getPropertyValue('--total'))).toBe(ordem.length);
        });

        it('papel antigo aberto não anima', () => {
            montar({ ativaId: MEMO.id, novaId: LISTAGEM.id });
            expect(screen.getByRole('article', { name: /Memorando/ })).not.toHaveAttribute('data-chegada');
        });

        it('o telefone toca até ser atendido', () => {
            const { onAbrir, unmount } = montar({ novaId: LIGACAO.id });
            fireEvent.click(screen.getByRole('button', { name: /O telefone está tocando: atender Seu Tadeu/ }));
            expect(onAbrir).toHaveBeenCalledWith(LIGACAO.id);
            unmount();
            montar({ novaId: LIGACAO.id, lidas: new Set([LIGACAO.id]) });
            expect(screen.queryByRole('button', { name: /telefone está tocando/ })).toBeNull();
        });
    });

    describe('rascunhos de resposta', () => {
        const semResposta = MENSAGENS_ASM1.filter((m) => m.id !== RESPOSTA.id);

        it('escolher um rascunho responde com o id dele', () => {
            const { onResponder } = montar({ mensagens: semResposta, ativaId: BILHETE.id });
            const rascunhos = screen.getByRole('region', { name: 'Rascunhos de resposta' });
            expect(within(rascunhos).getAllByRole('button')).toHaveLength(3);
            fireEvent.click(within(rascunhos).getByRole('button', { name: /Te devo um café/ }));
            expect(onResponder).toHaveBeenCalledWith(BILHETE.id, 'r1');
        });

        it('sem onResponder, não há rascunhos', () => {
            montar({ mensagens: semResposta, ativaId: BILHETE.id, onResponder: undefined });
            expect(screen.queryByRole('region', { name: 'Rascunhos de resposta' })).toBeNull();
        });

        it('depois de respondida, troca os rascunhos por um carimbo de envio', () => {
            expect(respondida(BILHETE, MENSAGENS_ASM1)).toBe('r3');
            montar({ ativaId: BILHETE.id });
            const regiao = screen.getByRole('region', { name: 'Rascunhos de resposta' });
            expect(within(regiao).queryByRole('button')).toBeNull();
            expect(regiao).toHaveTextContent('ENVIADO');
        });

        it('a resposta enviada aparece como balão do jogador, logo abaixo do papel', () => {
            montar({ ativaId: BILHETE.id });
            const balao = screen.getByLabelText('Sua resposta: E o AX? Ele começa em zero sozinho?');
            expect(balao.tagName).toBe('FIGURE');
            expect(balao).toHaveTextContent('Você');
            expect(balao).toHaveTextContent('E o AX? Ele começa em zero sozinho?');
        });

        it('sem resposta enviada, não há balão do jogador', () => {
            montar({ mensagens: semResposta, ativaId: BILHETE.id });
            expect(screen.queryByLabelText(/^Sua resposta:/)).toBeNull();
        });
    });

    it('a tela do micro mostra o pedido aberto, em linhas curtas', () => {
        expect(quebrar('um dois três quatro', 9)).toEqual(['um dois', 'três', 'quatro']);
        const tela = telaDoMicro(MENSAGENS_ASM1, LIGACAO);
        expect(tela[0]).toBe('A>TYPE PEDIDO');
        expect(tela.slice(1).join(' ')).toBe(LIGACAO.pedido!.toUpperCase());
        expect(tela.every((l) => l.length <= 18)).toBe(true);
        expect(telaDoMicro([], null)).toEqual(['A>DIR *.TXT', 'NENHUM PEDIDO']);
    });
});
