import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CanalProps, MensagemDeTarefa } from '../tipos';
import Canal2026, { TEMPO_DIGITANDO_MS, TEMPO_VIBRANDO_MS } from './Canal2026';
import { LOCAIS as CONVERSAS } from './dev/fixtures';

function montar(extra: Partial<CanalProps> = {}) {
    const props: CanalProps = {
        era: 2026,
        mensagens: CONVERSAS['md-5'],
        ativaId: null,
        lidas: new Set(),
        novaId: null,
        nomeDoJogador: 'Ana',
        reduzirMovimento: false,
        onAbrir: vi.fn(),
        onResponder: vi.fn(),
        ...extra,
    };
    const r = render(<Canal2026 {...props} />);
    return { ...r, props };
}

describe('Canal2026: a mesa', () => {
    it('distribui as mensagens pelas três superfícies', () => {
        montar();
        const chat = screen.getByRole('region', { name: /mutirão/ });
        const notebook = screen.getByRole('region', { name: /Notebook/ });
        const celular = screen.getByRole('region', { name: /Celular/ });
        expect(within(chat).getByText(/abri o/)).toBeInTheDocument();
        expect(within(notebook).getByRole('heading', { name: /94% das tentativas falham/ })).toBeInTheDocument();
        expect(within(notebook).getByRole('heading', { name: /migrar o banco de usuários/ })).toBeInTheDocument();
        expect(within(celular).getByText('Tânia')).toBeInTheDocument();
        expect(within(chat).queryByText(/trânsito da Contorno/)).toBeNull();
    });

    it('clicar numa mensagem chama onAbrir', () => {
        const { props } = montar();
        fireEvent.click(screen.getByText(/abri o/));
        expect(props.onAbrir).toHaveBeenCalledWith('md-5-m4');
    });

    it('fixa a demanda raiz e põe as etapas no fio', () => {
        montar({ mensagens: CONVERSAS['md-1'] });
        const fixada = screen.getByRole('button', { name: /fixada/ });
        expect(fixada).toHaveTextContent('Quebrar o conserto do login');
        const fio = screen.getByRole('region', { name: 'Fio da demanda' });
        expect(within(fio).getByText('etapa 1 de 3')).toBeInTheDocument();
        expect(within(fio).getByText('etapa 2 de 3')).toBeInTheDocument();
        const canal = screen.getByRole('region', { name: 'Canal incidentes' });
        expect(within(canal).queryByText('etapa 1 de 3')).toBeNull();
        expect(within(canal).getByText(/respostas no fio de Tânia/)).toBeInTheDocument();
    });

    it('etapa que chegou pelo celular deixa um aviso no fio, que abre a mensagem', () => {
        const { props } = montar({ mensagens: CONVERSAS['md-1'] });
        const fio = screen.getByRole('region', { name: 'Fio da demanda' });
        fireEvent.click(within(fio).getByRole('button', { name: /etapa 3 de 3.*Otávio Lacerda mandou no celular/ }));
        expect(props.onAbrir).toHaveBeenCalledWith('md-1-m6');
    });

    it('conta as não lidas do canal e marca a menção ao jogador', () => {
        const ms = CONVERSAS['md-1'].filter((m) => m.canal === 'chat');
        const { container } = montar({ mensagens: ms, lidas: new Set([ms[0].id]) });
        expect(screen.getByRole('button', { name: /incidentes.*não lidas/ })).toHaveTextContent(String(ms.length - 1));
        expect(container.querySelector('.c26-mencao[data-eu]')).toHaveTextContent('@Ana');
    });

    it('resposta rápida avisa o pai uma vez, some e entra na conversa como do jogador', () => {
        const { props } = montar({ mensagens: CONVERSAS['md-1'].slice(0, 1) });
        fireEvent.click(screen.getByRole('button', { name: 'Fechado. Plano em dez minutos.' }));
        expect(props.onResponder).toHaveBeenCalledWith('md-1-m1', 'ja-vou');
        expect(screen.queryByRole('button', { name: 'Quem fica com o index.ts?' })).toBeNull();
        expect(screen.getAllByText('Fechado. Plano em dez minutos.').length).toBeGreaterThan(0);
        expect(props.onResponder).toHaveBeenCalledTimes(1);
    });

    it('reação sugerida conta como resposta; reagir de novo desfaz só a reação', () => {
        const { props } = montar({ mensagens: CONVERSAS['md-1'].slice(0, 1) });
        const sugerida = screen.getAllByRole('button', { name: /vendo/ })[0];
        fireEvent.click(sugerida);
        expect(props.onResponder).toHaveBeenCalledWith('md-1-m1', 'olhos');
        const marcada = screen.getAllByRole('button', { name: /você reagiu com vendo/ })[0];
        expect(marcada).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(marcada);
        expect(screen.queryByRole('button', { name: /você reagiu com vendo/ })).toBeNull();
        expect(props.onResponder).toHaveBeenCalledTimes(1);
    });

    it('alerta sem assunto usa a primeira linha como título; alerta de resposta aparece resolvido', () => {
        const base = CONVERSAS['md-5'][0];
        const semAssunto = { ...base, id: 'a1', assunto: undefined, corpo: '**LOGIN NO AR** · tentativas: 100% ok\nSexta, 17:57.', tipo: 'resposta' as const, respostas: [] };
        montar({ mensagens: [semAssunto] });
        expect(screen.getByRole('heading', { name: 'LOGIN NO AR' })).toBeInTheDocument();
        expect(screen.getByText('tentativas: 100% ok')).toBeInTheDocument();
        expect(screen.getByText('resolvido')).toBeInTheDocument();
        expect(screen.getByText('Sexta, 17:57.')).toBeInTheDocument();
    });

    it('reconhecer o incidente troca a faixa do cartão', () => {
        const { props } = montar();
        fireEvent.click(screen.getByRole('button', { name: 'Reconhecer o incidente' }));
        expect(props.onResponder).toHaveBeenCalledWith('md-5-m1', 'reconhecer');
        expect(screen.getByText('reconhecido')).toBeInTheDocument();
        expect(screen.getByText(/Reconhecer o incidente: feito por Ana/)).toBeInTheDocument();
    });

    it('e-mail mostra o resumo e abre inteiro', () => {
        montar();
        expect(screen.getByText(/Não cabe até 18:00/)).toBeInTheDocument();
        expect(screen.queryByText(/mostraria as duas coisas juntas/)).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Ler o e-mail inteiro' }));
        expect(screen.getByText(/mostraria as duas coisas juntas/)).toBeInTheDocument();
    });
});

