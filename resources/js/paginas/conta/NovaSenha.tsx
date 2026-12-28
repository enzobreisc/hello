import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import CampoDeSenha from '../../componentes/CampoDeSenha';
import Layout from '../../componentes/Layout';
import './senha.css';

export default function NovaSenha({ token, valido }: { token: string; valido: boolean }) {
    const form = useForm({ token, password: '', password_confirmation: '' });

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        form.post('/senha/nova', { onError: () => form.reset('password', 'password_confirmation') });
    };

    const vencido = !valido || Boolean(form.errors.token);

    return (
        <Layout>
            <Head title="Nova senha" />
            <div className="conta senha-nova">
                <p className="senha-nova__eixo">hello.* · conta</p>
                <h1>Nova senha</h1>
                {vencido ? (
                    <>
                        <p className="suave senha-nova__texto" role="alert">
                            {form.errors.token ?? 'Este link venceu ou já foi usado. Os links valem 30 minutos e servem uma vez.'}
                        </p>
                        <div className="conta-acoes">
                            <Link href="/senha/esqueci" className="botao">
                                Pedir outro link
                            </Link>
                            <Link href="/entrar" className="botao secundario">
                                Entrar
                            </Link>
                        </div>
                    </>
                ) : (
                    <form className="conta-form senha-nova__cartao" onSubmit={enviar} noValidate>
                        <p className="suave senha-nova__texto">Escolha a senha nova. Quem estiver conectado com a senha antiga, em qualquer navegador, sai.</p>
                        <CampoDeSenha
                            rotulo="Senha nova"
                            autoComplete="new-password"
                            valor={form.data.password}
                            onChange={(v) => form.setData('password', v)}
                            erro={form.errors.password}
                            ajuda="De 8 a 72 caracteres."
                        />
                        <CampoDeSenha
                            rotulo="Repita a senha nova"
                            name="password_confirmation"
                            autoComplete="new-password"
                            valor={form.data.password_confirmation}
                            onChange={(v) => form.setData('password_confirmation', v)}
                            erro={form.errors.password_confirmation}
                        />
                        <div className="conta-acoes">
                            <button type="submit" className="botao" disabled={form.processing}>
                                {form.processing ? 'Trocando…' : 'Trocar a senha'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </Layout>
    );
}
