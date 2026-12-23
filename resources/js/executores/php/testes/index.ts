import type { TestePhp } from './apoio';
import { PHP1 } from './php1';
import { EXTRAS_PHP2, PHP2 } from './php2';
import { PHP3 } from './php3';
import { PHP4 } from './php4';
import { PHP5 } from './php5';

export const SUITES_PHP: Record<string, TestePhp[]> = { 'php-1': PHP1, 'php-2': PHP2, 'php-3': PHP3, 'php-4': PHP4, 'php-5': PHP5 };

/** Arquivos que existem só dentro do teste (o jogador não os escreve). */
export const EXTRAS_PHP: Record<string, Record<string, string>> = { 'php-2': EXTRAS_PHP2 };
