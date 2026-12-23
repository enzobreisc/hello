import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { canalDaEra, carregarCanal } from '../registro';
import type { CanalProps, MensagemDeTarefa } from '../tipos';
import Canal2015, { ABAS_DE_CENARIO, TEMPO_DIGITANDO, TEMPO_VIBRANDO } from './Canal2015';
import { CONVERSAS_2015, conversa } from './exemplos';
import { canal } from './index';

const JS1 = conversa('js-1');
const [DEMANDA, E1, E2, E3, FIM] = JS1; // quadro, chat, email, celular, chat

function montar(props: Partial<CanalProps> = {}) {
    const onAbrir = vi.fn();
    const onResponder = vi.fn();
    const todas: CanalProps = {
        era: 2015,
        mensagens: JS1,
        ativaId: null,
        lidas: new Set<string>(),
        novaId: null,
        nomeDoJogador: 'Ana',
        reduzirMovimento: false,
        onAbrir,
        onResponder,
        ...props,
    };
    const r = render(<Canal2015 {...todas} />);
    return { ...r, onAbrir, onResponder, props: todas };
}

const abas = () => within(screen.getByRole('tablist', { name: 'Abas do navegador' })).getAllByRole('tab');
const aba = (nome: RegExp) => within(screen.getByRole('tablist', { name: 'Abas do navegador' })).getByRole('tab', { name: nome });

afterEach(() => {
    vi.useRealTimers();
});

