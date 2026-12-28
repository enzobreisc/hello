import { Head, Link } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import './erro.css';

const mensagens: Record<number, { titulo: string; texto: string }> = {
    403: { titulo: 'Sem permissão', texto: 'Esta porta não é sua. Volte ao início e continue de onde parou.' },
    404: { titulo: 'Página não encontrada', texto: 'Esta página não existe. Confira o endereço ou volte ao início.' },
    419: { titulo: 'Sessão expirada', texto: 'A página ficou parada por tempo demais. Recarregue e tente de novo: seu progresso está guardado.' },
    429: { titulo: 'Calma, são muitos pedidos', texto: 'Espere alguns segundos e tente de novo.' },
    503: { titulo: 'Servidor descansando', texto: 'O jogo está fora do ar por um instante. Tente de novo em um minuto.' },
};

const padrao = { titulo: 'Algo deu errado', texto: 'Não foi culpa do seu código. Tente de novo em instantes; se continuar, volte ao início.' };

export default function Erro({ status }: { status: number }) {
    const { titulo, texto } = mensagens[status] ?? padrao;

    return (
        <Layout>
            <Head title={titulo} />
            <div className="erro-pagina">
                <p className="erro-pagina__eixo">erro</p>
                <p className="erro-pagina__codigo" aria-hidden="true">
                    {status}
                </p>
                <h1>{titulo}</h1>
                <p className="erro-pagina__texto">{texto}</p>
                <div className="erro-pagina__acoes">
                    <Link href="/" className="botao">
                        Voltar ao início
                    </Link>
                    {status !== 404 && status !== 403 && (
                        <button type="button" className="botao secundario" onClick={() => window.location.reload()}>
                            Recarregar
                        </button>
                    )}
                </div>
            </div>
        </Layout>
    );
}
