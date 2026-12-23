import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CanalProps, MensagemDeTarefa } from '../tipos';
import Canal2000, { TEMPO_DE_DOWNLOAD, contatos, lembrete } from './Canal2000';
import { MENSAGENS_EXEMPLO } from './exemplos';
import { canal } from './index';
import Notificacao2000 from './Notificacao2000';
import { ehEraDoCanal } from '../conversa';
import { canalDaEra, carregarCanal } from '../registro';

const [DEMANDA, PSIU, SUA, SALA, HELLO, FIM] = MENSAGENS_EXEMPLO;

function montar(props: Partial<CanalProps> = {}) {
    const onAbrir = vi.fn();
    const onResponder = vi.fn();
    const todas: CanalProps = {
        era: 2000,
        mensagens: MENSAGENS_EXEMPLO,
        ativaId: null,
        lidas: new Set<string>(),
        novaId: null,
        nomeDoJogador: 'Ana',
        reduzirMovimento: false,
        onAbrir,
        onResponder,
        ...props,
    };
    const r = render(<Canal2000 {...todas} />);
    return { ...r, onAbrir, onResponder, props: todas };
}

const caixa = () => screen.getByRole('navigation', { name: 'Caixa de entrada' });
const conversas = () => screen.getByRole('navigation', { name: 'Conversas: Psiu e sala' });

afterEach(() => vi.useRealTimers());

