import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { CanalProps, MensagemDeTarefa } from '../tipos';
import Canal1989, { quebrar, telaDoPc } from './Canal1989';
import { canal } from './index';

// As conversas de verdade, de docs/mensagens/c-*.json: o teste confere o canal com o texto que o jogo vai usar.
const doDisco = import.meta.glob<MensagemDeTarefa[]>('../../../../docs/mensagens/c-*.json', { eager: true, import: 'default' });
const conversa = (id: string) => Object.entries(doDisco).find(([caminho]) => caminho.endsWith(`/${id}.json`))![1].filter((m) => m.respondeA === undefined);

const C1 = conversa('c-1');
const [MEMO, BBS, LIGACAO, FAX, BILHETE] = C1;
const LISTAGEM = conversa('c-4')[1];
const HERANCA = conversa('c-5')[4];

const RESPOSTA_BBS: MensagemDeTarefa = {
    id: BBS.respostas![2].id,
    respondeA: BBS.id,
    tarefa: 'c-1',
    etapa: 1,
    tipo: 'resposta',
    canal: 'bbs',
    de: { id: 'voce', nome: 'Ana' },
    corpo: BBS.respostas![2].texto,
    hora: '09:01',
};

function montar(props: Partial<CanalProps> = {}) {
    const onAbrir = vi.fn();
    const onResponder = vi.fn();
    const todas: CanalProps = {
        era: 1989,
        mensagens: C1,
        ativaId: null,
        lidas: new Set<string>(),
        novaId: null,
        nomeDoJogador: 'Ana',
        reduzirMovimento: false,
        onAbrir,
        onResponder,
        ...props,
    };
    const r = render(<Canal1989 {...todas} />);
    return { ...r, onAbrir, onResponder, props: todas };
}

const pilha = () => screen.getByRole('navigation', { name: 'O que chegou' });

