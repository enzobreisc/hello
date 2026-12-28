import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Campo from './Campo';
import CampoDeSenha from './CampoDeSenha';

describe('Campo de formulário', () => {
    it('com dois erros, o foco vai para o primeiro campo inválido', () => {
        render(
            <form>
                <Campo rotulo="E-mail" valor="" onChange={() => {}} erro="Digite o seu e-mail." />
                <Campo rotulo="Senha" valor="" onChange={() => {}} erro="Digite a sua senha." />
            </form>,
        );
        expect(screen.getByLabelText('E-mail')).toHaveFocus();
    });

    it('"Mostrar senha" tem um nome distinto por campo, e o texto visível continua contido nele', () => {
        render(
            <>
                <CampoDeSenha rotulo="Senha" valor="" onChange={() => {}} autoComplete="current-password" />
                <CampoDeSenha rotulo="Repita a senha" valor="" onChange={() => {}} autoComplete="new-password" />
            </>,
        );
        expect(screen.getByRole('checkbox', { name: 'Mostrar senha: Senha' })).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: 'Mostrar senha: Repita a senha' })).toBeInTheDocument();
    });
});
