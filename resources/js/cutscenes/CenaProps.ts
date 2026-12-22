/** Contrato de toda cutscene: a viagem chama onFim() quando a cena termina. */
export interface CenaProps {
    onFim(): void;
    reduzirMovimento: boolean;
}
