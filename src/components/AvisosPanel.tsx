/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Aviso, Usuario } from "../types";
import { getAvisos, saveAvisos, subscribeToDBChanges } from "../lib/db";
import { Trash2, Edit2, Plus, Calendar, Search, ArrowLeft, CheckSquare, Square, Save, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AvisosPanelProps {
  currentUser: Usuario;
  onBack: () => void;
}

export const AvisosPanel: React.FC<AvisosPanelProps> = ({ currentUser, onBack }) => {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [searchText, setSearchText] = useState("");
  const [searchDate, setSearchDate] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [editingAvisoId, setEditingAvisoId] = useState<string | null>(null);
  const [textoAviso, setTextoAviso] = useState("");
  const [bulkSelect, setBulkSelect] = useState<string[]>([]);
  const [isBulkMode, setIsBulkMode] = useState(false);

  useEffect(() => {
    loadAvisos();
    const unsubscribe = subscribeToDBChanges(() => {
      loadAvisos();
    });
    return () => unsubscribe();
  }, []);

  const loadAvisos = () => {
    const list = getAvisos();
    // Sort chronologically (newest first)
    list.sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime());
    
    // Mark all as read for the current user when opening the panel
    const updated = list.map((av) => {
      if (!av.lidoPor.includes(currentUser.matricula)) {
        return { ...av, lidoPor: [...av.lidoPor, currentUser.matricula] };
      }
      return av;
    });
    
    saveAvisos(updated);
    setAvisos(updated);
  };

  const handleSave = () => {
    if (!textoAviso.trim()) return;
    if (textoAviso.length > 1024) return;

    const list = getAvisos();
    const agora = new Date();
    const dataStr = agora.toISOString().split("T")[0];
    const horaStr = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    if (editingAvisoId) {
      // Edit existing
      const updated = list.map((a) => {
        if (a.id === editingAvisoId) {
          return {
            ...a,
            texto: textoAviso,
            criadoEm: agora.toISOString(),
            data: dataStr,
            horario: horaStr,
          };
        }
        return a;
      });
      saveAvisos(updated);
      setEditingAvisoId(null);
    } else {
      // Create new
      const novo: Aviso = {
        id: "av_" + Date.now(),
        data: dataStr,
        horario: horaStr,
        autorMatricula: currentUser.matricula,
        autorApelido: currentUser.apelido,
        texto: textoAviso,
        lidoPor: [currentUser.matricula],
        criadoEm: agora.toISOString(),
      };
      list.push(novo);
      saveAvisos(list);
    }

    setTextoAviso("");
    setIsCreating(false);
    loadAvisos();
  };

  const handleEdit = (aviso: Aviso) => {
    setEditingAvisoId(aviso.id);
    setTextoAviso(aviso.texto);
    setIsCreating(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Deseja realmente excluir este aviso?")) {
      const list = getAvisos().filter((a) => a.id !== id);
      saveAvisos(list);
      loadAvisos();
    }
  };

  const handleBulkDelete = () => {
    if (bulkSelect.length === 0) return;
    if (confirm(`Deseja excluir em massa os ${bulkSelect.length} avisos selecionados?`)) {
      const list = getAvisos().filter((a) => !bulkSelect.includes(a.id));
      saveAvisos(list);
      setBulkSelect([]);
      setIsBulkMode(false);
      loadAvisos();
    }
  };

  const toggleBulkSelect = (id: string) => {
    if (bulkSelect.includes(id)) {
      setBulkSelect(bulkSelect.filter((x) => x !== id));
    } else {
      setBulkSelect([...bulkSelect, id]);
    }
  };

  const toggleSelectAll = () => {
    if (bulkSelect.length === filteredAvisos.length) {
      setBulkSelect([]);
    } else {
      setBulkSelect(filteredAvisos.map((a) => a.id));
    }
  };

  // Filter avisos by text and/or date
  const filteredAvisos = avisos.filter((av) => {
    const matchText =
      searchText === "" ||
      av.texto.toLowerCase().includes(searchText.toLowerCase()) ||
      av.autorApelido.toLowerCase().includes(searchText.toLowerCase());

    const matchDate = searchDate === "" || av.data === searchDate;

    return matchText && matchDate;
  });

  const isGestor = currentUser.perfil === "Gestor";

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6" id="avisos-panel-container">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-600"
            title="Voltar"
            id="btn-back-avisos"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <span className="text-xs font-mono text-slate-500 font-semibold tracking-wider uppercase">Painel Geral</span>
            <h1 className="text-2xl font-display font-bold text-slate-900">Avisos e Informativos</h1>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          {!isCreating && (
            <button
              onClick={() => {
                setIsCreating(true);
                setEditingAvisoId(null);
                setTextoAviso("");
              }}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-pm-navy hover:bg-pm-navy/90 border border-pm-gold/30 text-white text-sm font-bold px-4 py-2 rounded-lg shadow-sm transition-all cursor-pointer"
              id="btn-novo-aviso"
            >
              <Plus className="w-4 h-4" /> Novo Aviso
            </button>
          )}

          {isGestor && filteredAvisos.length > 0 && (
            <button
              onClick={() => {
                setIsBulkMode(!isBulkMode);
                setBulkSelect([]);
              }}
              className={`flex-1 md:flex-initial text-sm font-medium px-4 py-2 rounded-lg border transition-all ${
                isBulkMode
                  ? "bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
              id="btn-bulk-mode"
            >
              {isBulkMode ? "Cancelar Seleção" : "Excluir em Massa"}
            </button>
          )}
        </div>
      </div>

      {/* Bulk actions banner */}
      {isBulkMode && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-slate-50 border-b border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3 mt-4 rounded-lg"
          id="bulk-banner"
        >
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSelectAll}
              className="text-slate-600 hover:text-slate-800 p-1 flex items-center gap-1.5 text-xs font-semibold"
            >
              {bulkSelect.length === filteredAvisos.length ? (
                <CheckSquare className="w-4 h-4 text-pm-navy" />
              ) : (
                <Square className="w-4 h-4" />
              )}
              {bulkSelect.length === filteredAvisos.length ? "Desmarcar Todos" : "Selecionar Todos"}
            </button>
            <span className="text-xs text-slate-500 font-mono">
              ({bulkSelect.length} selecionados de {filteredAvisos.length})
            </span>
          </div>
          <button
            onClick={handleBulkDelete}
            disabled={bulkSelect.length === 0}
            className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold px-3 py-1.5 rounded-md transition-all"
            id="btn-delete-bulk"
          >
            <Trash2 className="w-3.5 h-3.5" /> Excluir Selecionados
          </button>
        </motion.div>
      )}

      {/* Filters (Always visible to search) */}
      {!isCreating && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs mt-6 flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar por trecho ou autor..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-sans"
              id="input-search-aviso"
            />
          </div>
          <div className="relative">
            <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={searchDate}
              onChange={(e) => setSearchDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-mono"
              id="input-search-date-aviso"
            />
          </div>
          {(searchText || searchDate) && (
            <button
              onClick={() => {
                setSearchText("");
                setSearchDate("");
              }}
              className="px-3 py-2 text-xs font-semibold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-all"
            >
              Limpar Filtros
            </button>
          )}
        </div>
      )}

      {/* Editor view (Creating / Editing) */}
      <AnimatePresence>
        {isCreating && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 md:p-6 shadow-sm my-6"
            id="aviso-form-editor"
          >
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 mb-4">
              <h2 className="text-sm font-semibold text-slate-800 font-display">
                {editingAvisoId ? "Editar Aviso" : "Criar Novo Aviso"}
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Autor: {currentUser.apelido}
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Texto do Aviso (Máximo 1024 caracteres)
                </label>
                <textarea
                  value={textoAviso}
                  onChange={(e) => setTextoAviso(e.target.value)}
                  placeholder="Escreva aqui o aviso importante para a equipe militar..."
                  maxLength={1024}
                  rows={5}
                  className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-400 font-sans"
                  id="textarea-aviso"
                />
                <div className="flex justify-between items-center text-xs mt-1">
                  <span className="text-slate-400 font-mono">
                    Suporta até 1024 caracteres
                  </span>
                  <span
                    className={`font-mono font-medium ${
                      textoAviso.length > 950 ? "text-red-600" : "text-slate-500"
                    }`}
                  >
                    {textoAviso.length} / 1024
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setEditingAvisoId(null);
                    setTextoAviso("");
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-medium rounded-lg transition-all"
                  id="btn-cancel-aviso"
                >
                  <X className="w-4 h-4" /> Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={!textoAviso.trim()}
                  className="flex items-center gap-1.5 bg-pm-navy hover:bg-pm-navy/90 disabled:opacity-40 disabled:cursor-not-allowed border border-pm-gold/30 text-white text-sm font-bold px-4 py-2 rounded-lg shadow-sm transition-all cursor-pointer"
                  id="btn-save-aviso"
                >
                  <Save className="w-4 h-4" /> Salvar Aviso
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Announcements List */}
      <div className="mt-6 space-y-4" id="avisos-list-container">
        {filteredAvisos.length === 0 ? (
          <div className="text-center py-12 bg-white border border-slate-100 rounded-xl shadow-xs">
            <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 text-sm font-medium font-sans">Nenhum aviso encontrado.</p>
            <p className="text-slate-400 text-xs mt-1">Experimente alterar os filtros ou crie um novo aviso.</p>
          </div>
        ) : (
          filteredAvisos.map((av) => {
            const isAuthor = av.autorMatricula === currentUser.matricula;
            const isSelected = bulkSelect.includes(av.id);

            return (
              <motion.div
                key={av.id}
                layout
                className={`bg-white border rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all relative ${
                  isBulkMode && isSelected ? "border-blue-500 bg-blue-50/20" : "border-slate-100"
                }`}
                id={`aviso-card-${av.id}`}
              >
                {/* Bulk Select Checkbox overlay */}
                {isBulkMode && (
                  <button
                    onClick={() => toggleBulkSelect(av.id)}
                    className="absolute top-4 left-4 text-slate-400 hover:text-blue-600 transition-all z-10"
                    id={`bulk-check-${av.id}`}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 text-pm-navy" />
                    ) : (
                      <Square className="w-5 h-5 bg-white" />
                    )}
                  </button>
                )}

                <div className={isBulkMode ? "pl-8" : ""}>
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-xs font-bold text-pm-navy bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-md font-sans">
                        {av.autorApelido}
                      </span>
                      <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {av.data} às {av.horario}
                      </span>
                    </div>

                    {!isBulkMode && (isAuthor || isGestor) && (
                      <div className="flex items-center gap-1">
                        {isAuthor && (
                          <button
                            onClick={() => handleEdit(av)}
                            className="p-1 hover:bg-slate-100 rounded-md text-slate-500 hover:text-blue-600 transition-colors"
                            title="Editar"
                            id={`btn-edit-av-${av.id}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(av.id)}
                          className="p-1 hover:bg-slate-100 rounded-md text-slate-500 hover:text-red-600 transition-colors"
                          title="Excluir"
                          id={`btn-delete-av-${av.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 text-slate-700 text-sm leading-relaxed whitespace-pre-wrap font-sans break-words">
                    {av.texto}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};
