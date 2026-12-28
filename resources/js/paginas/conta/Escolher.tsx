import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import Layout from '../../componentes/Layout';
import './escolher.css';

interface Resumo {
    tarefas: number;
    tentativas: number;
    cenas: number;
}

interface Props {
    visitante: Resumo;
    conta: Resumo & { nome: string | null; email: string | null };
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function Numeros({ r }: { r: Resumo }) {
    return (
        <ul className="numeros">
            <li>{plural(r.tarefas, 'tarefa concluída', 'tarefas concluídas')}</li>
            <li>{plural(r.tentativas, 'tentativa enviada', 'tentativas enviadas')}</li>
            <li>{plural(r.cenas, 'cena vista', 'cenas vistas')}</li>
        </ul>
    );
}

/** A senha já foi conferida. Os dois progressos não se misturam: a pessoa escolhe qual fica, e o outro é apagado. */
export default function Escolher({ visitante, conta }: Props) {
    const form = useForm({ manter: '' });

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        form.post('/entrar/escolher');
    };

    return (
        <Layout>
            <Head title="Qual progresso manter?" />
            <div className="conta escolher">
                <p className="escolher__eixo">hello.* · conta</p>
                <h1>Qual progresso manter?</h1>
                <p className="escolher__texto">
                    Este navegador tem progresso de visitante, e a conta <strong>{conta.email}</strong> também já tem o dela. Os dois não se misturam:
                    escolha um. O outro é apagado.
                </p>
                <form className="conta-form escolher__form" onSubmit={enviar} noValidate>
                    <fieldset className="opcoes" aria-describedby={form.errors.manter ? 'erro-manter' : undefined}>
                        <legend style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                            Progresso a manter
                        </legend>
                        <label className="opcao">
                            <input type="radio" name="manter" value="conta" checked={form.data.manter === 'conta'} onChange={() => form.setData('manter', 'conta')} />
                            <strong>Da conta{conta.nome ? `, ${conta.nome}` : ''}</strong>
                            <Numeros r={conta} />
                            <span className="vai-embora">O progresso de visitante deste navegador é apagado.</span>
                        </label>
                        <label className="opcao">
                            <input
                                type="radio"
                                name="manter"
                                value="visitante"
                                checked={form.data.manter === 'visitante'}
                                onChange={() => form.setData('manter', 'visitante')}
                            />
                            <strong>De visitante, deste navegador</strong>
                            <Numeros r={visitante} />
                            <span className="vai-embora">O progresso que a conta já tinha é apagado.</span>
                        </label>
                    </fieldset>
                    {form.errors.manter && (
                        <p id="erro-manter" className="erro" role="alert">
                            {form.errors.manter}
                        </p>
                    )}
                    <div className="conta-acoes">
                        <button type="submit" className="botao" disabled={form.processing || form.data.manter === ''}>
                            {form.processing ? 'Salvando…' : 'Manter este e entrar'}
                        </button>
                    </div>
                </form>
            </div>
        </Layout>
    );
}
