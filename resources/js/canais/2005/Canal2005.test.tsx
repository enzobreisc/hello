import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CanalProps, MensagemDeTarefa } from '../tipos';
import Canal2005, { TEMPO_DIGITANDO, TEMPO_DO_BALAO, TEMPO_SACUDIDA } from './Canal2005';
import { CONVERSA_SQL1, CONVERSA_SQL2, CONVERSA_SQL4 } from './fixtures';

afterEach(() => {
    vi.useRealTimers();
});

function montar(parcial: Partial<CanalProps> = {}) {
    const props: CanalProps = {
        era: 2005,
        mensagens: CONVERSA_SQL1,
        ativaId: null,
        lidas: new Set(),
        novaId: null,
        nomeDoJogador: 'Ana',
        reduzirMovimento: false,
        onAbrir: vi.fn(),
        onResponder: vi.fn(),
        ...parcial,
    };
    return { props, ...render(<Canal2005 {...props} />) };
}

/** Como a fase usaria o canal: guarda lidas e a aberta. Com `copiar`, recria a lista a cada render. */
function ComEstado({
    mensagens,
    novaId = null,
    reduzir = false,
    copiar = false,
}: {
    mensagens: MensagemDeTarefa[];
    novaId?: string | null;
    reduzir?: boolean;
    copiar?: boolean;
}) {
    const [lidas, setLidas] = useState<Set<string>>(new Set());
    const [ativa, setAtiva] = useState<string | null>(null);
    return (
        <Canal2005
            era={2005}
            mensagens={copiar ? [...mensagens] : mensagens}
            ativaId={ativa}
            lidas={lidas}
            novaId={novaId}
            nomeDoJogador="Ana"
            reduzirMovimento={reduzir}
            onAbrir={(id) => {
                setAtiva(id);
                setLidas((l) => new Set(l).add(id));
            }}
            onResponder={() => {}}
        />
    );
}

const conversa = () => screen.getByRole('region', { name: /^Conversa com/ });

