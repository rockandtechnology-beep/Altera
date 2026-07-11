import { Usuario, Lancamento, Aviso, RegistroEstatistica, CategoriaType } from "../types";
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Default Initial Seeding Data
const INITIAL_USERS: Usuario[] = [
  {
    matricula: "127037021",
    apelido: "2º SGT PM Benites",
    contato: "99114-4918",
    senha: "*Woe5umc3",
    perfil: "Gestor",
  },
  {
    matricula: "123456789",
    apelido: "CB PM Ferreira",
    contato: "99222-3333",
    senha: "123456",
    perfil: "Padrão",
  },
];

const INITIAL_LANCAMENTOS: Lancamento[] = [
  {
    id: "l1",
    data: "2026-06-30",
    horario: "23:23",
    militarMatricula: "127037021",
    militarApelido: "2º SGT PM Benites",
    categoria: "Alt. c/ Efetivo",
    descricao: "3° sgt r. dias pegou atestado. passou mal durante o serviço.",
    arquivos: [],
    criadoEm: "2026-06-30T23:23:00.000Z",
  },
  {
    id: "l2",
    data: "2026-06-30",
    horario: "23:15",
    militarMatricula: "127037021",
    militarApelido: "2º SGT PM Benites",
    categoria: "Alt. c/ Equipamento/VTR",
    descricao: "prefixo 10-2709 está baixando água.",
    arquivos: [],
    criadoEm: "2026-06-30T23:15:00.000Z",
  },
  {
    id: "l3",
    data: "2026-06-30",
    horario: "23:17",
    militarMatricula: "127037021",
    militarApelido: "2º SGT PM Benites",
    categoria: "Alt. c/ Equipamento/VTR",
    descricao: "VTR 10-3213 está com óleo baixo.",
    arquivos: [],
    criadoEm: "2026-06-30T23:17:00.000Z",
  },
  {
    id: "l4",
    data: "2026-06-30",
    horario: "23:13",
    militarMatricula: "127037021",
    militarApelido: "2º SGT PM Benites",
    categoria: "Alt. c/ Execução de O.S. ou S.S.",
    descricao: "oeste do rubizinho de Camilo registrada com sucesso.",
    arquivos: [],
    criadoEm: "2026-06-30T23:13:00.000Z",
  },
  {
    id: "l5",
    data: "2026-06-30",
    horario: "23:22",
    militarMatricula: "127037021",
    militarApelido: "2º SGT PM Benites",
    categoria: "Alt. c/ Atendimento de ocorrência",
    descricao: "viatura 10-3158 ficou 4 horas na depac RO 243/2026",
    arquivos: [],
    criadoEm: "2026-06-30T23:22:00.000Z",
  },
  {
    id: "l6",
    data: "2026-07-10",
    horario: "08:30",
    militarMatricula: "127037021",
    militarApelido: "2º SGT PM Benites",
    categoria: "Alt. c/ Força Tática",
    descricao: "Efetivo da Força Tática em patrulhamento preventivo na área central. Sem ocorrências de vulto.",
    arquivos: [],
    criadoEm: "2026-07-10T08:30:00.000Z",
  },
  {
    id: "l7",
    data: "2026-07-10",
    horario: "11:15",
    militarMatricula: "127037021",
    militarApelido: "2º SGT PM Benites",
    categoria: "Alt. c/ Instalações de Pel/Base",
    descricao: "Verificado vazamento de água na torneira da pia da cozinha da base central. Acionada manutenção.",
    arquivos: [],
    criadoEm: "2026-07-10T11:15:00.000Z",
  },
];

const INITIAL_AVISOS: Aviso[] = [
  {
    id: "a1",
    data: "2026-07-09",
    horario: "14:20",
    autorMatricula: "127037021",
    autorApelido: "2º SGT PM Benites",
    texto: "Atenção a todos os Graduados de Dia: redobrar fiscalização no posto de guarda da base sul durante o turno da noite devido a movimentações suspeitas na região.",
    lidoPor: ["127037021"],
    criadoEm: "2026-07-09T14:20:00.000Z",
  },
  {
    id: "a2",
    data: "2026-07-10",
    horario: "09:00",
    autorMatricula: "123456789",
    autorApelido: "CB PM Ferreira",
    texto: "Solicito que todos preencham devidamente o formulário de entrega de viaturas no encerramento de turno. Evitem atrasos.",
    lidoPor: ["123456789"],
    criadoEm: "2026-07-10T09:00:00.000Z",
  },
];

