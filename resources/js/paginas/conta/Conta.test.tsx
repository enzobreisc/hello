import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errosDoServidor, post, props } from '../../componentes/inertiaFalso';
import Criar from './Criar';
import Entrar from './Entrar';
import Escolher from './Escolher';
import EsqueciASenha from './EsqueciASenha';
import NovaSenha from './NovaSenha';

vi.mock('@inertiajs/react', async () => (await import('../../componentes/inertiaFalso')).falso);

beforeEach(() => {
    post.mockClear();
    errosDoServidor.current = {};
    props.current = { jogador: null };
});

const digitar = (rotulo: string | RegExp, valor: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

describe('Criar conta', () => {
    it('explica que o visitante não perde nada', () => {
        render(<Criar visitante />);
        expect(screen.getByRole('heading', { name: 'Guarde o seu progresso' })).toBeInTheDocument();
        expect(screen.getByText(/sem perder nada/)).toBeInTheDocument();
    });

    it('diz para que serve o e-mail e que a senha pode ser trocada por ele', () => {
        render(<Criar visitante={false} />);
        expect(screen.getByText(/Nada mais é enviado/)).toBeInTheDocument();
        expect(screen.getByText(/dá para trocar por e-mail/)).toBeInTheDocument();
    });

    it('envia nome, e-mail e senhas', () => {
        render(<Criar visitante={false} />);
        digitar('Nome', 'Ana');
        digitar('E-mail', 'ana@exemplo.com.br');
        digitar('Senha', 'segredo-forte');
        digitar('Repita a senha', 'segredo-forte');
        fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

        expect(post).toHaveBeenCalledWith('/conta', {
            nome: 'Ana',
            email: 'ana@exemplo.com.br',
            password: 'segredo-forte',
            password_confirmation: 'segredo-forte',
        });
    });

    it('mostra o erro ligado ao campo e limpa as senhas', () => {
        errosDoServidor.current = { email: 'Esse e-mail não parece válido.' };
        render(<Criar visitante={false} />);
        digitar('E-mail', 'xx');
        digitar('Senha', 'segredo-forte');
        fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

        const campo = screen.getByLabelText('E-mail');
        expect(campo).toHaveAttribute('aria-invalid', 'true');
        expect(campo).toHaveAccessibleDescription(/Esse e-mail não parece válido/);
        expect(screen.getByRole('alert')).toHaveTextContent('Esse e-mail não parece válido.');
        expect(screen.getByLabelText('Senha')).toHaveValue('');
    });

    it('"Mostrar senha" troca o tipo do campo', () => {
        render(<Criar visitante={false} />);
        expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
        fireEvent.click(screen.getAllByLabelText(/^Mostrar senha/)[0]);
        expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text');
    });
});

describe('Entrar', () => {
    it('envia e-mail, senha e "lembrar"', () => {
        render(<Entrar visitante={false} />);
        digitar('E-mail', 'ana@exemplo.com.br');
        digitar('Senha', 'segredo-forte');
        fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(post).toHaveBeenCalledWith('/entrar', { email: 'ana@exemplo.com.br', password: 'segredo-forte', lembrar: true });
    });

    it('mostra a mensagem genérica de erro e não guarda a senha digitada', () => {
        errosDoServidor.current = { email: 'E-mail ou senha incorretos.' };
        render(<Entrar visitante={false} />);
        digitar('E-mail', 'ana@exemplo.com.br');
        digitar('Senha', 'errada-errada');
        fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
        expect(screen.getByLabelText('Senha')).toHaveValue('');
    });

    it('leva a trocar a senha por e-mail e a criar conta', () => {
        render(<Entrar visitante={false} />);
        expect(screen.getByRole('link', { name: 'Trocar por e-mail' })).toHaveAttribute('href', '/senha/esqueci');
        expect(screen.getAllByRole('link', { name: 'Criar conta' }).map((a) => a.getAttribute('href'))).toContain('/conta/criar');
    });

    it('avisa o visitante de que vai poder escolher qual progresso manter', () => {
        render(<Entrar visitante />);
        expect(screen.getByText(/vai poder escolher qual progresso manter/)).toBeInTheDocument();
    });
});

describe('Escolher o progresso', () => {
    const dados = {
        visitante: { tarefas: 1, tentativas: 3, cenas: 0 },
        conta: { tarefas: 4, tentativas: 9, cenas: 2, nome: 'Ana', email: 'ana@exemplo.com.br' },
    };

    it('mostra os dois lados com o que cada um tem e o que seria apagado', () => {
        render(<Escolher {...dados} />);

        expect(screen.getByText('1 tarefa concluída')).toBeInTheDocument();
        expect(screen.getByText('4 tarefas concluídas')).toBeInTheDocument();
        expect(screen.getByText('3 tentativas enviadas')).toBeInTheDocument();
        expect(screen.getByText(/progresso de visitante deste navegador é apagado/)).toBeInTheDocument();
        expect(screen.getByText(/que a conta já tinha é apagado/)).toBeInTheDocument();
    });

    it('não deixa continuar sem escolher', () => {
        render(<Escolher {...dados} />);
        expect(screen.getByRole('button', { name: 'Manter este e entrar' })).toBeDisabled();
    });

    it('envia a escolha da conta', () => {
        render(<Escolher {...dados} />);
        fireEvent.click(screen.getByRole('radio', { name: /Da conta, Ana/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Manter este e entrar' }));

        expect(post).toHaveBeenCalledWith('/entrar/escolher', { manter: 'conta' });
    });

    it('envia a escolha do visitante', () => {
        render(<Escolher {...dados} />);
        fireEvent.click(screen.getByRole('radio', { name: /De visitante/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Manter este e entrar' }));

        expect(post).toHaveBeenCalledWith('/entrar/escolher', { manter: 'visitante' });
    });
});

describe('Esqueci a senha', () => {
    it('pede só o e-mail e envia para o servidor', () => {
        render(<EsqueciASenha />);
        digitar('E-mail', 'bia@exemplo.com');
        fireEvent.click(screen.getByRole('button', { name: 'Enviar o link' }));
        expect(post).toHaveBeenCalledWith('/senha/esqueci', expect.anything());
    });
});

describe('Esqueci a senha: formato do e-mail', () => {
    it('não envia o que não é e-mail e diz o motivo no campo', () => {
        render(<EsqueciASenha />);
        digitar('E-mail', 'abc');
        fireEvent.click(screen.getByRole('button', { name: 'Enviar o link' }));
        expect(post).not.toHaveBeenCalled();
        expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('Esse e-mail não parece válido.');
    });

    it('o erro some quando a pessoa volta a digitar', () => {
        render(<EsqueciASenha />);
        digitar('E-mail', 'abc');
        fireEvent.click(screen.getByRole('button', { name: 'Enviar o link' }));
        digitar('E-mail', 'abc@');
        expect(screen.queryByRole('alert')).toBeNull();
    });
});

describe('Criar conta: senhas diferentes', () => {
    it('o erro de confirmação marca "Repita a senha", não "Senha"', () => {
        errosDoServidor.current = { password_confirmation: 'As duas senhas precisam ser iguais.' };
        render(<Criar visitante={false} />);
        fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
        expect(screen.getByLabelText('Repita a senha')).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByLabelText('Repita a senha')).toHaveFocus();
        expect(screen.getByLabelText('Senha')).not.toHaveAttribute('aria-invalid');
    });
});

describe('Nova senha', () => {
    it('com link válido pede a senha duas vezes', () => {
        render(<NovaSenha token="t" valido />);
        expect(screen.getByLabelText('Senha nova')).toBeInTheDocument();
        expect(screen.getByLabelText('Repita a senha nova')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Trocar a senha' }));
        expect(post).toHaveBeenCalledWith('/senha/nova', expect.anything());
    });

    it('com link vencido não mostra formulário e leva a pedir outro', () => {
        render(<NovaSenha token="t" valido={false} />);
        expect(screen.queryByLabelText('Senha nova')).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Pedir outro link' })).toHaveAttribute('href', '/senha/esqueci');
    });
});
