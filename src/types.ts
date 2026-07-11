/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Usuario {
  matricula: string;
  apelido: string;
  contato: string;
  senha: string;
  perfil: "Padrão" | "Gestor";
}

export type CategoriaType =
  | "Alt. c/ Efetivo"
  | "Alt. c/ Equipamento/VTR"
  | "Alt. c/ Execução de O.S. ou S.S."
  | "Alt. c/ Instalações de Pel/Base"
  | "Alt. c/ Promuse"
  | "Alt. c/ Força Tática"
  | "Alt. c/ ALI"
  | "Alt. c/ Atendimento de ocorrência"
  | "Outras alterações";

export const CATEGORIAS_LISTA: CategoriaType[] = [
  "Alt. c/ Efetivo",
  "Alt. c/ Equipamento/VTR",
  "Alt. c/ Execução de O.S. ou S.S.",
  "Alt. c/ Instalações de Pel/Base",
  "Alt. c/ Promuse",
  "Alt. c/ Força Tática",
  "Alt. c/ ALI",
  "Alt. c/ Atendimento de ocorrência",
  "Outras alterações",
];

export interface AnexoArquivo {
  nome: string;
  tipo: string; // e.g. "image/png", "application/pdf"
  conteudo: string; // Base64 data url
}

export interface Lancamento {
  id: string;
  data: string; // YYYY-MM-DD (data do turno do militar)
  horario: string; // HH:MM
  militarMatricula: string;
  militarApelido: string;
  categoria: CategoriaType;
  descricao: string; // Max 1024 caracteres
  arquivos: AnexoArquivo[];
  criadoEm: string; // ISO timestamp
}

export interface Aviso {
  id: string;
  data: string; // YYYY-MM-DD
  horario: string; // HH:MM
  autorMatricula: string;
  autorApelido: string;
  texto: string; // Max 1024 caracteres
  lidoPor: string[]; // matriculas dos militares que leram o aviso
  criadoEm: string;
}

// Ledger para manter as estatísticas salvas separadamente
export interface RegistroEstatistica {
  id: string;
  data: string; // YYYY-MM-DD
  categoria: CategoriaType;
  militarMatricula: string;
  militarApelido: string;
  quantidade: number;
}