const INITIAL_ESTATISTICAS: RegistroEstatistica[] = [
  { id: "e1", data: "2026-06-30", categoria: "Alt. c/ Efetivo", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 1 },
  { id: "e2", data: "2026-06-30", categoria: "Alt. c/ Equipamento/VTR", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 2 },
  { id: "e3", data: "2026-06-30", categoria: "Alt. c/ Execução de O.S. ou S.S.", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 1 },
  { id: "e4", data: "2026-06-30", categoria: "Alt. c/ Atendimento de ocorrência", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 1 },
  { id: "e5", data: "2026-07-10", categoria: "Alt. c/ Força Tática", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 1 },
  { id: "e6", data: "2026-07-10", categoria: "Alt. c/ Instalações de Pel/Base", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 1 },
  { id: "eh1", data: "2026-05-15", categoria: "Alt. c/ ALI", militarMatricula: "123456789", militarApelido: "CB PM Ferreira", quantidade: 2 },
  { id: "eh2", data: "2026-05-20", categoria: "Alt. c/ Promuse", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 1 },
  { id: "eh3", data: "2026-04-10", categoria: "Alt. c/ Efetivo", militarMatricula: "123456789", militarApelido: "CB PM Ferreira", quantidade: 3 },
  { id: "eh4", data: "2026-04-12", categoria: "Alt. c/ Equipamento/VTR", militarMatricula: "127037021", militarApelido: "2º SGT PM Benites", quantidade: 4 },
];

// DB Change listeners implementation for reactive UI updates across all devices
type DBChangeListener = () => void;
const listeners: Set<DBChangeListener> = new Set();

