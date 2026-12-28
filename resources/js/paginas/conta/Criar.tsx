import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import Campo from '../../componentes/Campo';
import CampoDeSenha from '../../componentes/CampoDeSenha';
import Layout from '../../componentes/Layout';

export default function Criar({ visitante }: { visitante: boolean }) {
    const form = useForm({ nome: '', email: '', password: '', password_confirmation: '' });

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        form.post('/conta', { onError: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <Layout>
            <Head title="Criar conta" />
            <div className="conta">
                <h1>{visitante ? 'Guarde o seu progresso' : 'Criar conta'}</h1>
                <p className="suave">
                    {visitante
                        ? 'Suas tarefas e tentativas viram da sua conta, sem perder nada. Depois você entra de qualquer navegador.'
                        : 'Com uma conta o progresso fica guardado no servidor e você joga de qualquer navegador.'}
                </p>
                <form className="conta-form" onSubmit={enviar} noValidate>
                    <Campo
                        rotulo="Nome"
                        name="nome"
                        autoComplete="nickname"
                        required
                        maxLength={60}
                        valor={form.data.nome}
                        onChange={(v) => form.setData('nome', v)}
                        erro={form.errors.nome}
                    />
                    <Campo
                        rotulo="E-mail"
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        autoCapitalize="none"
                        required
                        valor={form.data.email}
                        onChange={(v) => form.setData('email', v)}
                        erro={form.errors.email}
                        ajuda="Para entrar e, se você esquecer a senha, para receber o link de troca. Nada mais é enviado."
                    />
                    <CampoDeSenha
                        rotulo="Senha"
                        autoComplete="new-password"
                        valor={form.data.password}
                        onChange={(v) => form.setData('password', v)}
                        erro={form.errors.password}
                        ajuda="De 8 a 72 caracteres. Se esquecer, dá para trocar por e-mail."
                    />
                    <CampoDeSenha
                        rotulo="Repita a senha"
                        name="password_confirmation"
                        autoComplete="new-password"
                        valor={form.data.password_confirmation}
                        onChange={(v) => form.setData('password_confirmation', v)}
                        erro={form.errors.password_confirmation}
                    />
                    <div className="conta-acoes">
                        <button type="submit" className="botao" disabled={form.processing}>
                            {form.processing ? 'Criando…' : 'Criar conta'}
                        </button>
                        <Link href="/" className="botao secundario">
                            Voltar
                        </Link>
                    </div>
                </form>
                <p className="conta-rodape">
                    Já tem conta? <Link href="/entrar">Entrar</Link>
                </p>
            </div>
        </Layout>
    );
}