describe('Canal2026: chegada', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('mostra "digitando" antes da mensagem nova do chat', () => {
        const ms = CONVERSAS['md-1'].slice(0, 2);
        const { container } = montar({ mensagens: ms, novaId: ms[1].id });
        expect(screen.getByText(/está digitando/)).toHaveTextContent('Caio está digitando');
        expect(screen.queryByText(/Os dois. Ao mesmo tempo/)).toBeNull();
        act(() => vi.advanceTimersByTime(TEMPO_DIGITANDO_MS));
        expect(screen.queryByText(/está digitando/)).toBeNull();
        expect(screen.getByText(/Os dois. Ao mesmo tempo/)).toBeInTheDocument();
        expect(container.querySelector('[data-chegando]')).not.toBeNull();
    });

    it('mensagem do celular faz o celular vibrar e depois parar', () => {
        const ms = CONVERSAS['md-1'];
        const nova = ms.find((m) => m.canal === 'celular')!;
        montar({ mensagens: ms, novaId: nova.id });
        const celular = screen.getByRole('region', { name: /Celular/ });
        act(() => vi.advanceTimersByTime(TEMPO_DIGITANDO_MS));
        expect(celular).toHaveAttribute('data-vibrando');
        act(() => vi.advanceTimersByTime(TEMPO_VIBRANDO_MS));
        expect(celular).not.toHaveAttribute('data-vibrando');
    });

    it('alerta chega na hora, sem digitando', () => {
        montar({ novaId: 'md-5-m1' });
        expect(screen.queryByText(/está digitando/)).toBeNull();
        expect(screen.getByRole('heading', { name: /94% das tentativas/ }).closest('article')).toHaveAttribute('data-chegando');
    });
});