export const subscribeToDBChanges = (listener: DBChangeListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

function notifyListeners() {
  listeners.forEach((l) => {
    try {
      l();
    } catch (e) {
      console.error("Erro ao notificar listener do DB:", e);
    }
  });
}

let hasInitializedSync = false;

export const initDB = async () => {
  // Always initialize local storage with fallback seeds first for instant load
  if (!localStorage.getItem("db_usuarios")) {
    localStorage.setItem("db_usuarios", JSON.stringify(INITIAL_USERS));
  }
  if (!localStorage.getItem("db_lancamentos")) {
    localStorage.setItem("db_lancamentos", JSON.stringify(INITIAL_LANCAMENTOS));
  }
  if (!localStorage.getItem("db_avisos")) {
    localStorage.setItem("db_avisos", JSON.stringify(INITIAL_AVISOS));
  }
  if (!localStorage.getItem("db_estatisticas")) {
    localStorage.setItem("db_estatisticas", JSON.stringify(INITIAL_ESTATISTICAS));
  }

  if (hasInitializedSync) return;
  hasInitializedSync = true;

  try {
    // 1. Check if Firestore is empty to seed it
    const userSnap = await getDocs(collection(db, "usuarios"));
    if (userSnap.empty) {
      console.log("Firestore is empty. Seeding initial data from memory...");
      
      for (const u of INITIAL_USERS) {
        await setDoc(doc(db, "usuarios", u.matricula), u);
      }
      for (const l of INITIAL_LANCAMENTOS) {
        await setDoc(doc(db, "lancamentos", l.id), l);
      }
      for (const a of INITIAL_AVISOS) {
        await setDoc(doc(db, "avisos", a.id), a);
      }
      for (const e of INITIAL_ESTATISTICAS) {
        await setDoc(doc(db, "estatisticas", e.id), e);
      }
      console.log("Seeding to Cloud Firestore completed successfully!");
    }

    // 2. Set up real-time onSnapshot listeners from Firestore
    onSnapshot(collection(db, "usuarios"), (snapshot) => {
      const users: Usuario[] = [];
      snapshot.forEach((docRef) => {
        users.push(docRef.data() as Usuario);
      });
      if (users.length > 0) {
        localStorage.setItem("db_usuarios", JSON.stringify(users));
        notifyListeners();
      }
    });

    onSnapshot(collection(db, "lancamentos"), (snapshot) => {
      const lancamentos: Lancamento[] = [];
      snapshot.forEach((docRef) => {
        lancamentos.push(docRef.data() as Lancamento);
      });
      localStorage.setItem("db_lancamentos", JSON.stringify(lancamentos));
      notifyListeners();
    });

    onSnapshot(collection(db, "avisos"), (snapshot) => {
      const avisos: Aviso[] = [];
      snapshot.forEach((docRef) => {
        avisos.push(docRef.data() as Aviso);
      });
      localStorage.setItem("db_avisos", JSON.stringify(avisos));
      notifyListeners();
    });

    onSnapshot(collection(db, "estatisticas"), (snapshot) => {
      const estats: RegistroEstatistica[] = [];
      snapshot.forEach((docRef) => {
        estats.push(docRef.data() as RegistroEstatistica);
      });
      localStorage.setItem("db_estatisticas", JSON.stringify(estats));
      notifyListeners();
    });

  } catch (error) {
    console.error("Erro ao configurar sincronização do Firestore:", error);
  }
};

// Database Access Methods
export const getUsuarios = (): Usuario[] => {
  initDB();
  return JSON.parse(localStorage.getItem("db_usuarios") || "[]");
};

export const saveUsuarios = async (usuarios: Usuario[]) => {
  localStorage.setItem("db_usuarios", JSON.stringify(usuarios));
  notifyListeners();

  try {
    const firestoreList = await getDocs(collection(db, "usuarios"));
    const firestoreIds = new Set(firestoreList.docs.map((d) => d.id));
    const newIds = new Set(usuarios.map((u) => u.matricula));

    // Upload added/updated users
    for (const u of usuarios) {
      await setDoc(doc(db, "usuarios", u.matricula), u);
    }
    // Delete removed users
    for (const id of firestoreIds) {
      if (!newIds.has(id)) {
        await deleteDoc(doc(db, "usuarios", id));
      }
    }
  } catch (error) {
    console.error("Erro ao sincronizar usuários:", error);
  }
};

export const getLancamentos = (): Lancamento[] => {
  initDB();
  return JSON.parse(localStorage.getItem("db_lancamentos") || "[]");
};

export const saveLancamentos = async (lancamentos: Lancamento[]) => {
  localStorage.setItem("db_lancamentos", JSON.stringify(lancamentos));
  notifyListeners();

  try {
    const firestoreList = await getDocs(collection(db, "lancamentos"));
    const firestoreIds = new Set(firestoreList.docs.map((d) => d.id));
    const newIds = new Set(lancamentos.map((l) => l.id));

    // Upload added/updated logs
    for (const l of lancamentos) {
      await setDoc(doc(db, "lancamentos", l.id), l);
    }
    // Delete removed logs
    for (const id of firestoreIds) {
      if (!newIds.has(id)) {
        await deleteDoc(doc(db, "lancamentos", id));
      }
    }
  } catch (error) {
    console.error("Erro ao sincronizar lançamentos:", error);
  }
};

export const getAvisos = (): Aviso[] => {
  initDB();
  return JSON.parse(localStorage.getItem("db_avisos") || "[]");
};

export const saveAvisos = async (avisos: Aviso[]) => {
  localStorage.setItem("db_avisos", JSON.stringify(avisos));
  notifyListeners();

  try {
    const firestoreList = await getDocs(collection(db, "avisos"));
    const firestoreIds = new Set(firestoreList.docs.map((d) => d.id));
    const newIds = new Set(avisos.map((a) => a.id));

    // Upload added/updated notices
    for (const a of avisos) {
      await setDoc(doc(db, "avisos", a.id), a);
    }
    // Delete removed notices
    for (const id of firestoreIds) {
      if (!newIds.has(id)) {
        await deleteDoc(doc(db, "avisos", id));
      }
    }
  } catch (error) {
    console.error("Erro ao sincronizar avisos:", error);
  }
};

export const getEstatisticas = (): RegistroEstatistica[] => {
  initDB();
  return JSON.parse(localStorage.getItem("db_estatisticas") || "[]");
};

export const saveEstatisticas = async (estats: RegistroEstatistica[]) => {
  localStorage.setItem("db_estatisticas", JSON.stringify(estats));
  notifyListeners();

  try {
    const firestoreList = await getDocs(collection(db, "estatisticas"));
    const firestoreIds = new Set(firestoreList.docs.map((d) => d.id));
    const newIds = new Set(estats.map((e) => e.id));

    // Upload added/updated stats
    for (const e of estats) {
      await setDoc(doc(db, "estatisticas", e.id), e);
    }
    // Delete removed stats
    for (const id of firestoreIds) {
      if (!newIds.has(id)) {
        await deleteDoc(doc(db, "estatisticas", id));
      }
    }
  } catch (error) {
    console.error("Erro ao sincronizar estatísticas:", error);
  }
};

// Insert a statistic into the persistent statistics ledger
export const registrarEstatisticaHistorica = (
  categoria: CategoriaType,
  militarMatricula: string,
  militarApelido: string,
  data: string,
  diff: number = 1
) => {
  const estats = getEstatisticas();
  
  // Find if an entry for this exact day, category and military already exists
  const idx = estats.findIndex(
    (e) =>
      e.data === data &&
      e.categoria === categoria &&
      e.militarMatricula === militarMatricula
  );

  if (idx >= 0) {
    estats[idx].quantidade = Math.max(0, estats[idx].quantidade + diff);
    if (estats[idx].quantidade === 0) {
      estats.splice(idx, 1);
    }
  } else if (diff > 0) {
    estats.push({
      id: "est_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      data,
      categoria,
      militarMatricula,
      militarApelido,
      quantidade: diff,
    });
  }

  saveEstatisticas(estats);
};

// Wipe only the entries database but keep stats
export const limparTodosLancamentos = () => {
  saveLancamentos([]);
};

// Wipe entries older than 60 days
export const limparLancamentosMaisDe60Dias = () => {
  const lancamentos = getLancamentos();
  const hoje = new Date();
  const limite = new Date(hoje.getTime() - 60 * 24 * 60 * 60 * 1000);
  
  const filtrados = lancamentos.filter((l) => {
    const dataL = new Date(l.data);
    return dataL >= limite;
  });

  saveLancamentos(filtrados);
};

// Wipe persistent statistics ledger separately
export const limparEstatisticasPersistentes = () => {
  saveEstatisticas([]);
};
