import { useId, useState } from 'react';

import ExecucaoDoAgente from './ExecucaoDoAgente';
import { usePartida } from './usePartida';
import type { Partida } from './usePartida';

/**
 * Ver o agente trabalhar: pede a partida real ao servidor (`POST /agentes/partida`) e mostra os passos, as
 * ferramentas, os tokens e a cota aos poucos. Sem chave no servidor, ou sem cota, o servidor manda uma
 * execução gravada e avisa. "Parar" cancela; falhas aparecem como aviso, sem tirar o jogador da tela.
 */
export default function PainelDaPartida({ logado }: { logado: boolean }) {
    return <ControleDaPartida partida={usePartida()} logado={logado} />;
}

/**
 * A partida já em andamento (o estado fica com quem chama, para sobreviver à troca de aba do console).
 * `cotaSeparada`: o aviso de gravação e a cota saem daqui e vão para a aba "Cota".
 */
export function ControleDaPartida({ partida, logado, cotaSeparada = false }: { partida: Partida; logado: boolean; cotaSeparada?: boolean }) {
    const [pedido, setPedido] = useState('');
    const idDoPedido = useId();
    const rodando = partida.situacao === 'rodando';

    return (
        <section className="partida" aria-label="Partida do agente">
            <div className="partida-controles">
                <label htmlFor={idDoPedido} className="partida-rotulo">
                    Pedido ao agente <span className="suave">(opcional; sem chave no servidor, ele é ignorado)</span>
                </label>
                <input
                    id={idDoPedido}
                    className="partida-pedido"
                    type="text"
                    maxLength={500}
                    value={pedido}
                    onChange={(e) => setPedido(e.target.value)}
                    placeholder="Corrija o login: a senha com espaço no fim falha."
                    disabled={rodando}
                />
                <div className="partida-botoes">
                    <button type="button" className="botao-era acao-principal" onClick={() => void partida.iniciar(pedido)} disabled={!logado || rodando || partida.espera > 0} aria-busy={rodando}>
                        {rodando ? 'O agente está rodando…' : partida.espera > 0 ? `Espere ${partida.espera} s` : partida.situacao !== 'parada' ? 'Rodar de novo' : 'Ver o agente trabalhar'}
                    </button>
                    {rodando && (
                        <button type="button" className="botao-era vazado" onClick={partida.cancelar}>
                            Parar
                        </button>
                    )}
                </div>
                {!logado && <p className="suave">Entre como visitante para ver o agente trabalhar.</p>}
            </div>

            {cotaSeparada && partida.execucao?.gravada === true && (
                <p className="suave" role="status">
                    Execução gravada: o aviso e a cota estão na aba Cota.
                </p>
            )}

            {partida.mensagem && (
                <p className={`aviso ${partida.situacao === 'erro' ? 'aviso-erro' : 'aviso-info'}`} role={partida.situacao === 'erro' ? 'alert' : 'status'}>
                    {partida.mensagem}
                </p>
            )}

            {partida.execucao && (rodando || partida.execucao.passos.length > 0) && <ExecucaoDoAgente execucao={partida.execucao} aoVivo={rodando} semCota={cotaSeparada} />}
        </section>
    );
}