describe('Canal de 2005: Pombal (e-mail)', () => {
    it('lista os e-mails recebidos, mais novo em cima, e conta os não lidos', () => {
        montar({ lidas: new Set(['sql1-m1']) });
        const linhas = within(screen.getByRole('region', { name: 'Mensagens recebidas' })).getAllByRole('button');
        expect(linhas[0]).toHaveTextContent('Caderno aposentado');
        expect(linhas.at(-1)).toHaveTextContent('Pedidos no banco (o caderno acabou)');
        // 4 recebidos (o do jogador vai para Itens enviados), 1 já lido.
        expect(linhas).toHaveLength(4);
        expect(screen.getByRole('button', { name: 'Caixa de entrada, 3 não lidas' })).toBeInTheDocument();
    });

    it('marca prioridade, anexo e não lida também em texto', () => {
        montar();
        expect(
            screen.getByRole('button', {
                name: 'Não lida. Prioridade alta. Com anexo. De Dona Marlene. Pedidos no banco (o caderno acabou). Recebido às 08:47.',
            }),
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /^Não lida\. Prioridade baixa\. Com anexo\. De Rosa Teixeira\./ })).toBeInTheDocument();
    });

    it('abre o e-mail no painel de leitura com Para, Cc e a citação do anterior', () => {
        const { props } = montar({ ativaId: 'sql1-m4' });
        const leitura = screen.getByRole('article');
        expect(within(leitura).getByRole('heading')).toHaveTextContent('RE: Pedidos no banco');
        expect(leitura).toHaveTextContent('Para:Ana');
        expect(leitura).toHaveTextContent('Cc:Gustavo');
        expect(leitura).toHaveTextContent('----- Mensagem original -----');
        expect(leitura).toHaveTextContent('Em 08:47, Dona Marlene escreveu:');

        fireEvent.click(screen.getByRole('button', { name: /Caderno aposentado/ }));
        expect(props.onAbrir).toHaveBeenCalledWith('sql1-m8');
    });

    it('mostra os e-mails do jogador em Itens enviados', () => {
        montar();
        fireEvent.click(screen.getByRole('button', { name: 'Itens enviados' }));
        const enviados = within(screen.getByRole('region', { name: 'Mensagens enviadas' })).getAllByRole('button');
        expect(enviados).toHaveLength(1);
        expect(enviados[0]).toHaveTextContent('RE: Pedidos no banco');
    });

    it('abre o anexo numa janela, fecha com Esc e devolve o foco', () => {
        montar({ ativaId: 'sql1-m1' });
        const botao = screen.getByRole('button', { name: 'pedidos-maio.xls' });
        botao.focus();
        fireEvent.click(botao);
        const janela = screen.getByRole('dialog', { name: /pedidos-maio\.xls/ });
        expect(within(janela).getAllByRole('columnheader').map((c) => c.textContent)).toContain('preço pago');
        expect(within(janela).getByRole('cell', { name: 'Faqueiro 24 peças' })).toBeInTheDocument();
        expect(within(janela).getByRole('button', { name: 'Fechar' })).toHaveFocus();
        fireEvent.keyDown(janela, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(botao).toHaveFocus();
    });

    it('mostra o código anexado com numeração e realce de SQL', () => {
        montar({ mensagens: CONVERSA_SQL4.slice(0, 3), ativaId: 'sql4-m3' });
        fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
        const codigo = within(screen.getByRole('dialog')).getByRole('list', { name: 'Código em sql' });
        const linhas = within(codigo).getAllByRole('listitem');
        expect(linhas).toHaveLength(7);
        expect(linhas[1]).toHaveTextContent('2SELECT estoque FROM produtos WHERE id = :produto;');
        expect(linhas[1].querySelector('.c5-sx-palavra')).toHaveTextContent('SELECT');
    });

    it('mostra a imagem anexada sem executar o SVG', () => {
        montar({ mensagens: CONVERSA_SQL4, ativaId: 'sql4-m2' });
        fireEvent.click(screen.getByRole('button', { name: 'Abrir', hidden: false }));
        const janela = screen.getByRole('dialog');
        const img = within(janela).getByRole('img', { name: /estoque -1/ });
        expect(img.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
        expect(janela.querySelector('svg text')).toBeNull();
    });

    it('responde rápido: chama onResponder e troca os botões pela resposta enviada', () => {
        const { props } = montar({ ativaId: 'sql1-m1' });
        const grupo = screen.getByRole('group', { name: 'Responder rápido' });
        fireEvent.click(within(grupo).getByRole('button', { name: 'Pode deixar, hoje ainda sai.' }));
        expect(props.onResponder).toHaveBeenCalledWith('sql1-m1', 'r1');
        expect(screen.queryByRole('group', { name: 'Responder rápido' })).toBeNull();
        expect(screen.getByRole('article')).toHaveTextContent('Você respondeu: Pode deixar, hoje ainda sai.');
    });

    it('sem onResponder, não há respostas rápidas', () => {
        montar({ ativaId: 'sql1-m1', onResponder: undefined });
        expect(screen.queryByRole('group', { name: 'Responder rápido' })).toBeNull();
        expect(screen.getByText('Nada para responder agora.')).toBeInTheDocument();
    });

    it('conversa sem respostas não mostra botões', () => {
        montar({ mensagens: CONVERSA_SQL2, ativaId: 'sql2-m1' });
        expect(screen.queryByRole('group', { name: 'Responder rápido' })).toBeNull();
    });
});

