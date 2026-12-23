import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { MensagemDeTarefa } from '../tipos';
import Notificacao1989 from './Notificacao1989';

const doDisco = import.meta.glob<MensagemDeTarefa[]>('../../../../docs/mensagens/c-1.json', { eager: true, import: 'default' });
const [MEMO, BBS, LIGACAO, FAX, BILHETE] = Object.values(doDisco)[0].filter((m) => m.respondeA === undefined);

describe('Aviso de mensagem nova (1989)', () => {
    it('chama pelo meio certo e abre a mensagem', () => {
        const onAbrir = vi.fn();
        render(<Notificacao1989 mensagem={LIGACAO} reduzirMovimento={false} onAbrir={onAbrir} />);
        const aviso = screen.getByRole('status');
        expect(aviso).toHaveTextContent('O TELEFONE TOCA');
        expect(aviso).toHaveTextContent('Dona Nair, dona da padaria, presidente de mesa · 11:20');
        expect(aviso).toHaveAttribute('data-chegada', 'toque');
        fireEvent.click(screen.getByRole('button', { name: 'Atender' }));
        expect(onAbrir).toHaveBeenCalledWith(LIGACAO.id);
        expect(screen.queryByRole('button', { name: 'Depois' })).toBeNull();
    });

    it('cada meio tem a sua chamada e a sua chegada', () => {
        const casos: [MensagemDeTarefa, string, string, string][] = [
            [MEMO, 'COMUNICAÇÃO INTERNA', 'Ler a comunicação', 'malote'],
            [FAX, 'CHEGOU FAX', 'Pegar o fax', 'fax'],
            [BBS, 'CORREIO NA BBS', 'Ler o correio', 'modem'],
            [BILHETE, 'BILHETE NA MESA', 'Ler o bilhete', 'cola'],
        ];
        for (const [m, titulo, acao, chegada] of casos) {
            const { unmount } = render(<Notificacao1989 mensagem={m} reduzirMovimento={false} onAbrir={() => {}} />);
            expect(screen.getByRole('status')).toHaveTextContent(titulo);
            expect(screen.getByRole('status')).toHaveAttribute('data-chegada', chegada);
            expect(screen.getByRole('button', { name: acao })).toBeInTheDocument();
            unmount();
        }
    });

    it('urgente leva o carimbo, e o resumo troca {nome}', () => {
        const comNome = { ...FAX, assunto: 'Para {nome}, urgente' };
        render(<Notificacao1989 mensagem={comNome} nomeDoJogador="Rafa" reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('URGENTE');
        expect(screen.getByRole('status')).toHaveTextContent('Para Rafa, urgente');
    });

    it('com menos movimento, só aparece; "Depois" fecha', () => {
        const onFechar = vi.fn();
        render(<Notificacao1989 mensagem={FAX} reduzirMovimento onAbrir={() => {}} onFechar={onFechar} />);
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'fade');
        fireEvent.click(screen.getByRole('button', { name: 'Depois' }));
        expect(onFechar).toHaveBeenCalled();
    });
});
