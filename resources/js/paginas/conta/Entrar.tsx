import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import Campo from '../../componentes/Campo';
import CampoDeSenha from '../../componentes/CampoDeSenha';
import Layout from '../../componentes/Layout';

export default function Entrar({ visitante }: { visitante: boolean }) {
    const form = useForm({ email: '', password: '', lembrar: true });

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        form.post('/entrar', { onError: () => form.reset('password') });
    };

    return (
        <Layout>
            <Head title="Entrar" />
            <div className="conta">
                <h1>Entrar</h1>
                <p className="suave">
                    {visitante
                        ? 'Entre na sua conta para continuar de onde parou. Se você já jogou como visitante neste navegador, vai poder escolher qual progresso manter.'
                        : 'Entre na sua conta para continuar de onde parou, em qualquer navegador.'}
                </p>
                <form className="conta-form" onSubmit={enviar} noValidate>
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
                    />
                    <CampoDeSenha
                        rotulo="Senha"
                        autoComplete="current-password"
                        valor={form.data.password}
                        onChange={(v) => form.setData('password', v)}
                        erro={form.errors.password}
                    />
                    <label className="mostrar">
                        <input type="checkbox" checked={form.data.lembrar} onChange={(e) => form.setData('lembrar', e.target.checked)} />
                        Continuar conectado neste navegador
                    </label>
                    <div className="conta-acoes">
                        <button type="submit" className="botao" disabled={form.processing}>
                            {form.processing ? 'Entrando…' : 'Entrar'}
                        </button>
                        <Link href="/" className="botao secundario">
                            Voltar
                        </Link>
                    </div>
                </form>
                <p className="conta-rodape">
                    Ainda não tem conta? <Link href="/conta/criar">Criar conta</Link>. Esqueceu a senha? <Link href="/senha/esqueci">Trocar por e-mail</Link>.
                </p>
            </div>
        </Layout>
    );
}