describe('Canal de 2005: Papo (mensageiro)', () => {
    it('lista os contatos com status em texto e mensagem de status', () => {
        montar({ mensagens: CONVERSA_SQL4.slice(0, 3) });
        const contatos = screen.getByRole('list', { name: 'Contatos' });
        expect(within(contatos).getByRole('button', { name: /^Dona Marlene, Ocupado\. 1 mensagem nova\./ })).toHaveTextContent('Cliente parado é dinheiro que vai embora');
        expect(within(contatos).getByRole('button', { name: /^Gustavo, Disponível\./ })).toBeInTheDocument();
    });

    it('abre a conversa de um contato e lê o que estava pendente', () => {
        const { props } = montar({ mensagens: CONVERSA_SQL4.slice(0, 3) });
        fireEvent.click(screen.getByRole('button', { name: /Dona Marlene/ }));
        expect(props.onAbrir).toHaveBeenCalledWith('sql4-m2');
        expect(conversa()).toHaveTextContent('Marlene diz: (09:33)');
        expect(conversa()).toHaveTextContent('Dona Marlene chamou a sua atenção!');
        expect(within(conversa()).getByRole('button', { name: 'Abrir' })).toBeInTheDocument();
    });

    it('mostra "digitando…" antes da mensagem nova e depois sacode a janela', () => {
        vi.useFakeTimers();
        render(<ComEstado mensagens={CONVERSA_SQL4.slice(0, 2)} novaId="sql4-m2" />);
        expect(conversa()).toHaveTextContent('Marlene está digitando');
        expect(conversa()).not.toHaveTextContent('VC VIU O E-MAIL');

        act(() => vi.advanceTimersByTime(TEMPO_DIGITANDO));
        expect(conversa()).toHaveTextContent('VC VIU O E-MAIL');
        expect(conversa()).not.toHaveTextContent('está digitando');
        expect(conversa()).toHaveClass('c5-sacode');
        // A conversa vem para a frente; o balão da bandeja fica para e-mail e torpedo.
        expect(screen.queryByText('Mensagem de Dona Marlene')).toBeNull();
        expect(screen.getByRole('button', { name: 'Papo (1)' })).toHaveAttribute('aria-pressed', 'true');

        act(() => vi.advanceTimersByTime(TEMPO_SACUDIDA));
        expect(conversa()).not.toHaveClass('c5-sacode');
    });

    it('com movimento reduzido, pisca em vez de sacudir e o balão entra com fade', () => {
        vi.useFakeTimers();
        render(<ComEstado mensagens={CONVERSA_SQL4.slice(0, 2)} novaId="sql4-m2" reduzir />);
        act(() => vi.advanceTimersByTime(TEMPO_DIGITANDO));
        expect(conversa()).toHaveClass('c5-pisca');
        expect(conversa()).not.toHaveClass('c5-sacode');
        expect(screen.getByTestId('canal-2005')).toHaveClass('c5--reduzido');
    });

    it('"Chamar atenção" sacode a janela e registra na conversa', () => {
        montar({ mensagens: CONVERSA_SQL1.slice(0, 3) });
        fireEvent.click(screen.getByRole('button', { name: 'Chamar atenção' }));
        expect(conversa()).toHaveClass('c5-sacode');
        expect(conversa()).toHaveTextContent('Você chamou a atenção de Gustavo.');
    });

    it('a resposta rápida no mensageiro vira fala do jogador', () => {
        const { props } = montar({ mensagens: CONVERSA_SQL4.slice(0, 2), ativaId: 'sql4-m2' });
        fireEvent.click(screen.getByRole('button', { name: 'Calma, já sei o que foi.' }));
        expect(props.onResponder).toHaveBeenCalledWith('sql4-m2', 'r2');
        expect(conversa()).toHaveTextContent('Ana diz:');
        expect(conversa()).toHaveTextContent('Calma, já sei o que foi.');
        expect(screen.getByText('Nada para responder agora.')).toBeInTheDocument();
    });
});