describe('Canal de 2000', () => {
    it('cumpre o contrato comum dos canais e está no registro das épocas', async () => {
        expect(canal).toBe(Canal2000);
        expect(canalDaEra(2000).proprio).toBe(true);
        expect(await carregarCanal(2000)).toEqual({ Canal: Canal2000, Notificacao: Notificacao2000 });
        expect(ehEraDoCanal(2000)).toBe(true);
    });

    it('a caixa de entrada lista os e-mails, o mais novo em cima, com prioridade e anexo', () => {
        montar({ lidas: new Set([DEMANDA.id]) });
        const itens = within(caixa()).getAllByRole('button');
        expect(itens).toHaveLength(2);
        expect(itens[0]).toHaveAccessibleName(/E-mail de Dr\. Fausto Rodovalho: Re: Site cumprimentando a vírgula, ter, 15 de agosto, não lido, com anexo/);
        expect(itens[1]).toHaveAccessibleName(/E-mail de Kelly: Fale conosco do Dr\. Fausto, seg, 14 de agosto, lido, com anexo/);
        expect(within(caixa()).getByText('1 nova')).toBeInTheDocument();
    });

    it('o Psiu agrupa por contato e a sala é uma só, com as novas contadas', () => {
        montar({ lidas: new Set([PSIU.id]) });
        const itens = within(conversas()).getAllByRole('button');
        expect(itens.map((b) => b.getAttribute('aria-label'))).toEqual([
            'Psiu de Tico, 00:13, tudo lido',
            'Sala #agencia, 01:03, 1 nova',
            'Psiu de Hello, 01:05, 1 nova',
        ]);
    });

    it('clicar abre a mensagem: no contato, a primeira que falta ler', () => {
        const { onAbrir } = montar();
        fireEvent.click(within(caixa()).getByRole('button', { name: /E-mail de Kelly/ }));
        expect(onAbrir).toHaveBeenLastCalledWith(DEMANDA.id);
        fireEvent.click(within(conversas()).getByRole('button', { name: /Sala #agencia/ }));
        expect(onAbrir).toHaveBeenLastCalledWith(SALA.id);
        expect(contatos(MENSAGENS_EXEMPLO, new Set()).find((c) => c.chave === 'psiu:tico')?.abrir.id).toBe(PSIU.id);
    });

    it('a barra de tarefas abre cada programa e mostra quantas faltam', () => {
        const { onAbrir } = montar({ lidas: new Set([DEMANDA.id, PSIU.id]) });
        const barra = screen.getByRole('group', { name: 'Barra de tarefas' });
        fireEvent.click(within(barra).getByRole('button', { name: 'Carteiro, 1 nova' }));
        expect(onAbrir).toHaveBeenLastCalledWith(FIM.id);
        fireEvent.click(within(barra).getByRole('button', { name: 'Psiu, 1 nova' }));
        expect(onAbrir).toHaveBeenLastCalledWith(HELLO.id);
        expect(within(barra).getByText('Conectado a 56.000 bps')).toBeInTheDocument();
        expect(within(barra).getByText('01:05')).toBeInTheDocument();
    });

    it('mostra a mesa vazia e a tela sem nada aberto', () => {
        const { unmount } = montar({ mensagens: [] });
        expect(screen.getByText(/Caixa vazia/)).toBeInTheDocument();
        expect(screen.getByText(/a internet custa um pulso só/)).toBeInTheDocument();
        unmount();
        montar();
        expect(screen.getByText(/Nada aberto/)).toBeInTheDocument();
    });

    it('abre o e-mail com cabeçalho, nome do jogador, pedido e anexo', () => {
        montar({ ativaId: DEMANDA.id, lidas: new Set([DEMANDA.id]) });
        const email = screen.getByRole('article', { name: 'E-mail de Kelly: Fale conosco do Dr. Fausto' });
        expect(within(email).getByText('Ana,')).toBeInTheDocument();
        expect(within(email).getByText('<h1>hello, NOME</h1>').tagName).toBe('CODE');
        expect(within(email).getByText('não pode virar HTML').tagName).toBe('STRONG');
        expect(within(email).getByText(DEMANDA.pedido!)).toBeInTheDocument();
        expect(within(email).getByLabelText('Anexo: arquivo hello.php, 1 KB')).toBeInTheDocument();
        expect(screen.getByText('Mensagem lida')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: /Responder/ })).toBeInTheDocument();
    });

    it('o e-mail aberto mostra tabela e a figura que não baixou, com a descrição', () => {
        montar({ ativaId: FIM.id });
        const tabela = screen.getByRole('table');
        expect(
            within(tabela)
                .getAllByRole('columnheader')
                .map((c) => c.textContent),
        ).toEqual(['Nome', 'Saiu']);
        expect(within(tabela).getByText('<b>ADMIN</b>')).toBeInTheDocument();
        expect(screen.getByLabelText('Anexo: Foto da frota')).toHaveTextContent('Três caminhões no pátio');
        expect(screen.getByText('Mensagem nova')).toBeInTheDocument();
    });

    it('a conversa do Psiu mostra o histórico com o contato e a fala do jogador; respondida, não oferece de novo', () => {
        montar({ ativaId: PSIU.id });
        const janela = screen.getByRole('region', { name: 'Conversa aberta' });
        expect(within(janela).getByText('Psiu! conversa com Tico')).toBeInTheDocument();
        const falas = within(janela).getByRole('list', { name: 'Conversa com Tico' });
        expect(
            within(falas)
                .getAllByRole('article')
                .map((a) => a.getAttribute('aria-label')),
        ).toEqual(['No Psiu, Tico, 00:12, nova', 'No Psiu, Você, 00:13']);
        expect(within(janela).getByText(/Você mandou: “O formulário volta junto, prometo\.”/)).toBeInTheDocument();
        expect(within(janela).queryByRole('button', { name: /Buraco tapado/ })).toBeNull();
    });

    it('a sala põe o apelido na frente de cada linha e destaca a fala urgente', () => {
        montar({ ativaId: SALA.id, nomeDoJogador: 'Zé Augusto' });
        const janela = screen.getByRole('region', { name: 'Conversa aberta' });
        expect(within(janela).getByText('*** ze entrou em #agencia')).toBeInTheDocument();
        const linhas = janela.querySelectorAll('.c00-irc-linha');
        expect(linhas).toHaveLength(2);
        expect(linhas[0].textContent).toBe('[01:03] <rubao> ENTROU ALGUÉM! E DIGITOU <b>ADMIN</b> NO NOME!');
        expect(janela.querySelector('.c00-fala-urgente')).not.toBeNull();
        expect(
            within(screen.getByRole('list', { name: 'Quem está na sala' }))
                .getAllByRole('listitem')
                .map((l) => l.textContent),
        ).toEqual(['tico', '@rubao', 'hello', 'ze']);
    });

    it('responder chama onResponder com a mensagem e a resposta', () => {
        const { onResponder } = montar({ ativaId: SALA.id });
        fireEvent.click(screen.getByRole('button', { name: 'Valeu o aviso, Rubão.' }));
        expect(onResponder).toHaveBeenCalledWith(SALA.id, 'ex-e3-r2');
    });

    it('sem onResponder, não há respostas prontas', () => {
        montar({ ativaId: DEMANDA.id, onResponder: undefined });
        expect(screen.queryByRole('region', { name: 'Responder o e-mail' })).toBeNull();
    });

    it('trata o corpo como texto, nunca como HTML', () => {
        const hostil: MensagemDeTarefa = { ...DEMANDA, id: 'x', corpo: '<script>alert(1)</script> **<img src=x onerror=alert(2)>**' };
        montar({ mensagens: [hostil], ativaId: 'x' });
        expect(document.querySelector('.c00 script')).toBeNull();
        expect(document.querySelector('.c00 img[src="x"]')).toBeNull();
        expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
    });

    it('a figura com SVG vira imagem segura', () => {
        const comSvg: MensagemDeTarefa = {
            ...FIM,
            id: 'svg',
            anexos: [
                {
                    tipo: 'imagem',
                    titulo: 'Crachá',
                    descricao: 'Crachá da agência',
                    svg: '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
                },
            ],
        };
        montar({ mensagens: [comSvg], ativaId: 'svg' });
        expect(screen.getByRole('img', { name: 'Crachá da agência' }).getAttribute('src')).toMatch(/^data:image\/svg\+xml;utf8,/);
        expect(document.querySelector('.c00-anexo-imagem script')).toBeNull();
    });

    it('a mensagem nova anima uma vez; com menos movimento, só aparece', () => {
        const { rerender, props } = montar({ ativaId: DEMANDA.id, novaId: DEMANDA.id });
        expect(screen.getByRole('region', { name: 'Mensagem aberta' })).toHaveAttribute('data-chegada', 'baixando');
        rerender(<Canal2000 {...props} ativaId={PSIU.id} />);
        rerender(<Canal2000 {...props} ativaId={DEMANDA.id} />);
        expect(screen.getByRole('region', { name: 'Mensagem aberta' })).not.toHaveAttribute('data-chegada');
        rerender(<Canal2000 {...props} ativaId={SALA.id} novaId={SALA.id} reduzirMovimento />);
        expect(document.querySelector('.c00-fala[aria-current="true"]')).toHaveAttribute('data-chegada', 'fade');
        expect(document.querySelector('.c00')).toHaveAttribute('data-reduzir');
    });

    it('o modem pisca enquanto a mensagem desce, e não pisca com menos movimento', () => {
        vi.useFakeTimers();
        const { rerender, props } = montar({ novaId: SALA.id });
        expect(document.querySelector('.c00-modem')).toHaveAttribute('data-recebendo');
        expect(screen.getByText('Recebendo dados…')).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(TEMPO_DE_DOWNLOAD + 10));
        expect(document.querySelector('.c00-modem')).not.toHaveAttribute('data-recebendo');
        rerender(<Canal2000 {...props} novaId={HELLO.id} reduzirMovimento />);
        expect(document.querySelector('.c00-modem')).not.toHaveAttribute('data-recebendo');
    });

    it('o post-it lembra o pedido da mensagem aberta, ou o último pedido', () => {
        expect(lembrete(MENSAGENS_EXEMPLO, PSIU)).toBe(PSIU.pedido);
        expect(lembrete(MENSAGENS_EXEMPLO, HELLO)).toBe(SALA.pedido);
        expect(lembrete([], null)).toBeNull();
        montar({ ativaId: PSIU.id });
        expect(screen.getByText('Não esquecer:').parentElement).toHaveTextContent(PSIU.pedido!);
    });

    it('troca {nome} pelo nome do jogador, inclusive no assunto', () => {
        montar({ ativaId: FIM.id, nomeDoJogador: 'Bia' });
        expect(screen.getByText('Prezado(a) Bia,')).toBeInTheDocument();
        expect(SUA.corpo).not.toContain('{nome}');
    });
});