describe('Canal de 1989', () => {
    it('cumpre o contrato comum dos canais', () => {
        expect(canal).toBe(Canal1989);
    });

    it('lista o que chegou com o mais novo em cima, cada um pelo seu meio, e conta os não lidos', () => {
        montar({ lidas: new Set([MEMO.id, BBS.id]) });
        const itens = within(pilha()).getAllByRole('button');
        expect(itens).toHaveLength(C1.length);
        expect(itens[0]).toHaveAccessibleName('Bilhete de Vânia, 16:10, não lido, conferido');
        expect(itens[1]).toHaveAccessibleName(/^Fax de Seu Orestes, ter, 7 de novembro, não lido, urgente$/);
        expect(itens[2]).toHaveAccessibleName(/^Ligação de Dona Nair/);
        expect(itens[3]).toHaveAccessibleName(/^Correio da BBS de Vânia, 08:52, lido$/);
        expect(itens[4]).toHaveAccessibleName(/^Comunicação interna de Seu Orestes, seg, 6 de novembro, lido$/);
        expect(within(pilha()).getByText('3 novos')).toBeInTheDocument();
        // a data longa vira dia/mês na pilha
        expect(within(itens[1]).getByText('7/11')).toBeInTheDocument();
    });

    it('abre o que foi clicado na pilha', () => {
        const { onAbrir } = montar();
        fireEvent.click(within(pilha()).getByRole('button', { name: /^Fax de Seu Orestes/ }));
        expect(onAbrir).toHaveBeenCalledWith(FAX.id);
    });

    it('mostra a mesa vazia e a mesa sem nada aberto', () => {
        const { unmount } = montar({ mensagens: [] });
        expect(screen.getByText(/Mesa limpa/)).toBeInTheDocument();
        unmount();
        montar();
        expect(screen.getByText(/Nada aberto/)).toBeInTheDocument();
    });

    it('a comunicação interna sai em papel timbrado, com o nome do jogador e a providência', () => {
        montar({ ativaId: MEMO.id, lidas: new Set([MEMO.id]), nomeDoJogador: 'Rafa' });
        const papel = screen.getByRole('article', { name: /^Comunicação interna de Seu Orestes: Comunicação interna nº 112\/89/ });
        expect(within(papel).getByText('BANCO GAROA S.A.')).toBeInTheDocument();
        expect(within(papel).getByText('Rafa, laboratório de computação')).toBeInTheDocument();
        expect(within(papel).getByText('Ao(À) programador(a) Rafa.')).toBeInTheDocument();
        expect(papel.textContent).not.toContain('{nome}');
        expect(within(papel).getByText(MEMO.pedido!)).toBeInTheDocument();
        expect(within(papel).getByText('LIDO')).toBeInTheDocument();
        expect(within(papel).getByText('sem ninguém saber quantos').tagName).toBe('STRONG');
    });

    it('o anexo de código mantém as chaves do C e numera as linhas', () => {
        montar({ ativaId: MEMO.id });
        const anexo = screen.getByLabelText('Anexo: HELLO.C (o começo)');
        const texto = anexo.querySelector('pre')!.textContent!;
        expect(texto).toMatch(/^ 1 typedef struct \{ int \*v; int n, cap; \} Vetor;\n/);
        expect(texto).toContain('11 }');
    });

    it('o fax traz a linha do aparelho, o carimbo de urgente e o relatório anexo', () => {
        montar({ ativaId: FAX.id });
        const papel = screen.getByRole('article', { name: /^Fax de Seu Orestes/ });
        expect(within(papel).getByText('07 NOV 89')).toBeInTheDocument();
        expect(within(papel).getByText('CPD BANCO GAROA')).toBeInTheDocument();
        expect(within(papel).getByRole('img', { name: 'Carimbo: urgente' })).toBeInTheDocument();
        expect(within(papel).getByText('NÃO LIDO')).toBeInTheDocument();
        expect(within(papel).getByLabelText('Anexo: Relatório da simulação (cartório)')).toHaveTextContent('nunca encolheu');
        expect(within(papel).getByText('-- fim da transmissão --')).toBeInTheDocument();
    });

    it('o correio da BBS aparece no terminal, com cabeçalho e o que fazer', () => {
        montar({ ativaId: BBS.id });
        const tela = screen.getByRole('article', { name: 'Correio da BBS de Vânia' });
        expect(within(tela).getByText('TOCA BBS · CORREIO')).toBeInTheDocument();
        expect(within(tela).getByText('VÂNIA')).toBeInTheDocument();
        expect(within(tela).getByText('ANA')).toBeInTheDocument();
        expect(within(tela).getByText('NOVA')).toBeInTheDocument();
        expect(within(tela).getByText(BBS.pedido!)).toBeInTheDocument();
        expect(within(tela).getByText('n = 5, cap = 8').tagName).toBe('STRONG');
    });

    it('a ligação mostra a fala no balão, palavra por palavra, e o que foi anotado', () => {
        montar({ ativaId: LIGACAO.id });
        const papel = screen.getByRole('article', { name: 'Ligação de Dona Nair' });
        expect(within(papel).getByText('some com tudo').closest('strong')).not.toBeNull();
        expect(papel.querySelectorAll('.c89-palavra').length).toBeGreaterThan(40);
        expect(within(papel).getByText(/Anotado no bloco/)).toBeInTheDocument();
        expect(within(papel).getByRole('img', { name: 'Carimbo: cobrança' })).toBeInTheDocument();
    });

    it('o bilhete vem no envelope do disquete; a herança traz o disquete com etiqueta', () => {
        const { unmount } = montar({ ativaId: BILHETE.id });
        expect(screen.getByRole('article', { name: 'Bilhete de Vânia' })).toHaveTextContent('De Vânia · 16:10');
        unmount();
        montar({ mensagens: conversa('c-5'), ativaId: HERANCA.id });
        expect(screen.getByLabelText('Anexo: disquete hello.c, NÃO FORMATAR, 360 KB')).toHaveTextContent('Disquete 5¼, 360 KB');
    });

    it('a listagem sai da impressora, em formulário contínuo', () => {
        montar({ mensagens: conversa('c-4'), ativaId: LISTAGEM.id });
        const papel = screen.getByRole('article', { name: 'Listagem de Vânia' });
        expect(papel.querySelectorAll('.c89-furos')).toHaveLength(2);
        expect(within(papel).getByLabelText('Anexo: Saída da madrugada')).toHaveTextContent('DDDDDDDD');
    });

    it('trata o corpo como texto, nunca como HTML', () => {
        const hostil: MensagemDeTarefa = { ...BBS, id: 'x', corpo: '<script>alert(1)</script> **<img src=x onerror=alert(2)>**' };
        montar({ mensagens: [hostil], ativaId: 'x' });
        expect(document.querySelector('.c89 script')).toBeNull();
        expect(document.querySelector('.c89 img[src="x"]')).toBeNull();
        expect(screen.getByRole('article').textContent).toContain('<script>alert(1)</script>');
    });

    it('todas as mensagens de 1989 abrem sem sobrar {nome} na tela', () => {
        for (const id of ['c-1', 'c-2', 'c-3', 'c-4', 'c-5']) {
            for (const m of conversa(id)) {
                const { unmount } = montar({ mensagens: conversa(id), ativaId: m.id });
                const aberto = document.querySelector('.c89-aberto')!;
                expect(aberto.querySelector('article')).not.toBeNull();
                expect(aberto.textContent).not.toContain('{nome}');
                unmount();
            }
        }
    });

    describe('chegada', () => {
        it('cada meio chega do seu jeito', () => {
            const casos: [MensagemDeTarefa, RegExp, string][] = [
                [MEMO, /^Comunicação interna/, 'malote'],
                [FAX, /^Fax/, 'fax'],
                [BBS, /^Correio da BBS/, 'modem'],
                [LIGACAO, /^Ligação/, 'toque'],
                [BILHETE, /^Bilhete/, 'cola'],
            ];
            for (const [m, nome, chegada] of casos) {
                const { unmount } = montar({ ativaId: m.id, novaId: m.id });
                expect(screen.getByRole('article', { name: nome })).toHaveAttribute('data-chegada', chegada);
                unmount();
            }
        });

        it('com menos movimento, tudo só aparece e nada sacode', () => {
            montar({ ativaId: FAX.id, novaId: FAX.id, reduzirMovimento: true });
            expect(screen.getByRole('article', { name: /^Fax/ })).toHaveAttribute('data-chegada', 'fade');
            expect(document.querySelector('.c89')).toHaveAttribute('data-reduzir');
            expect(document.querySelector('.c89-fax')).not.toHaveAttribute('data-recebendo');
        });

        it('chega uma vez só: abrir outra e voltar não anima de novo', () => {
            const { rerender, props } = montar({ ativaId: FAX.id, novaId: FAX.id });
            rerender(<Canal1989 {...props} ativaId={FAX.id} lidas={new Set([FAX.id])} />);
            expect(screen.getByRole('article', { name: /^Fax/ })).toHaveAttribute('data-chegada', 'fax');
            rerender(<Canal1989 {...props} ativaId={MEMO.id} />);
            rerender(<Canal1989 {...props} ativaId={FAX.id} />);
            expect(screen.getByRole('article', { name: /^Fax/ })).not.toHaveAttribute('data-chegada');
        });

        it('o modem revela o correio de cima para baixo, na ordem da tela', () => {
            montar({ ativaId: BBS.id, novaId: BBS.id });
            const tela = screen.getByRole('article', { name: /^Correio da BBS/ });
            const ordem = [...tela.querySelectorAll<HTMLElement>('.c89-linha')].map((el) => Number(el.style.getPropertyValue('--i')));
            expect(ordem.length).toBeGreaterThan(8);
            expect(ordem).toEqual(ordem.map((_, i) => i));
            expect(Number(tela.style.getPropertyValue('--total'))).toBe(ordem.length);
        });

        it('o objeto da mesa chama até a mensagem ser pega', () => {
            const casos: [MensagemDeTarefa, RegExp][] = [
                [LIGACAO, /O telefone está tocando: atender Dona Nair/],
                [FAX, /Chegou um fax: pegar o fax Seu Orestes/],
                [BBS, /Chegou correio na BBS: ler o correio Vânia/],
            ];
            for (const [m, nome] of casos) {
                const { onAbrir, unmount } = montar({ novaId: m.id });
                fireEvent.click(screen.getByRole('button', { name: nome }));
                expect(onAbrir).toHaveBeenCalledWith(m.id);
                unmount();
                const depois = montar({ novaId: m.id, lidas: new Set([m.id]) });
                expect(screen.queryByRole('button', { name: nome })).toBeNull();
                depois.unmount();
            }
        });

        it('a tela do PC mostra o correio que chegou e, fora isso, o pedido em comentário', () => {
            montar({ novaId: BBS.id });
            expect(document.querySelector('.c89-pc')).toHaveAttribute('data-modo', 'correio');
        });
    });

    describe('respostas', () => {
        it('a resposta guardada no servidor entra na conversa pelo mesmo meio', () => {
            montar({ ativaId: BBS.id, respostas: { [BBS.id]: BBS.respostas![0].id, [MEMO.id]: MEMO.respostas![1].id } });
            const itens = within(pilha()).getAllByRole('button');
            expect(itens).toHaveLength(C1.length + 2);
            expect(itens.filter((b) => /seu/.test(b.getAttribute('aria-label') ?? '')).map((b) => b.getAttribute('aria-label')!.split(' seu')[0])).toEqual([
                'Correio da BBS',
                'Bilhete',
            ]);
            expect(screen.getByRole('region', { name: 'Respostas' })).toHaveTextContent(`Você respondeu: “${BBS.respostas![0].texto}”`);
        });

        const semResposta = C1;

        it('escolher uma resposta responde com o id dela', () => {
            const { onResponder } = montar({ mensagens: semResposta, ativaId: MEMO.id });
            const regiao = screen.getByRole('region', { name: 'Respostas' });
            expect(within(regiao).getByRole('heading')).toHaveTextContent('Responder com um bilhete');
            expect(within(regiao).getAllByRole('button')).toHaveLength(3);
            fireEvent.click(within(regiao).getByRole('button', { name: /Quantos boletins/ }));
            expect(onResponder).toHaveBeenCalledWith(MEMO.id, 'c-1-demanda-r2');
        });

        it('na BBS, responde pela BBS', () => {
            montar({ ativaId: BBS.id });
            expect(within(screen.getByRole('region', { name: 'Respostas' })).getByRole('heading')).toHaveTextContent('Responder pela BBS');
        });

        it('sem onResponder, não há respostas', () => {
            montar({ ativaId: MEMO.id, onResponder: undefined });
            expect(screen.queryByRole('region', { name: 'Respostas' })).toBeNull();
        });

        it('depois de respondida, mostra o que foi enviado; a resposta na BBS sai no terminal', () => {
            const comResposta = [MEMO, BBS, RESPOSTA_BBS, LIGACAO];
            const { unmount } = montar({ mensagens: comResposta, ativaId: BBS.id });
            const regiao = screen.getByRole('region', { name: 'Respostas' });
            expect(within(regiao).queryByRole('button')).toBeNull();
            expect(regiao).toHaveTextContent(`ENVIADAVocê respondeu: “${RESPOSTA_BBS.corpo}”`);
            unmount();
            montar({ mensagens: comResposta, ativaId: RESPOSTA_BBS.id });
            expect(screen.getByRole('article', { name: 'Sua resposta na BBS' })).toHaveTextContent('MENSAGEM ENVIADA');
        });
    });

    it('a tela do PC quebra o pedido em linhas curtas', () => {
        expect(quebrar('um dois três quatro', 9)).toEqual(['um dois', 'três', 'quatro']);
        const tela = telaDoPc(C1, LIGACAO, null);
        expect(tela.modo).toBe('editor');
        expect(tela.linhas[0]).toBe('/* PEDIDO');
        expect(tela.linhas.slice(1, -1).join(' ')).toBe(LIGACAO.pedido);
        expect(tela.linhas.every((l) => l.length <= 27)).toBe(true);
        expect(telaDoPc([], null, null).linhas[0]).toBe('/* memória: 640k */');
        expect(telaDoPc(C1, null, BBS)).toMatchObject({ modo: 'correio', });
        expect(telaDoPc(C1, null, BBS).linhas.slice(0, 2)).toEqual(['1 MENSAGEM NOVA', 'DE: VÂNIA']);
    });
});
