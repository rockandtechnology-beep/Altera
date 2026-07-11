/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Usuario } from "../types";
import { getUsuarios, saveUsuarios, limparTodosLancamentos, limparLancamentosMaisDe60Dias, limparEstatisticasPersistentes, subscribeToDBChanges } from "../lib/db";
import { Trash2, Edit2, UserPlus, ShieldAlert, ArrowLeft, Save, X, Phone, User, Key, Database, RefreshCw, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface PainelTIProps {
  currentUser: Usuario;
  onBack: () => void;
  onUserDatabaseUpdated?: () => void;
}

export const PainelTI: React.FC<PainelTIProps> = ({ currentUser, onBack, onUserDatabaseUpdated }) => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [isRegistering, setIsRegistering] = useState(false);
  const [editingMatricula, setEditingMatricula] = useState<string | null>(null);

  // Form Fields
  const [matricula, setMatricula] = useState("");
  const [apelido, setApelido] = useState("");
  const [contato, setContato] = useState("");
  const [senha, setSenha] = useState("");
  const [perfil, setPerfil] = useState<"Padrão" | "Gestor">("Padrão");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    loadUsuarios();
    const unsubscribe = subscribeToDBChanges(() => {
      loadUsuarios();
    });
    return () => unsubscribe();
  }, []);

  const loadUsuarios = () => {
    setUsuarios(getUsuarios());
  };

  const resetForm = () => {
    setMatricula("");
    setApelido("");
    setContato("");
    setSenha("");
    setPerfil("Padrão");
    setEditingMatricula(null);
    setIsRegistering(false);
    setErrorMsg("");
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!matricula.trim() || !apelido.trim() || !contato.trim() || !senha.trim()) {
      setErrorMsg("Todos os campos são obrigatórios.");
      return;
    }

    const currentList = getUsuarios();

    if (editingMatricula) {
      // Editing user
      const updatedList = currentList.map((u) => {
        if (u.matricula === editingMatricula) {
          return {
            ...u,
            apelido,
            contato,
            senha,
            perfil,
          };
        }
        return u;
      });
      saveUsuarios(updatedList);
    } else {
      // Registering new user
      // Check duplicate matrícula
      const exists = currentList.some((u) => u.matricula === matricula);
      if (exists) {
        setErrorMsg("Já existe um usuário cadastrado com esta matrícula.");
        return;
      }

      const novo: Usuario = {
        matricula,
        apelido,
        contato,
        senha,
        perfil,
      };
      currentList.push(novo);
      saveUsuarios(currentList);
    }

    resetForm();
    loadUsuarios();
    if (onUserDatabaseUpdated) onUserDatabaseUpdated();
  };

  const handleEditUser = (u: Usuario) => {
    setEditingMatricula(u.matricula);
    setMatricula(u.matricula);
    setApelido(u.apelido);
    setContato(u.contato);
    setSenha(u.senha);
    setPerfil(u.perfil);
    setIsRegistering(true);
  };

  const handleDeleteUser = (matriculaDel: string) => {
    if (matriculaDel === currentUser.matricula) {
      alert("Você não pode excluir o seu próprio usuário logado!");
      return;
    }

    if (confirm(`Deseja realmente excluir o usuário de matrícula ${matriculaDel}?`)) {
      const updated = getUsuarios().filter((u) => u.matricula !== matriculaDel);
      saveUsuarios(updated);
      loadUsuarios();
      if (onUserDatabaseUpdated) onUserDatabaseUpdated();
    }
  };

  // Database actions
  const handleWipe60Days = () => {
    if (confirm("ATENÇÃO: Deseja realmente excluir todas as alterações com MAIS de 60 dias de criação?")) {
      limparLancamentosMaisDe60Dias();
      alert("Manutenção concluída! Alterações com mais de 60 dias foram excluídas.");
    }
  };

  const handleWipeAllChanges = () => {
    if (confirm("ATENÇÃO CRÍTICA!\n\nDeseja realmente APAGAR TODOS os registros de alterações da base de dados?\n\nAs estatísticas históricas serão preservadas.")) {
      limparTodosLancamentos();
      alert("Base de dados limpa! Todos os lançamentos foram excluídos.");
    }
  };

  const handleWipeAllStats = () => {
    if (confirm("ATENÇÃO CRÍTICA!\n\nDeseja realmente REINICIAR as estatísticas históricas?\n\nEsta ação é irreversível e apagará os dados cumulativos de gráficos.")) {
      limparEstatisticasPersistentes();
      alert("Estatísticas históricas reiniciadas com sucesso!");
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6" id="painel-ti-container">
      {/* Header */}
      <div className="flex items-center gap-3 pb-6 border-b border-slate-200">
        <button
          onClick={onBack}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-600"
          title="Voltar"
          id="btn-back-ti"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <span className="text-xs font-mono text-pm-gold font-bold tracking-wider uppercase">Controle de TI - Administrador</span>
          <h1 className="text-2xl font-display font-bold text-slate-900">Configurações de TI</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* User Management */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-semibold text-slate-800 font-display flex items-center gap-2">
                <User className="w-5 h-5 text-pm-navy" /> Usuários Cadastrados
              </h2>
              {!isRegistering && (
                <button
                  onClick={() => setIsRegistering(true)}
                  className="flex items-center gap-1.5 bg-pm-navy hover:bg-pm-navy/90 border border-pm-gold/20 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                  id="btn-adicionar-usuario"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Adicionar
                </button>
              )}
            </div>

            {/* List */}
            <div className="divide-y divide-slate-100 overflow-y-auto max-h-[400px] pr-1" id="usuarios-lista">
              {usuarios.map((u) => (
                <div key={u.matricula} className="py-3 flex justify-between items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 text-sm font-sans">{u.apelido}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-sans ${
                        u.perfil === "Gestor" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-800"
                      }`}>
                        {u.perfil}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5 flex flex-wrap gap-x-3">
                      <span>MTR: {u.matricula}</span>
                      <span>TEL: {u.contato}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEditUser(u)}
                      className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-blue-600 transition-colors"
                      title="Editar Usuário"
                      id={`btn-edit-user-${u.matricula}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u.matricula)}
                      disabled={u.matricula === currentUser.matricula}
                      className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-red-600 disabled:opacity-30 disabled:hover:text-slate-400 transition-colors"
                      title="Excluir Usuário"
                      id={`btn-delete-user-${u.matricula}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* DB Maintenance Cards */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-800 font-display flex items-center gap-2">
              <Database className="w-5 h-5 text-pm-navy" /> Manutenção da Base de Dados
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Utilize estas ferramentas para manter o banco de dados limpo e otimizado. Atenção com as ações de exclusão completa.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {/* Wipe older than 60 days */}
              <button
                onClick={handleWipe60Days}
                className="flex items-center justify-start gap-3 border border-slate-200 hover:border-amber-300 hover:bg-amber-50/20 p-3 rounded-lg transition-all text-left cursor-pointer"
                id="btn-maintenance-60"
              >
                <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-800">Limpar &gt; 60 dias</span>
                  <span className="block text-[10px] text-slate-400 font-sans mt-0.5">Apaga registros antigos</span>
                </div>
              </button>

              {/* Complete wipe of changes */}
              <button
                onClick={handleWipeAllChanges}
                className="flex items-center justify-start gap-3 border border-slate-200 hover:border-red-300 hover:bg-red-50/20 p-3 rounded-lg transition-all text-left cursor-pointer"
                id="btn-maintenance-wipe-changes"
              >
                <div className="p-2 bg-red-50 rounded-lg text-red-600">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-800">Apagar Alterações</span>
                  <span className="block text-[10px] text-slate-400 font-sans mt-0.5">Wipe total de lançamentos</span>
                </div>
              </button>

              {/* Complete wipe of stats */}
              <button
                onClick={handleWipeAllStats}
                className="flex items-center justify-start gap-3 border border-slate-200 hover:border-red-300 hover:bg-red-50/20 p-3 rounded-lg transition-all text-left md:col-span-2 cursor-pointer"
                id="btn-maintenance-wipe-stats"
              >
                <div className="p-2 bg-red-50 rounded-lg text-red-600">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-800">Zerar Estatísticas Históricas</span>
                  <span className="block text-[10px] text-slate-400 font-sans mt-0.5">Apaga o ledger histórico de gráficos cumulativos</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* User Registration Form */}
        <div className="lg:col-span-5">
          <AnimatePresence mode="wait">
            {isRegistering ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-slate-50 border border-slate-200 rounded-lg p-5 shadow-sm sticky top-4"
                id="form-usuario-ti"
              >
                <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-800 font-display">
                    {editingMatricula ? "Editar Cadastro" : "Cadastrar Militar"}
                  </h3>
                  <button onClick={resetForm} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveUser} className="space-y-4">
                  {errorMsg && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-lg font-sans">
                      {errorMsg}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Matrícula (Login de acesso)
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        disabled={!!editingMatricula}
                        placeholder="Ex: 127037021"
                        value={matricula}
                        onChange={(e) => setMatricula(e.target.value.replace(/\D/g, ""))}
                        className="w-full bg-white disabled:bg-slate-100 disabled:text-slate-400 border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nome de Guerra (Apelido p/ Relatório)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: SGT PM Benites"
                      value={apelido}
                      onChange={(e) => setApelido(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Contato Pessoal (Telefone)
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Ex: 67991144918"
                        value={contato}
                        onChange={(e) => setContato(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Senha de Acesso
                    </label>
                    <div className="relative">
                      <Key className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text" // Shown clearly for IT ease as they create credentials
                        placeholder="Defina a senha"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Perfil de Permissão
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPerfil("Padrão")}
                        className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                          perfil === "Padrão"
                            ? "bg-pm-navy border-pm-navy text-white shadow-xs"
                            : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        Padrão
                      </button>
                      <button
                        type="button"
                        onClick={() => setPerfil("Gestor")}
                        className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                          perfil === "Gestor"
                            ? "bg-pm-navy border-pm-navy text-white shadow-xs"
                            : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        Gestor
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="flex-1 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 bg-pm-navy hover:bg-pm-navy/90 border border-pm-gold/20 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" /> Salvar
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <div className="bg-slate-50 border border-dashed border-slate-300 rounded-lg p-6 text-center shadow-sm">
                <UserPlus className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-700 font-display">Cadastrar Novo Usuário</h3>
                <p className="text-xs text-slate-400 leading-relaxed font-sans max-w-xs mx-auto mt-1">
                  Clique no botão "Adicionar" acima para cadastrar um novo militar com perfil Padrão ou Gestor.
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
