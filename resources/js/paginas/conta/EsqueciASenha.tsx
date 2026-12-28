import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import Campo from '../../componentes/Campo';
import Layout from '../../componentes/Layout';

export default function EsqueciASenha() {
    const form = useForm({ email: '' });
    const [erroLocal, setErroLocal] = useState<string | null>(null);

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        // Só o formato: nada aqui diz se a conta existe (a resposta do servidor é a mesma para qualquer e-mail válido).
        const email = form.data.email.trim();
        if (!email) return setErroLocal('Digite o seu e-mail.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErroLocal('Esse e-mail não parece válido.');
        setErroLocal(null);
        form.post('/senha/esqueci', { preserveScroll: true });
    };

    return (
        <Layout>
            <Head title="Esqueci a senha" />
            <div className="conta">
                <h1>Esqueci a senha</h1>
                <p className="suave">Digite o e-mail da sua conta. Se ele estiver cadastrado, chega um link para escolher uma senha nova. O link vale 30 minutos e serve uma vez.</p>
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
                        onChange={(v) => {
                            setErroLocal(null);
                            form.setData('email', v);
                        }}
                        erro={erroLocal ?? form.errors.email}
                    />
                    <div className="conta-acoes">
                        <button type="submit" className="botao" disabled={form.processing}>
                            {form.processing ? 'Enviando…' : 'Enviar o link'}
                        </button>
                        <Link href="/entrar" className="botao secundario">
                            Voltar
                        </Link>
                    </div>
                </form>
                <p className="conta-rodape">
                    Lembrou? <Link href="/entrar">Entrar</Link>. Jogou só como visitante? Visitante não tem senha nem e-mail para recuperar.
                </p>
            </div>
        </Layout>
    );
}
