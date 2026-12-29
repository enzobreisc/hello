import { Head, Link } from '@inertiajs/react';

import simbolo from '../../../design/svg/hello-simbolo.svg?url';
import './introducao.css';

/**
 * A cena introdutória: a primeira tela do jogo, antes da escolha do modo. Fica fora do contexto das telas de
 * época (sem Layout, sem mesa, sem ano) e não pede sessão nem toca som: só a marca, a promessa e o "Continuar".
 */
export default function Introducao() {
    return (
        <main className="introducao">
            <Head title="Introdução" />
            <img className="introducao-simbolo" src={simbolo} width={72} height={72} alt="" />
            <h1 className="introducao-marca">
                hello<span>.*</span>
            </h1>
            <p className="introducao-frase">cinco tarefas, seis épocas</p>
            <Link href="/modo" className="botao introducao-continuar">
                Continuar
            </Link>
        </main>
    );
}
