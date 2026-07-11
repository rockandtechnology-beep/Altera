/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Usuario, Lancamento, CategoriaType, CATEGORIAS_LISTA, AnexoArquivo } from "./types";
import { getUsuarios, getLancamentos, saveLancamentos, getAvisos, registrarEstatisticaHistorica, initDB, subscribeToDBChanges } from "./lib/db";
import { BpmLogo } from "./components/BpmLogo";
import { AvisosPanel } from "./components/AvisosPanel";
import { PainelTI } from "./components/PainelTI";
import { EstatisticasView } from "./components/EstatisticasView";
import { RelatorioView } from "./components/RelatorioView";
import {
  CalendarDays,
  Search,
  Plus,
  SlidersHorizontal,
  LogOut,
  Bell,
  Trash2,
  Edit2,
  Eye,
  X,
  Lock,
  User,
  Shield,
  Clock,
  Phone,
  FileText,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Database,
  FileCheck2,
  Upload,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Initialize Database
  useEffect(() => {
    initDB();
  }, []);

  // --- STATED NAVIGATION & PROFILE ---
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null);
  const [activeView, setActiveView] = useState<"login" | "dashboard" | "avisos" | "ti" | "estatisticas" | "relatorio">("login");

  // --- LOGIN CREDENTIALS ---
  const [loginMatricula, setLoginMatricula] = useState("");
  const [loginSenha, setLoginSenha] = useState("");
  const [loginError, setLoginError] = useState("");
  const [recoveryMsg, setRecoveryMsg] = useState("");

  // --- CALENDAR SELECTION ---
  const [currentCalendarDate, setCurrentCalendarDate] = useState<Date>(new Date(2026, 6, 10)); // Default to July 10, 2026 as per local time
  const [selectedDateStr, setSelectedDateStr] = useState("2026-07-10");

  // --- RE-LOAD AND DB HOOKS ---
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [hasNewAvisos, setHasNewAvisos] = useState(false);

  // --- FILTERS & ADVANCED SEARCH ---
  const [isAdvancedFiltersOpen, setIsAdvancedFiltersOpen] = useState(false);
  const [simpleSearchText, setSimpleSearchText] = useState("");
  const [filterCategory, setFilterCategory] = useState("TODAS");
  const [filterMilitar, setFilterMilitar] = useState("TODOS");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  // --- CREATION & EDIT FORM ---
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formType, setFormType] = useState<"create" | "edit">("create");
  const [editingLancamentoId, setEditingLancamentoId] = useState<string | null>(null);
  
  // Form fields
  const [formCategory, setFormCategory] = useState<CategoriaType>("Alt. c/ Efetivo");
  const [formDescription, setFormDescription] = useState("");
  const [formTime, setFormTime] = useState("");
  const [formFiles, setFormFiles] = useState<AnexoArquivo[]>([]);

  // --- INTERACTIVE PREVIEW MODAL ---
  const [previewFiles, setPreviewFiles] = useState<AnexoArquivo[] | null>(null);
  const [activePreviewIdx, setActivePreviewIdx] = useState<number>(0);

  // --- CONFIRMATION MODALS ---
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // Load registered data
  const loadData = () => {
    setLancamentos(getLancamentos());
    checkAvisosNotification();
  };

  const checkAvisosNotification = () => {
    if (!currentUser) return;
    const avisosList = getAvisos();
    // Check if there is any notice where current user matricula is not in lidoPor
    const unread = avisosList.some((av) => !av.lidoPor.includes(currentUser.matricula));
    setHasNewAvisos(unread);
  };

  useEffect(() => {
    if (currentUser) {
      loadData();
      const unsubscribe = subscribeToDBChanges(() => {
        loadData();
      });
      return () => unsubscribe();
    }
  }, [currentUser, activeView]);

  // Keep date sync
  const formatYmd = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const handleSelectCalendarDay = (day: number) => {
    const newDate = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), day);
    setCurrentCalendarDate(newDate);
    setSelectedDateStr(formatYmd(newDate));
  };

  // Change Calendar Month
  const handlePrevMonth = () => {
    const prev = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() - 1, 1);
    setCurrentCalendarDate(prev);
    setSelectedDateStr(formatYmd(prev));
  };

  const handleNextMonth = () => {
    const next = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() + 1, 1);
    setCurrentCalendarDate(next);
    setSelectedDateStr(formatYmd(next));
  };

  const handleYearChange = (year: number) => {
    const updated = new Date(year, currentCalendarDate.getMonth(), 1);
    setCurrentCalendarDate(updated);
    setSelectedDateStr(formatYmd(updated));
  };

  const handleMonthSelect = (monthIdx: number) => {
    const updated = new Date(currentCalendarDate.getFullYear(), monthIdx, 1);
    setCurrentCalendarDate(updated);
    setSelectedDateStr(formatYmd(updated));
  };

  // Login handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setRecoveryMsg("");

    const users = getUsuarios();
    const found = users.find((u) => u.matricula === loginMatricula && u.senha === loginSenha);

    if (found) {
      setCurrentUser(found);
      setActiveView("dashboard");
      setLoginSenha("");
    } else {
      setLoginError("Matrícula ou senha inválidas. Verifique os dados e tente novamente.");
    }
  };

  // Logout confirm
  const handleConfirmLogout = () => {
    setCurrentUser(null);
    setActiveView("login");
    setIsLogoutModalOpen(false);
  };

  // Check if a registered day has logged alterations
  const hasLoggedAlterations = (day: number): boolean => {
    const dateCheckStr = formatYmd(new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), day));
    return lancamentos.some((l) => l.data === dateCheckStr);
  };

  // Save registered alteration
  const handleSaveLancamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDescription.trim()) return;
    if (formDescription.length > 1024) {
      alert("A descrição excede o limite máximo de 1024 caracteres.");
      return;
    }
    if (!currentUser) return;

    // Shift date check: Only allowed to write on the current actual day
    const hojeYmd = formatYmd(new Date());
    if (selectedDateStr !== hojeYmd && currentUser.perfil !== "Gestor") {
      alert("Você só pode lançar ou alterar registros pertencentes ao turno do dia atual de serviço!");
      return;
    }

    const all = getLancamentos();
    const timeToSave = formTime || new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    if (formType === "edit" && editingLancamentoId) {
      // Edit
      const updated = all.map((l) => {
        if (l.id === editingLancamentoId) {
          return {
            ...l,
            categoria: formCategory,
            descricao: formDescription,
            horario: timeToSave,
            arquivos: formFiles,
          };
        }
        return l;
      });
      saveLancamentos(updated);
    } else {
      // Create
      const novo: Lancamento = {
        id: "l_" + Date.now(),
        data: selectedDateStr,
        horario: timeToSave,
        militarMatricula: currentUser.matricula,
        militarApelido: currentUser.apelido,
        categoria: formCategory,
        descricao: formDescription,
        arquivos: formFiles,
        criadoEm: new Date().toISOString(),
      };
      all.push(novo);
      saveLancamentos(all);

      // Save to statistics ledger
      registrarEstatisticaHistorica(formCategory, currentUser.matricula, currentUser.apelido, selectedDateStr, 1);
    }

    setIsFormOpen(false);
    loadData();
    // Clear form
    setFormDescription("");
    setFormFiles([]);
    setFormTime("");
  };

  // Edit action
  const handleEditLancamento = (l: Lancamento) => {
    const hojeYmd = formatYmd(new Date());
    // Restrict editing: Creator only, and only on the current shift date (unless Gestor)
    const canEdit = currentUser?.perfil === "Gestor" || (l.militarMatricula === currentUser?.matricula && l.data === hojeYmd);

    if (!canEdit) {
      alert("Você não possui permissão para editar este registro. Apenas o criador pode editá-lo no mesmo dia, ou um Gestor.");
      return;
    }

    setFormType("edit");
    setEditingLancamentoId(l.id);
    setFormCategory(l.categoria);
    setFormDescription(l.descricao);
    setFormTime(l.horario);
    setFormFiles(l.arquivos);
    setIsFormOpen(true);
  };

  // Delete action
  const handleDeleteLancamento = (l: Lancamento) => {
    const hojeYmd = formatYmd(new Date());
    // Restrict deleting: Creator only, and only on the current shift date (unless Gestor)
    const canDelete = currentUser?.perfil === "Gestor" || (l.militarMatricula === currentUser?.matricula && l.data === hojeYmd);

    if (!canDelete) {
      alert("Você não possui permissão para excluir este registro. Apenas o criador pode excluí-lo no mesmo dia, ou um Gestor.");
      return;
    }

    if (confirm("Deseja realmente excluir este lançamento de alteração?")) {
      const all = getLancamentos().filter((x) => x.id !== l.id);
      saveLancamentos(all);
      // Decrement from statistics ledger
      registrarEstatisticaHistorica(l.categoria, l.militarMatricula, l.militarApelido, l.data, -1);
      loadData();
    }
  };

  // File loading handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (formFiles.length + files.length > 6) {
      alert("Você pode carregar no máximo até 6 arquivos por lançamento.");
      return;
    }

    Array.from(files).forEach((file) => {
      const currentFile = file as any;
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setFormFiles((prev) => [
          ...prev,
          {
            nome: currentFile.name,
            tipo: currentFile.type || "application/octet-stream",
            conteudo: base64String,
          },
        ]);
      };
      reader.readAsDataURL(currentFile);
    });

    // Clear input
    e.target.value = "";
  };

  const removeAttachedFile = (idx: number) => {
    setFormFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // Filter and searches logic
  const getFilteredLancamentos = (): Lancamento[] => {
    return lancamentos.filter((l) => {
      // 1. Must match selected calendar date unless advanced searching with custom dates
      const matchesDate = isAdvancedFiltersOpen
        ? (filterStartDate === "" || l.data >= filterStartDate) && (filterEndDate === "" || l.data <= filterEndDate)
        : l.data === selectedDateStr;

      // 2. Simple search (description or military author)
      const matchesSimpleSearch =
        simpleSearchText === "" ||
        l.descricao.toLowerCase().includes(simpleSearchText.toLowerCase()) ||
        l.militarApelido.toLowerCase().includes(simpleSearchText.toLowerCase());

      // 3. Category Filter
      const matchesCategory = filterCategory === "TODAS" || l.categoria === filterCategory;

      // 4. Military Filter
      const matchesMilitar = filterMilitar === "TODOS" || l.militarMatricula === filterMilitar;

      return matchesDate && matchesSimpleSearch && matchesCategory && matchesMilitar;
    });
  };

  const filteredLancamentos = getFilteredLancamentos();

  // Quadro Operativo Metrics
  const currentMonthNum = currentCalendarDate.getMonth();
  const currentYearNum = currentCalendarDate.getFullYear();

  // Total in month (all entries of the selected month, excluding sem alteracao)
  const totalNoMes = lancamentos.filter((l) => {
    const dateObj = new Date(l.data + "T12:00:00");
    const isSameMonth = dateObj.getMonth() === currentMonthNum && dateObj.getFullYear() === currentYearNum;
    const isSemAlteracao = l.descricao.toLowerCase().trim() === "sem alteração" || l.descricao.toLowerCase().trim() === "sem alterações";
    return isSameMonth && !isSemAlteracao;
  }).length;

  // Minhas lançadas (logged during active military's duty on selected calendar date)
  const minhasLancadasCount = lancamentos.filter((l) => {
    const isSameDay = l.data === selectedDateStr;
    const isCurrentUser = l.militarMatricula === currentUser?.matricula;
    const isSemAlteracao = l.descricao.toLowerCase().trim() === "sem alteração" || l.descricao.toLowerCase().trim() === "sem alterações";
    return isSameDay && isCurrentUser && !isSemAlteracao;
  }).length;

  // Calendar parameters
  const daysInMonth = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth() + 1, 0).getDate();
  const firstDayIndex = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), 1).getDay();

  // Month names for Portuguese
  const PORTUGUESE_MONTHS = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  const yearsRange = Array.from({ length: 11 }, (_, i) => 2020 + i);

  // Checks if user can create log on selected date
  const isSelectedDateToday = selectedDateStr === formatYmd(new Date());

  return (
    <div className="min-h-screen bg-bg-main text-slate-800 font-sans" id="altera-app-root">
      {/* --- LOGIN VIEW --- */}
      {activeView === "login" && (
        <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 relative overflow-hidden" id="login-container">
          {/* Subtle background abstract circles */}
          <div className="absolute w-[500px] h-[500px] rounded-full bg-blue-900/10 -top-40 -left-40 blur-3xl" />
          <div className="absolute w-[500px] h-[500px] rounded-full bg-emerald-900/10 -bottom-40 -right-40 blur-3xl" />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl relative z-10 text-center"
            id="login-card"
          >
            <BpmLogo size={120} className="mx-auto mb-4 drop-shadow-md" />
            
            <h1 className="text-sm font-mono text-blue-400 font-bold uppercase tracking-widest">Sistema Operacional PMMS</h1>
            <h2 className="text-3xl font-display font-bold text-white tracking-tight mt-1">ALTERA — 9º BPM</h2>
            <p className="text-xs text-slate-400 font-sans mt-2">
              Registro de alterações e fiscalização do Graduado de Dia
            </p>

            <form onSubmit={handleLogin} className="space-y-4 mt-6 text-left">
              {loginError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded-xl font-sans leading-relaxed">
                  {loginError}
                </div>
              )}

              {recoveryMsg && (
                <div className="bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs p-3 rounded-xl font-mono leading-relaxed text-center">
                  {recoveryMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Matrícula</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Sua matrícula corporativa"
                    value={loginMatricula}
                    onChange={(e) => setLoginMatricula(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 placeholder-slate-600 font-mono"
                    id="login-input-matricula"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    placeholder="Sua senha de acesso"
                    value={loginSenha}
                    onChange={(e) => setLoginSenha(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 placeholder-slate-600 font-mono"
                    id="login-input-senha"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setRecoveryMsg("Faça contato com o gestor: 99114-4918 Benites")}
                  className="text-slate-400 hover:text-blue-400 font-sans transition-colors"
                  id="btn-recuperar-senha"
                >
                  Recuperar senha?
                </button>
                <span className="text-slate-600 font-mono text-[10px]">9º BPM PMMS v2.0</span>
              </div>

              <button
                type="submit"
                className="w-full bg-pm-navy hover:bg-pm-navy/90 text-white font-semibold py-3 rounded-lg shadow-lg transition-all text-sm mt-2 flex items-center justify-center gap-2 cursor-pointer border border-pm-gold/40"
                id="btn-login-submit"
              >
                Acessar Painel <Sparkles className="w-4 h-4 text-pm-gold" />
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* --- MAIN HEADER (Visible everywhere inside) --- */}
      {currentUser && (
        <>
          <header className="bg-pm-navy text-white border-b-4 border-pm-gold sticky top-0 z-40" id="app-main-header">
            <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              {/* Logo / Brand */}
              <div className="flex items-center gap-3">
                <BpmLogo size={42} className="shrink-0" />
                <div>
                  <span className="block text-[10px] font-mono text-pm-gold font-bold uppercase tracking-wider">Sistema Operacional PMMS</span>
                  <h1 className="text-lg font-display font-bold text-white tracking-tight">ALTERA — 9º BPM</h1>
                </div>
              </div>

              {/* Militar Profile badge */}
              <div className="flex items-center gap-2">
                <div className="bg-white/10 border border-white/20 rounded-lg px-3.5 py-1.5 text-left flex items-center gap-2.5">
                  <User className="w-4 h-4 text-pm-gold shrink-0" />
                  <div>
                    <span className="block text-[9px] font-mono font-bold text-white/70 uppercase tracking-wider">Militar de Dia</span>
                    <span className="block text-xs font-bold text-white">{currentUser.apelido}</span>
                  </div>
                </div>

                {/* Sair do App Button */}
                <button
                  onClick={() => setIsLogoutModalOpen(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Sair do Sistema"
                  id="btn-logout-header"
                >
                  <LogOut className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Sair do App</span>
                </button>
              </div>
            </div>
          </header>

          {/* --- VIEW SWITCHER SUB-HEADER --- */}
          {activeView !== "login" && (
            <div className="bg-white border-b border-slate-200 py-2.5 px-4" id="view-switcher-bar">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
                {/* Navigation Menu tabs */}
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setActiveView("dashboard")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      activeView === "dashboard" ? "bg-pm-navy text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    Calendário & Lançamentos
                  </button>

                  <button
                    onClick={() => setActiveView("avisos")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all relative flex items-center gap-1.5 ${
                      activeView === "avisos" ? "bg-pm-navy text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                    id="btn-nav-avisos"
                  >
                    <Bell className="w-3.5 h-3.5" /> Avisos
                    {hasNewAvisos && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse inline-block" id="avisos-unread-dot" />
                    )}
                  </button>

                  <button
                    onClick={() => setActiveView("estatisticas")}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      activeView === "estatisticas" ? "bg-pm-navy text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    Estatísticas
                  </button>

                  {currentUser.perfil === "Gestor" && (
                    <button
                      onClick={() => setActiveView("ti")}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                        activeView === "ti" ? "bg-pm-navy text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5 text-pm-gold" /> Painel TI
                    </button>
                  )}
                </div>

                {/* Sincronizar Button indicator */}
                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-lg px-2.5 py-1 text-[10px] text-emerald-800 font-mono font-bold uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Sincronizado
                </div>
              </div>
            </div>
          )}

          {/* --- MAIN PAGE ROUTING CANVAS --- */}
          <main className="max-w-7xl mx-auto px-4 py-6" id="app-main-content">
            {/* --- DASHBOARD & CALENDAR VIEW --- */}
            {activeView === "dashboard" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-view-grid">
                
                {/* LEFT COLUMN: Calendar & Operative panel */}
                <div className="lg:col-span-5 space-y-6">
                  
                  {/* Calendar Widget Card */}
                  <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                      <h2 className="text-sm font-semibold text-slate-800 font-display flex items-center gap-1.5">
                        <CalendarDays className="w-4 h-4 text-slate-500" /> Calendário de Serviço
                      </h2>

                      {/* Month Year Navigators */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handlePrevMonth}
                          className="p-1 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>

                        <div className="flex items-center gap-1 text-xs font-bold text-slate-800">
                          <select
                            value={currentCalendarDate.getMonth()}
                            onChange={(e) => handleMonthSelect(Number(e.target.value))}
                            className="bg-transparent hover:bg-slate-50 px-1 py-0.5 rounded cursor-pointer border-none focus:ring-0 text-xs font-bold text-slate-800"
                          >
                            {PORTUGUESE_MONTHS.map((m, idx) => (
                              <option key={m} value={idx}>{m}</option>
                            ))}
                          </select>
                          <span>/</span>
                          <select
                            value={currentCalendarDate.getFullYear()}
                            onChange={(e) => handleYearChange(Number(e.target.value))}
                            className="bg-transparent hover:bg-slate-50 px-1 py-0.5 rounded cursor-pointer border-none focus:ring-0 text-xs font-bold text-slate-800"
                          >
                            {yearsRange.map((y) => (
                              <option key={y} value={y}>{y}</option>
                            ))}
                          </select>
                        </div>

                        <button
                          onClick={handleNextMonth}
                          className="p-1 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Days Header */}
                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase mb-2">
                      <span>Dom</span>
                      <span>Seg</span>
                      <span>Ter</span>
                      <span>Qua</span>
                      <span>Qui</span>
                      <span>Sex</span>
                      <span>Sáb</span>
                    </div>

                    {/* Grid Days */}
                    <div className="grid grid-cols-7 gap-1">
                      {/* Blank spaces for preceding days */}
                      {Array.from({ length: firstDayIndex }).map((_, i) => (
                        <div key={`empty-${i}`} className="aspect-square" />
                      ))}

                      {/* Days of current month */}
                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const day = i + 1;
                        const dayDateStr = formatYmd(new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), day));
                        const isSelected = selectedDateStr === dayDateStr;
                        const isToday = formatYmd(new Date()) === dayDateStr;
                        const hasLogs = hasLoggedAlterations(day);

                        return (
                          <button
                            key={`day-${day}`}
                            onClick={() => handleSelectCalendarDay(day)}
                            className={`aspect-square rounded-lg text-xs font-mono font-bold flex flex-col items-center justify-center relative cursor-pointer transition-all border ${
                              isSelected
                                ? "bg-blue-100 border-blue-500 text-blue-950 shadow-xs"
                                : isToday
                                ? "bg-slate-100 border-slate-300 text-slate-800"
                                : "bg-white border-slate-100 text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <span>{day}</span>
                            {/* Alteration small warning indicator dot */}
                            {hasLogs && (
                              <span className={`w-1.5 h-1.5 rounded-full absolute bottom-1.5 ${
                                isSelected ? "bg-pm-navy" : "bg-pm-gold"
                              }`} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quadro Operativo (Metrics dashboard) */}
                  <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
                      Quadro Operativo do Batalhão
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-left">
                        <span className="block text-[10px] font-semibold text-slate-500">Total no Mês</span>
                        <span className="block text-2xl font-bold text-pm-navy font-mono mt-0.5">{totalNoMes}</span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-left">
                        <span className="block text-[10px] font-semibold text-slate-500">Minhas Lançadas</span>
                        <span className="block text-2xl font-bold text-pm-navy font-mono mt-0.5">{minhasLancadasCount}</span>
                      </div>
                    </div>

                    <div className="bg-blue-50/50 border border-blue-200/60 rounded-lg p-3.5 text-left">
                      <span className="block text-xs font-bold text-blue-900 uppercase">Duração de Turno: 24 Horas</span>
                      <span className="block text-[10px] text-blue-700 leading-relaxed mt-1 font-sans">
                        O serviço de fiscalização exige o registro rigoroso de ocorrências. Ao final das 24 horas regulamentares, realize o encerramento do turno para consolidação do PDF.
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          if (!isSelectedDateToday && currentUser.perfil !== "Gestor") {
                            alert("Não é possível criar registros em datas anteriores ou posteriores ao dia atual.");
                            return;
                          }
                          setFormType("create");
                          setEditingLancamentoId(null);
                          setFormCategory("Alt. c/ Efetivo");
                          setFormDescription("");
                          setFormTime(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
                          setFormFiles([]);
                          setIsFormOpen(true);
                        }}
                        className="flex-1 bg-pm-navy hover:bg-pm-navy/90 text-white font-bold py-2.5 rounded-lg shadow-sm text-xs transition-all flex items-center justify-center gap-1.5 border border-pm-gold/25 cursor-pointer"
                        id="btn-lancar-alteracao-dash"
                      >
                        <Plus className="w-4 h-4" /> Lançar Alteração
                      </button>

                      <button
                        onClick={() => setActiveView("relatorio")}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-lg shadow-sm text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        id="btn-finalizar-servico-dash"
                      >
                        <FileText className="w-4 h-4" /> Finalizar Serviço
                      </button>
                    </div>
                  </div>

                </div>

                {/* RIGHT COLUMN: Filter advanced panel & registered lists */}
                <div className="lg:col-span-7 space-y-4">
                  
                  {/* Dynamic description of active filters/period */}
                  <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                      <div>
                        <span className="block text-[10px] font-mono text-slate-500 font-semibold tracking-wider uppercase">Filtros Atuais</span>
                        <h2 className="text-base font-display font-bold text-slate-900 mt-0.5">
                          {isAdvancedFiltersOpen ? "Busca Avançada de Registros" : `Lançamentos do dia ${selectedDateStr}`}
                        </h2>
                      </div>

                      <div className="flex gap-2 w-full md:w-auto">
                        <button
                          onClick={() => {
                            setIsAdvancedFiltersOpen(!isAdvancedFiltersOpen);
                            // Clear filters on toggle back to clean
                            if (isAdvancedFiltersOpen) {
                              setFilterCategory("TODAS");
                              setFilterMilitar("TODOS");
                              setFilterStartDate("");
                              setFilterEndDate("");
                            }
                          }}
                          className={`flex-1 md:flex-initial text-xs font-semibold px-3 py-2 rounded-lg border transition-all flex items-center justify-center gap-1.5 ${
                            isAdvancedFiltersOpen
                              ? "bg-blue-50 border-blue-200 text-blue-900 hover:bg-blue-100"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                          id="btn-busca-avancada-toggle"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" /> Busca Avançada
                        </button>
                      </div>
                    </div>

                    {/* Simple Search Input always visible */}
                    <div className="mt-4 relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Pesquisar por trecho da descrição ou graduado lançador..."
                        value={simpleSearchText}
                        onChange={(e) => setSimpleSearchText(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-sans"
                        id="input-simple-search"
                      />
                    </div>

                    {/* Advanced parameters expanded drawer */}
                    <AnimatePresence>
                      {isAdvancedFiltersOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-slate-100 pt-4 mt-4 space-y-3 overflow-hidden"
                          id="advanced-filters-drawer"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* Categoria dropdown */}
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1 font-sans">Categoria</label>
                              <select
                                value={filterCategory}
                                onChange={(e) => setFilterCategory(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-sans"
                                id="select-filter-category"
                              >
                                <option value="TODAS">Todas as Categorias</option>
                                {CATEGORIAS_LISTA.map((cat) => (
                                  <option key={cat} value={cat}>{cat}</option>
                                ))}
                              </select>
                            </div>

                            {/* Militar dropdown */}
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1 font-sans">Militar</label>
                              <select
                                value={filterMilitar}
                                onChange={(e) => setFilterMilitar(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-sans"
                                id="select-filter-militar"
                              >
                                <option value="TODOS">Todos os Militares</option>
                                {getUsuarios().map((u) => (
                                  <option key={u.matricula} value={u.matricula}>{u.apelido}</option>
                                ))}
                              </select>
                            </div>

                            {/* Start date */}
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1 font-sans">Data Início</label>
                              <input
                                type="date"
                                value={filterStartDate}
                                onChange={(e) => setFilterStartDate(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-mono"
                              />
                            </div>

                            {/* End date */}
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1 font-sans">Data Fim</label>
                              <input
                                type="date"
                                value={filterEndDate}
                                onChange={(e) => setFilterEndDate(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-mono"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 pt-2">
                            <button
                              onClick={() => {
                                setFilterCategory("TODAS");
                                setFilterMilitar("TODOS");
                                setFilterStartDate("");
                                setFilterEndDate("");
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all"
                            >
                              Limpar Filtros
                            </button>
                            <button
                              onClick={() => setIsAdvancedFiltersOpen(false)}
                              className="bg-pm-navy hover:bg-pm-navy/90 text-white text-xs font-semibold px-4 py-1.5 rounded-lg border border-pm-gold/20 transition-all"
                            >
                              Fechar Filtros
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Lançamentos List wrapper */}
                  <div className="space-y-4" id="lancamentos-list-canvas">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1 flex items-center justify-between">
                      <span>Lançamentos Filtrados ({filteredLancamentos.length})</span>
                      {isAdvancedFiltersOpen && (
                        <span className="text-[10px] font-mono text-slate-400 font-medium">Busca ampla por período ativa</span>
                      )}
                    </h3>

                    {filteredLancamentos.length === 0 ? (
                      <div className="bg-white border border-dashed border-slate-300 rounded-2xl py-16 px-4 text-center shadow-2xs">
                        <Database className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                        <h4 className="text-sm font-semibold text-slate-700 font-display">Sem Alterações Localizadas</h4>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans max-w-sm mx-auto mt-1">
                          Não foram encontradas alterações para as buscas e filtros aplicados. Altere os termos, redefina os filtros acima ou crie um novo registro de ocorrência.
                        </p>
                        <button
                          onClick={() => {
                            setSimpleSearchText("");
                            setFilterCategory("TODAS");
                            setFilterMilitar("TODOS");
                            setFilterStartDate("");
                            setFilterEndDate("");
                            setIsAdvancedFiltersOpen(false);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2 rounded-xl transition-all mt-4"
                        >
                          Mover Filtro para Exibir Todos
                        </button>
                      </div>
                    ) : (
                      filteredLancamentos.map((l) => {
                        const canEdit = currentUser.perfil === "Gestor" || (l.militarMatricula === currentUser.matricula && l.data === formatYmd(new Date()));

                        return (
                          <motion.div
                            key={l.id}
                            layout
                            className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                            id={`lancamento-card-${l.id}`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 mb-3">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className="text-xs font-bold text-pm-navy bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-md font-sans">
                                    {l.categoria}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> {l.data} às {l.horario}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1">
                                  {/* View Attached Files magnifying glass */}
                                  {l.arquivos.length > 0 && (
                                    <button
                                      onClick={() => {
                                        setPreviewFiles(l.arquivos);
                                        setActivePreviewIdx(0);
                                      }}
                                      className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-blue-600 transition-colors"
                                      title="Visualizar Arquivos Anexados"
                                      id={`btn-view-files-${l.id}`}
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                  )}

                                  {/* Edit/Delete pencil and trash */}
                                  {canEdit && (
                                    <>
                                      <button
                                        onClick={() => handleEditLancamento(l)}
                                        className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-blue-600 transition-colors"
                                        title="Editar"
                                        id={`btn-edit-${l.id}`}
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteLancamento(l)}
                                        className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-red-600 transition-colors"
                                        title="Excluir"
                                        id={`btn-delete-${l.id}`}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              <p className="text-slate-700 text-xs leading-relaxed whitespace-pre-wrap font-sans break-words pl-1">
                                {l.descricao}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-50 mt-4 text-[10px] text-slate-400 font-mono">
                              <span>Militar Responsável: {l.militarApelido}</span>
                              {l.arquivos.length > 0 && (
                                <span className="bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                  {l.arquivos.length} arquivo(s)
                                </span>
                              )}
                            </div>
                          </motion.div>
                        );
                      })
                    )}
                  </div>

                </div>

              </div>
            )}

            {/* --- AVISOS PANEL VIEW --- */}
            {activeView === "avisos" && (
              <AvisosPanel
                currentUser={currentUser}
                onBack={() => {
                  setActiveView("dashboard");
                  loadData(); // Reload stats and alarms
                }}
              />
            )}

            {/* --- PAINEL TI VIEW --- */}
            {activeView === "ti" && currentUser.perfil === "Gestor" && (
              <PainelTI
                currentUser={currentUser}
                onBack={() => setActiveView("dashboard")}
                onUserDatabaseUpdated={loadData}
              />
            )}

            {/* --- ESTATISTICAS VIEW --- */}
            {activeView === "estatisticas" && (
              <EstatisticasView onBack={() => setActiveView("dashboard")} />
            )}

            {/* --- RELATORIO VIEW --- */}
            {activeView === "relatorio" && (
              <RelatorioView
                currentUser={currentUser}
                onBack={() => setActiveView("dashboard")}
                activeDate={selectedDateStr}
              />
            )}
          </main>
        </>
      )}

      {/* --- LANÇAR / EDIT ALTERAÇÃO FORM MODAL SCREEN --- */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto" id="form-lancamento-modal">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl bg-white border border-slate-200 rounded-lg p-6 shadow-2xl relative"
            >
              <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2">
                  <BpmLogo size={32} className="shrink-0" />
                  <div>
                    <span className="block text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wide">9° Batalhão PMMS</span>
                    <h2 className="text-sm font-semibold text-slate-800 font-display">
                      {formType === "create" ? "Lançar Nova Alteração" : "Editar Registro de Alteração"}
                    </h2>
                  </div>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveLancamento} className="space-y-4">
                {/* 1. Category */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Categoria da Alteração
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as CategoriaType)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-sans"
                    id="select-form-category"
                  >
                    {CATEGORIAS_LISTA.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* 2. Hour/Time & Active Day details */}
                <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-[10px] font-mono text-slate-500">
                  <div>
                    <span className="block font-bold">Data do Turno:</span>
                    <span className="block text-slate-700 mt-0.5">{selectedDateStr}</span>
                  </div>
                  <div>
                    <span className="block font-bold">Horário da Ocorrência:</span>
                    <input
                      type="text"
                      placeholder="Ex: 23:15"
                      value={formTime}
                      onChange={(e) => setFormTime(e.target.value)}
                      className="bg-white border border-slate-200 text-slate-800 rounded px-2 py-0.5 text-[10px] w-20 font-mono mt-0.5 focus:outline-none"
                    />
                  </div>
                </div>

                {/* 3. Text description input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Descrição dos Fatos
                  </label>
                  <textarea
                    required
                    maxLength={1024}
                    rows={5}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Descreva aqui o que ocorreu ou foi observado referente à categoria selecionada..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-400 font-sans"
                    id="textarea-form-description"
                  />
                  <div className="flex justify-between items-center text-[10px] mt-1 text-slate-400 font-mono">
                    <span>Admite até 1024 caracteres</span>
                    <span className={formDescription.length > 950 ? "text-red-500 font-bold" : ""}>
                      {formDescription.length} / 1024
                    </span>
                  </div>
                </div>

                {/* 4. Files carrying up to 6 files */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600">
                    Anexar Mídia para Registro (Imagens ou PDF - Opcional)
                  </label>
                  
                  <div className="flex items-center gap-3">
                    <label className="flex-1 border border-dashed border-slate-300 rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-[10px] font-semibold text-slate-500">Escolher Arquivos</span>
                      <span className="text-[9px] text-slate-400 font-sans mt-0.5">Suporta imagens e PDFs</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*,application/pdf"
                        onChange={handleFileChange}
                        className="hidden"
                        id="input-file-form"
                      />
                    </label>

                    <div className="text-[9px] text-slate-400 font-sans max-w-xs leading-relaxed">
                      * Carregue até 6 arquivos simultâneos. É possível excluir arquivos antes de salvar.
                    </div>
                  </div>

                  {/* Uploaded items thumbnails list */}
                  {formFiles.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pt-2" id="form-files-list">
                      {formFiles.map((f, idx) => (
                        <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-center justify-between gap-2 text-[10px] font-sans">
                          <span className="truncate max-w-[100px] font-semibold text-slate-600" title={f.nome}>
                            {f.nome}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeAttachedFile(idx)}
                            className="p-1 hover:bg-red-50 rounded-md text-slate-400 hover:text-red-600 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Confirm Buttons */}
                <div className="flex gap-2 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="flex-1 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                  >
                    CANCELAR
                  </button>
                  <button
                    type="submit"
                    disabled={!formDescription.trim()}
                    className="flex-1 py-2 bg-pm-navy hover:bg-pm-navy/90 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow-sm border border-pm-gold/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    id="btn-save-register"
                  >
                    <FileCheck2 className="w-4 h-4" /> SALVAR REGISTRO
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CONFIRM LOGOUT MODAL --- */}
      <AnimatePresence>
        {isLogoutModalOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50" id="logout-confirm-modal">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-center"
            >
              <div className="p-3 bg-red-50 text-red-600 rounded-full w-fit mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-slate-900 font-display">Confirmar Saída</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-sans mt-1.5">
                Você deseja realmente sair da aplicação ALTERA e retornar à tela de login? Seu progresso atual do turno ativo é salvo de forma local e automática.
              </p>

              <div className="grid grid-cols-2 gap-2 mt-6">
                <button
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-lg transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmLogout}
                  className="py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-all"
                  id="btn-logout-confirm"
                >
                  Confirmar Saída
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- INTERACTIVE MEDIA PREVIEW MODAL --- */}
      <AnimatePresence>
        {previewFiles && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto" id="media-preview-modal">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl relative text-white"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-400" />
                  <span className="text-xs font-semibold font-mono text-slate-300">
                    Arquivo ({activePreviewIdx + 1} de {previewFiles.length}): {previewFiles[activePreviewIdx].nome}
                  </span>
                </div>
                <button
                  onClick={() => setPreviewFiles(null)}
                  className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Slider content */}
              <div className="flex flex-col items-center justify-center min-h-[300px] max-h-[500px] overflow-hidden bg-slate-950 rounded-2xl relative p-4 border border-slate-850">
                {previewFiles[activePreviewIdx].tipo.startsWith("image/") ? (
                  <img
                    src={previewFiles[activePreviewIdx].conteudo}
                    alt={previewFiles[activePreviewIdx].nome}
                    className="max-h-[350px] object-contain roundedReferrer roundedReferrer-no"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center p-6 max-w-sm">
                    <FileText className="w-16 h-16 text-slate-600 mx-auto mb-3 animate-pulse" />
                    <span className="block text-xs font-bold text-slate-300 truncate">
                      {previewFiles[activePreviewIdx].nome}
                    </span>
                    <span className="block text-[10px] text-slate-500 font-mono mt-1">
                      Tipo: {previewFiles[activePreviewIdx].tipo}
                    </span>
                    <div className="bg-slate-900/60 p-3 rounded-lg text-[10px] text-blue-400 border border-blue-900/20 mt-4 leading-relaxed font-sans">
                      Este é um documento PDF anexado ao relatório operacional. Baixe o relatório em formato HTML/PDF para ler as páginas completas ou imprimi-lo.
                    </div>
                  </div>
                )}

                {/* Left navigation arrow */}
                {previewFiles.length > 1 && (
                  <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none">
                    <button
                      onClick={() => setActivePreviewIdx((prev) => (prev === 0 ? previewFiles.length - 1 : prev - 1))}
                      className="p-2 bg-slate-900/80 hover:bg-slate-800 text-white rounded-full transition-all pointer-events-auto border border-slate-700 shadow-lg"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setActivePreviewIdx((prev) => (prev === previewFiles.length - 1 ? 0 : prev + 1))}
                      className="p-2 bg-slate-900/80 hover:bg-slate-800 text-white rounded-full transition-all pointer-events-auto border border-slate-700 shadow-lg"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom list indicators */}
              {previewFiles.length > 1 && (
                <div className="flex justify-center gap-1.5 mt-4">
                  {previewFiles.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setActivePreviewIdx(i)}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        activePreviewIdx === i ? "bg-blue-500 w-5" : "bg-slate-700 hover:bg-slate-600"
                      }`}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
