import { BotaoSom } from './Quadro';

export interface FaixasProps {
    ano: number;
    extensao: string;
    corExtensao: string;
    frase: string;
    mostrarFrase: boolean;
    onPular(): void;
    /** No movimento reduzido a cena para no fim e o botão vira "Continuar". */
    rotuloPular?: string;
}

/** Faixas da cena de viagem: superior de 48 e inferior de 112 em #07090D, com ano, hello.ext, frase e "Pular". */
export default function Faixas({ ano, extensao, corExtensao, frase, mostrarFrase, onPular, rotuloPular = 'Pular' }: FaixasProps) {
    return (
        <>
            <div className="hp-faixa-topo" aria-hidden="true" />
            <div className="hp-faixa-base">
                <div className="hp-ano" aria-live="off">
                    {ano}
                </div>
                <div className="hp-legenda">
                    <div className="hp-arquivo">
                        hello<span style={{ color: corExtensao }}>.{extensao}</span>
                    </div>
                    <div className="hp-frase" style={{ opacity: mostrarFrase ? 1 : 0 }}>
                        {frase}
                    </div>
                </div>
                <div className="hp-acoes">
                    <BotaoSom />
                    <button type="button" className={`hp-botao${rotuloPular === 'Pular' ? '' : ' principal'}`} onClick={onPular} autoFocus={rotuloPular !== 'Pular'}>
                        {rotuloPular}
                    </button>
                </div>
            </div>
        </>
    );
}
