import { useTablist } from './useTablist';

export type AbaDoCelular = 'pedido' | 'codigo' | 'resultado';

const ABAS: { id: AbaDoCelular; rotulo: string }[] = [
    { id: 'pedido', rotulo: 'Pedido' },
    { id: 'codigo', rotulo: 'Código' },
    { id: 'resultado', rotulo: 'Resultado' },
];

/** As três abas fixas do rodapé no celular. Cada uma aponta para o painel `casca-painel-<id>`. */
export default function AbasDoCelular({ ativa, onEscolher }: { ativa: AbaDoCelular; onEscolher: (a: AbaDoCelular) => void }) {
    const teclado = useTablist(
        ABAS.map((a) => a.id),
        ativa,
        (id) => onEscolher(id as AbaDoCelular),
        'aba-celular',
    );
    return (
        <div className="casca-abas-celular" role="tablist" aria-label="Partes da tarefa" onKeyDown={teclado}>
            {ABAS.map((a) => (
                <button
                    key={a.id}
                    type="button"
                    role="tab"
                    id={`aba-celular-${a.id}`}
                    aria-selected={ativa === a.id}
                    aria-controls={`casca-painel-${a.id}`}
                    tabIndex={ativa === a.id ? 0 : -1}
                    onClick={() => onEscolher(a.id)}
                >
                    {a.rotulo}
                </button>
            ))}
        </div>
    );
}