describe('Canal de 2005: lista recriada a cada render (como a fase faz)', () => {
    it('a chegada no mensageiro acontece uma vez só', () => {
        vi.useFakeTimers();
        render(<ComEstado mensagens={CONVERSA_SQL4.slice(0, 2)} novaId="sql4-m2" copiar />);
        act(() => vi.advanceTimersByTime(TEMPO_DIGITANDO));
        act(() => vi.advanceTimersByTime(TEMPO_SACUDIDA));
        expect(conversa()).not.toHaveClass('c5-sacode');
        // Abrir o contato chama onAbrir, que muda o estado da fase e recria a lista.
        fireEvent.click(screen.getByRole('button', { name: /^Dona Marlene,/ }));
        expect(conversa()).not.toHaveTextContent('está digitando');
        expect(conversa()).toHaveTextContent('VC VIU O E-MAIL');
        expect(conversa()).not.toHaveClass('c5-sacode');
    });

    it('o balão fechado não volta', () => {
        render(<ComEstado mensagens={CONVERSA_SQL4.slice(0, 1)} novaId="sql4-m1" copiar />);
        fireEvent.click(screen.getByRole('button', { name: 'Fechar o aviso' }));
        expect(screen.queryByText('Novo e-mail de Seu Arlindo')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /De Seu Arlindo/ }));
        expect(screen.queryByText('Novo e-mail de Seu Arlindo')).toBeNull();
    });

    it('trocar de pasta não é desfeito por um render da fase', () => {
        render(<ComEstado mensagens={CONVERSA_SQL1} copiar />);
        fireEvent.click(screen.getByRole('button', { name: /De Dona Marlene\. Caderno aposentado/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Itens enviados' }));
        fireEvent.click(screen.getByRole('button', { name: /^Gustavo,/ }));
        expect(screen.getByRole('region', { name: 'Mensagens enviadas' })).toBeInTheDocument();
    });
});

describe('Canal de 2005: avisos e celular', () => {
    it('e-mail novo sobe balão na bandeja; clicar abre a mensagem', () => {
        const onAbrir = vi.fn();
        montar({ mensagens: CONVERSA_SQL4.slice(0, 1), novaId: 'sql4-m1', onAbrir });
        const balao = screen.getByRole('status', { name: '' });
        expect(balao).toHaveTextContent('Novo e-mail de Seu Arlindo');
        expect(balao).toHaveTextContent('PEDIDO 4471');
        fireEvent.click(within(balao).getByRole('button', { name: /Clique para abrir/ }));
        expect(onAbrir).toHaveBeenCalledWith('sql4-m1');
        expect(screen.queryByText('Novo e-mail de Seu Arlindo')).toBeNull();
    });

    it('e-mail que já chega aberto na frente não sobe balão (ele cobriria as respostas do Papo)', () => {
        montar({ mensagens: CONVERSA_SQL4.slice(0, 1), novaId: 'sql4-m1', ativaId: 'sql4-m1' });
        expect(screen.queryByText('Novo e-mail de Seu Arlindo')).toBeNull();
        expect(screen.getByRole('heading', { name: /PEDIDO 4471/ })).toBeInTheDocument();
    });

    it('o balão some em poucos segundos e assim que o jogador mexe no Papo', () => {
        vi.useFakeTimers();
        const primeiro = montar({ mensagens: CONVERSA_SQL4.slice(0, 1), novaId: 'sql4-m1' });
        expect(screen.getByText('Novo e-mail de Seu Arlindo')).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(TEMPO_DO_BALAO));
        expect(screen.queryByText('Novo e-mail de Seu Arlindo')).toBeNull();
        expect(TEMPO_DO_BALAO).toBeLessThanOrEqual(5000);
        primeiro.unmount();

        montar({ mensagens: CONVERSA_SQL4.slice(0, 1), novaId: 'sql4-m1' });
        expect(screen.getByText('Novo e-mail de Seu Arlindo')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /^Papo/ }));
        expect(screen.queryByText('Novo e-mail de Seu Arlindo')).toBeNull();
    });

    it('torpedo acende o celular da mesa, que abre e marca como lido', () => {
        const onAbrir = vi.fn();
        montar({ mensagens: CONVERSA_SQL4.slice(0, 5), novaId: 'sql4-m5', onAbrir });
        expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Torpedo de Dona Marlene');
        const celulares = screen.getAllByRole('button', { name: 'Celular: 1 torpedo novo' });
        fireEvent.click(celulares[0]);
        const aparelho = screen.getByRole('dialog', { name: 'Celular: torpedos' });
        expect(aparelho).toHaveTextContent('Torpedo de Marlene');
        expect(aparelho).toHaveTextContent('Cliente clicou 2x no Comprar');
        expect(onAbrir).toHaveBeenCalledWith('sql4-m5');
        fireEvent.click(within(aparelho).getByRole('button', { name: 'Fechar' }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('o texto da mensagem nunca vira HTML', () => {
        const hostil: MensagemDeTarefa = {
            ...CONVERSA_SQL2[0],
            id: 'h1',
            assunto: '<b>oi</b>',
            corpo: '<img src=x onerror="alert(1)"> **ok**',
        };
        const { container } = montar({ mensagens: [hostil], ativaId: 'h1' });
        expect(container.querySelector('.c5-leitura img')).toBeNull();
        expect(screen.getByRole('article')).toHaveTextContent('<img src=x onerror="alert(1)">');
        expect(screen.getByRole('heading', { name: '<b>oi</b>' })).toBeInTheDocument();
    });
});