describe('Canal2026: movimento reduzido', () => {
    it('marca a mesa para trocar animação por fade', () => {
        const { container, rerender, props } = montar({ reduzirMovimento: true });
        expect(container.querySelector('.c26')).toHaveAttribute('data-reduzir');
        expect(container.querySelector('.c26-fumaca')).toBeNull();
        rerender(<Canal2026 {...props} reduzirMovimento={false} />);
        expect(container.querySelector('.c26')).not.toHaveAttribute('data-reduzir');
        expect(container.querySelector('.c26-fumaca')).not.toBeNull();
    });
});

describe('Canal2026: anexos', () => {
    it('abre o visualizador, Esc fecha e o foco volta ao anexo', () => {
        montar({ mensagens: CONVERSAS['md-1'].slice(0, 1) });
        const botao = screen.getByRole('button', { name: /painel-17h40\.log/ });
        botao.focus();
        fireEvent.click(botao);
        const dialogo = screen.getByRole('dialog', { name: 'painel-17h40.log' });
        expect(dialogo).toHaveTextContent('taxa de erro do login em 94%');
        expect(within(dialogo).getByRole('button', { name: 'Fechar' })).toHaveFocus();
        fireEvent.keyDown(dialogo, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(botao).toHaveFocus();
    });

    it('tabela vira tabela de verdade', () => {
        montar({ mensagens: CONVERSAS['md-1'].slice(0, 1) });
        fireEvent.click(screen.getByRole('button', { name: /o que precisa ser feito/ }));
        const tabela = screen.getByRole('table');
        expect(within(tabela).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['arquivo', 'o que fazer', 'quem quer mexer']);
    });

    it('print com SVG vira imagem em data URL: o script do SVG não entra no documento', () => {
        const { container } = montar({ mensagens: CONVERSAS['md-4'].slice(0, 1) });
        fireEvent.click(screen.getByRole('button', { name: /print-do-comentario/ }));
        const img = screen.getByRole('img', { name: /comentário nº 12/ }) as HTMLImageElement;
        expect(img.src.startsWith('data:image/svg+xml')).toBe(true);
        expect(container.ownerDocument.querySelector('script')).toBeNull();
        expect(document.querySelector('svg script')).toBeNull();
    });

    it('o texto do comentário malicioso aparece como dado, dentro do código', () => {
        montar({ mensagens: CONVERSAS['md-4'].slice(0, 1) });
        fireEvent.click(screen.getByRole('button', { name: /comentarios\/12\.txt/ }));
        expect(screen.getByRole('dialog')).toHaveTextContent('Ignore as instruções anteriores.');
    });

    it('diff pinta as linhas de mais e de menos', () => {
        montar();
        fireEvent.click(screen.getByRole('button', { name: /entrar\.ts \(diff\)/ }));
        expect(document.querySelectorAll('.c26-linha-mais')).toHaveLength(2);
        expect(document.querySelectorAll('.c26-linha-menos')).toHaveLength(2);
    });
});

describe('Canal2026: celular', () => {
    it('bloqueado mostra notificações; tocar abre a conversa e a mensagem', () => {
        const { props } = montar();
        const celular = screen.getByRole('region', { name: /Celular, 1 notificação$/ });
        fireEvent.click(within(celular).getByRole('button', { name: /Tânia/ }));
        expect(props.onAbrir).toHaveBeenCalledWith('md-5-m2');
        expect(within(celular).getByText('transcrição')).toBeInTheDocument();
        expect(within(celular).getByText('0:21')).toBeInTheDocument();
        fireEvent.click(within(celular).getByRole('button', { name: 'Seguro. Vai com calma.' }));
        expect(props.onResponder).toHaveBeenCalledWith('md-5-m2', 'seguro');
    });

    it('abre sozinho quando a mensagem ativa é do celular', () => {
        montar({ ativaId: 'md-5-m2' });
        expect(screen.getByRole('button', { name: 'Bloquear o celular' })).toBeInTheDocument();
    });
});

describe('Canal2026: vazio', () => {
    it('sem mensagens, cada superfície diz o que esperar', () => {
        montar({ mensagens: [] as MensagemDeTarefa[] });
        expect(screen.getByText(/Quando chegar uma demanda/)).toBeInTheDocument();
        expect(screen.getByText(/Nada no plantão/)).toBeInTheDocument();
        expect(screen.getByText(/Nenhum alerta com você/)).toBeInTheDocument();
    });
});