describe('Canal de 2015', () => {
    it('cumpre o contrato comum e está no registro de canais', async () => {
        expect(canal).toBe(Canal2015);
        expect(canalDaEra(2015).proprio).toBe(true);
        expect(await carregarCanal(2015)).toMatchObject({ Canal: Canal2015 });
    });

    it('o navegador tem vinte abas: três de verdade, com o que não foi lido, e as de cenário escondidas do leitor de tela', () => {
        montar();
        expect(abas().map((a) => a.getAttribute('aria-label'))).toEqual(['Prosa, 2 novas', 'Caixa, 1 nova', 'Mural, 1 nova']);
        expect(3 + ABAS_DE_CENARIO.length).toBe(20);
        expect(screen.getByText('20 abas')).toBeInTheDocument();
        expect(screen.getByText('localhost:3000').closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('a aba segue a mensagem aberta; trocar de aba não abre nada', () => {
        const { onAbrir } = montar({ ativaId: E2.id, lidas: new Set([E2.id]) });
        expect(aba(/^Caixa/)).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('article', { name: /E-mail de Seu Armando: Re: Busca dispara a cada letra/ })).toBeInTheDocument();
        fireEvent.click(aba(/^Mural/));
        expect(aba(/^Mural/)).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('region', { name: 'Coluna Feito' })).toBeInTheDocument();
        expect(onAbrir).not.toHaveBeenCalled();
    });

    it('as setas andam entre as abas', () => {
        montar({ ativaId: E1.id });
        fireEvent.keyDown(aba(/^Prosa/), { key: 'ArrowRight' });
        expect(aba(/^Caixa/)).toHaveAttribute('aria-selected', 'true');
        expect(aba(/^Caixa/)).toHaveFocus();
        fireEvent.keyDown(aba(/^Caixa/), { key: 'ArrowLeft' });
        fireEvent.keyDown(aba(/^Prosa/), { key: 'ArrowLeft' });
        expect(aba(/^Mural/)).toHaveAttribute('aria-selected', 'true');
    });

    it('no chat, a mensagem nova vem depois da linha "novas" e abrir chama onAbrir', () => {
        const { onAbrir } = montar({ ativaId: E1.id, lidas: new Set([DEMANDA.id, E1.id, E2.id, E3.id]) });
        const canalChat = screen.getByRole('region', { name: 'Canal #busca' });
        expect(within(canalChat).getAllByRole('article').map((a) => a.getAttribute('aria-label'))).toEqual(['Mensagem de Leo', 'Mensagem de Bia']);
        expect(within(canalChat).getByText('novas')).toBeInTheDocument();
        fireEvent.click(within(canalChat).getByRole('button', { name: /^Bia, tech lead, 17:58, não lida/ }));
        expect(onAbrir).toHaveBeenCalledWith(FIM.id);
        expect(within(canalChat).getByText('cinco').tagName).toBe('STRONG');
        expect(within(canalChat).getByText('hello').tagName).toBe('CODE');
    });

    it('o e-mail mostra assunto, remetente, o nome do jogador e a lista com o não lido em destaque', () => {
        montar({ ativaId: E2.id, nomeDoJogador: 'Rê' });
        const email = screen.getByRole('article', { name: /E-mail de Seu Armando/ });
        expect(within(email).getByRole('heading', { name: 'Re: Busca dispara a cada letra' })).toBeInTheDocument();
        expect(within(email).getByText('Rê')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /E-mail de Seu Armando: Re: Busca dispara a cada letra, 11:05, não lido/ })).toHaveAttribute('aria-current', 'true');
    });

    it('o cartão do quadro anda com as etapas e mostra a lista de verificação', () => {
        const { unmount } = montar({ mensagens: [DEMANDA, E1, E2], ativaId: DEMANDA.id });
        expect(within(screen.getByRole('region', { name: 'Coluna Fazendo' })).getByRole('button', { name: /Cartão js-1: Busca dispara a cada letra, coluna Fazendo, 1 de 2 etapas/ })).toBeInTheDocument();
        const cartao = screen.getByRole('article', { name: 'Cartão: Busca dispara a cada letra' });
        const etapas = within(cartao).getByRole('region', { name: 'Etapas' });
        expect(within(etapas).getAllByRole('listitem').map((li) => li.hasAttribute('data-feito'))).toEqual([true, false]);
        expect(within(cartao).getByLabelText('Anexo: acesso.log, sexta, 10:14')).toHaveTextContent('GET /busca?q=eletr 503');
        fireEvent.click(within(cartao).getByRole('button', { name: 'Fechar cartão' }));
        expect(screen.queryByRole('article', { name: /^Cartão:/ })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /^Cartão js-1/ }));
        expect(screen.getByRole('article', { name: /^Cartão:/ })).toBeInTheDocument();
        unmount();
        montar({ ativaId: DEMANDA.id });
        expect(within(screen.getByRole('region', { name: 'Coluna Feito' })).getByRole('button', { name: /Cartão js-1.*3 de 3 etapas/ })).toBeInTheDocument();
    });

    it('cartão que só existe no e-mail: clicar abre a demanda de onde ele veio', () => {
        const js2 = conversa('js-2');
        const { onAbrir } = montar({ mensagens: js2.slice(0, 2), ativaId: js2[1].id });
        fireEvent.click(aba(/^Mural/));
        fireEvent.click(screen.getByRole('button', { name: /^Cartão js-2/ }));
        expect(onAbrir).toHaveBeenCalledWith(js2[0].id);
    });

    it('o celular acende com o aviso; tocar abre a conversa em balões', () => {
        const { onAbrir, unmount } = montar({ reduzirMovimento: true });
        const avisos = screen.getByRole('list', { name: 'Avisos do celular' });
        fireEvent.click(within(avisos).getByRole('button', { name: /Mensagem de Carol no celular, 15:42: abrir/ }));
        expect(onAbrir).toHaveBeenCalledWith(E3.id);
        unmount();
        montar({ ativaId: E3.id, lidas: new Set([E3.id]) });
        const conversaNoCelular = screen.getByRole('region', { name: 'Conversa com Carol no celular' });
        expect(within(conversaNoCelular).getByText('X').tagName).toBe('STRONG');
        expect(screen.queryByRole('list', { name: 'Avisos do celular' })).toBeNull();
    });

    it('o bilhete colado no monitor traz o pedido da vez', () => {
        montar({ ativaId: E2.id });
        expect(screen.getByLabelText(`Bilhete colado no monitor: ${E2.pedido}`)).toBeInTheDocument();
    });

    it('mesa vazia não quebra', () => {
        montar({ mensagens: [] });
        expect(screen.getByText('Ninguém escreveu em #geral hoje.')).toBeInTheDocument();
        expect(screen.getByText('Nenhuma mensagem')).toBeInTheDocument();
        expect(screen.queryByLabelText(/Bilhete colado/)).toBeNull();
    });

    it('trata o corpo como texto, nunca como HTML', () => {
        const hostil: MensagemDeTarefa = { ...E1, id: 'x', corpo: '<script>alert(1)</script> **<img src=x onerror=alert(2)>**' };
        montar({ mensagens: [hostil], ativaId: 'x' });
        expect(document.querySelector('.c15 script')).toBeNull();
        expect(document.querySelector('.c15 img[src="x"]')).toBeNull();
        expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
    });

    it('canal de outra época cai no meio equivalente de 2015', () => {
        const memorando: MensagemDeTarefa = { ...E2, id: 'm', canal: 'memorando' };
        montar({ mensagens: [memorando], ativaId: 'm' });
        expect(aba(/^Caixa/)).toHaveAttribute('aria-selected', 'true');
    });

    describe('respostas', () => {
        it('escolher uma resposta chama onResponder e mostra a mensagem do jogador na hora', () => {
            const { onResponder } = montar({ ativaId: E1.id });
            const regiao = screen.getByRole('region', { name: 'Respostas rápidas' });
            fireEvent.click(within(regiao).getByRole('button', { name: E1.respostas![0].texto }));
            expect(onResponder).toHaveBeenCalledWith(E1.id, E1.respostas![0].id);
            expect(screen.getByRole('region', { name: 'Respostas rápidas' })).toHaveTextContent(`Você respondeu: “${E1.respostas![0].texto}”`);
            expect(within(screen.getByRole('region', { name: 'Canal #busca' })).getByRole('article', { name: 'Sua mensagem' })).toHaveTextContent('Ana');
        });

        it('a resposta guardada pelo servidor aparece e trava as outras', () => {
            const { onResponder } = montar({ ativaId: E1.id, respostas: { [E1.id]: E1.respostas![2].id } });
            expect(screen.getByRole('region', { name: 'Respostas rápidas' })).toHaveTextContent('Você respondeu');
            expect(within(screen.getByRole('region', { name: 'Respostas rápidas' })).queryByRole('button')).toBeNull();
            expect(screen.getByRole('article', { name: 'Sua mensagem' })).toHaveTextContent(E1.respostas![2].texto);
            expect(onResponder).not.toHaveBeenCalled();
        });

        it('sem onResponder, não há respostas rápidas', () => {
            montar({ ativaId: E1.id, onResponder: undefined });
            expect(screen.queryByRole('region', { name: 'Respostas rápidas' })).toBeNull();
        });

        it('no e-mail, no cartão e no celular também dá para responder', () => {
            for (const m of [E2, DEMANDA, E3]) {
                const { unmount, onResponder } = montar({ ativaId: m.id });
                const regiao = screen.getByRole('region', { name: 'Respostas rápidas' });
                fireEvent.click(within(regiao).getAllByRole('button')[0]);
                expect(onResponder).toHaveBeenCalledWith(m.id, m.respostas![0].id);
                unmount();
            }
        });
    });

    describe('chegada', () => {
        it('no chat, o remetente digita um instante e a mensagem sobe', () => {
            vi.useFakeTimers();
            montar({ mensagens: [DEMANDA, E1], novaId: E1.id });
            expect(screen.getByText('Leo está digitando…')).toBeInTheDocument();
            expect(screen.queryByRole('article', { name: 'Mensagem de Leo' })).toBeNull();
            act(() => {
                vi.advanceTimersByTime(TEMPO_DIGITANDO);
            });
            expect(screen.queryByText('Leo está digitando…')).toBeNull();
            expect(screen.getByRole('article', { name: 'Mensagem de Leo' })).toHaveAttribute('data-chegada', 'sobe');
        });

        it('abrir a mensagem enquanto ela é digitada mostra de uma vez', () => {
            vi.useFakeTimers();
            const { rerender, props } = montar({ mensagens: [DEMANDA, E1], novaId: E1.id });
            rerender(<Canal2015 {...props} mensagens={[DEMANDA, E1]} novaId={E1.id} ativaId={E1.id} />);
            expect(screen.getByRole('article', { name: 'Mensagem de Leo' })).toBeInTheDocument();
        });

        it('com menos movimento, ninguém digita e tudo só aparece', () => {
            montar({ mensagens: [DEMANDA, E1], novaId: E1.id, reduzirMovimento: true });
            expect(screen.queryByText(/está digitando/)).toBeNull();
            expect(screen.getByRole('article', { name: 'Mensagem de Leo' })).toHaveAttribute('data-chegada', 'fade');
            expect(screen.getByRole('region', { name: 'Mesa do dev, 2015' })).toHaveAttribute('data-reduzir', 'true');
        });

        it('e-mail entra na lista; cartão cai na coluna', () => {
            const { unmount } = montar({ mensagens: [DEMANDA, E1, E2], novaId: E2.id, ativaId: E2.id });
            expect(screen.getByRole('button', { name: /E-mail de Seu Armando/ }).closest('li')).toHaveAttribute('data-chegada', 'entra');
            unmount();
            montar({ mensagens: [DEMANDA], novaId: DEMANDA.id });
            expect(screen.getByRole('button', { name: /^Cartão js-1/ })).toHaveAttribute('data-chegada', 'cai');
        });

        it('anima uma vez só: trocar de aba e voltar não repete a chegada', () => {
            const { onAbrir } = montar({ mensagens: [DEMANDA, E1, E2], novaId: E2.id, ativaId: E2.id });
            expect(onAbrir).not.toHaveBeenCalled();
            fireEvent.click(aba(/^Prosa/));
            fireEvent.click(aba(/^Caixa/));
            expect(screen.getByRole('button', { name: /E-mail de Seu Armando/ }).closest('li')).not.toHaveAttribute('data-chegada');
        });

        it('o celular vibra quando chega mensagem nele, e para sozinho', () => {
            vi.useFakeTimers();
            const { container } = montar({ mensagens: JS1.slice(0, 4), novaId: E3.id });
            const celular = container.querySelector('.c15-celular')!;
            expect(celular).toHaveAttribute('data-vibrando');
            act(() => {
                vi.advanceTimersByTime(TEMPO_VIBRANDO);
            });
            expect(celular).not.toHaveAttribute('data-vibrando');
        });

        it('com menos movimento, o celular não vibra', () => {
            const { container } = montar({ mensagens: JS1.slice(0, 4), novaId: E3.id, reduzirMovimento: true });
            expect(container.querySelector('.c15-celular')).not.toHaveAttribute('data-vibrando');
        });
    });

    it('abre qualquer mensagem de js-1 a js-5 sem quebrar', () => {
        for (const lista of Object.values(CONVERSAS_2015)) {
            for (const m of lista) {
                const { unmount } = montar({ mensagens: lista, ativaId: m.id, lidas: new Set([m.id]), reduzirMovimento: true });
                expect(screen.getByRole('region', { name: 'Mesa do dev, 2015' })).toBeInTheDocument();
                unmount();
            }
        }
    });
});
