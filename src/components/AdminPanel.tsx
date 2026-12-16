import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Check,
  Copy,
  LogOut,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  UserX,
} from 'lucide-react';
import { ALL_INDIVIDUAL_RESOURCE_OPTIONS, CONFIG } from '../config';
import {
  dateStrToEndOfDayTs,
  db,
  emailToDocId,
  handleFirestoreError,
  isDateNotExpiredAR,
  OperationType,
} from '../firebase';
import {
  PackTier,
  RecursoDoc,
  ResourcePackTier,
  UsuarioDoc,
} from '../types/app';

interface AdminPanelProps {
  adminEmail: string;
  adminUid: string;
  onSignOut: () => void;
  onBackToShowcase: () => void;
}

const MAX_DOC_BYTES = 700 * 1024; // 700 KB límite estricto por documento Firestore

function getUtf8ByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

async function convertImageFileToWebP(file: File): Promise<{
  dataUrl: string;
  bytes: number;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo procesar la imagen en el navegador.');
    ctx.drawImage(img, 0, 0);

    const dataUrl = canvas.toDataURL('image/webp', 0.85);
    if (!dataUrl.startsWith('data:image/webp;base64,')) {
      throw new Error('Tu navegador no pudo convertir la imagen a WebP.');
    }

    const bytes = getUtf8ByteLength(dataUrl);
    return { dataUrl, bytes };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  adminEmail,
  adminUid,
  onSignOut,
  onBackToShowcase,
}) => {
  const [users, setUsers] = useState<UsuarioDoc[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [resources, setResources] = useState<RecursoDoc[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);

  const [copiedMsg, setCopiedMsg] = useState('');
  const [copiedFallbackList, setCopiedFallbackList] = useState('');

  // Alta de usuario
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'socio' | 'consultante'>('socio');
  const [newPack, setNewPack] = useState<PackTier>('basico');
  const [newIndividuales, setNewIndividuales] = useState<string[]>([]);
  const [newMatricula, setNewMatricula] = useState('');
  const [newMatriculaVerificada, setNewMatriculaVerificada] = useState(false);
  const [newPagadoHasta, setNewPagadoHasta] = useState('');
  const [newSocioEmail, setNewSocioEmail] = useState('');
  const [userFormMsg, setUserFormMsg] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  // Edición rápida de fecha pagadoHasta o pack en la tabla
  const [dateDrafts, setDateDrafts] = useState<Record<string, string>>({});
  const [packDrafts, setPackDrafts] = useState<Record<string, PackTier>>({});
  const [tableStatusMsg, setTableStatusMsg] = useState('');

  // Carga de recurso WebP (< 700 KB)
  const [resTitle, setResTitle] = useState('');
  const [resPack, setResPack] = useState<ResourcePackTier>('basico');
  const [resIndividual, setResIndividual] = useState(true);
  const [resWebpDataUrl, setResWebpDataUrl] = useState('');
  const [resWebpBytes, setResWebpBytes] = useState<number | null>(null);
  const [resFileMsg, setResFileMsg] = useState('');
  const [resFileError, setResFileError] = useState('');
  const [savingResource, setSavingResource] = useState(false);
  const [confirmDeleteResId, setConfirmDeleteResId] = useState<string | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const q = query(
        collection(db, 'usuarios'),
        orderBy('pagadoHasta', 'asc'),
        limit(200)
      );
      const snap = await getDocs(q);
      const loaded: UsuarioDoc[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<UsuarioDoc, 'id'>),
      }));

      // Ordenar por fecha de vencimiento más próxima (con fecha primero, sin fecha al final)
      loaded.sort((a, b) => {
        if (a.pagadoHasta && b.pagadoHasta) {
          return a.pagadoHasta.localeCompare(b.pagadoHasta);
        }
        if (a.pagadoHasta) return -1;
        if (b.pagadoHasta) return 1;
        return a.correo.localeCompare(b.correo);
      });

      setUsers(loaded);
      const nextDates: Record<string, string> = {};
      const nextPacks: Record<string, PackTier> = {};
      loaded.forEach((u) => {
        nextDates[u.id] = u.pagadoHasta || '';
        nextPacks[u.id] = u.pack;
      });
      setDateDrafts(nextDates);
      setPackDrafts(nextPacks);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'usuarios');
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadResources = async () => {
    setLoadingResources(true);
    try {
      const q = query(collection(db, 'recursos'), limit(200));
      const snap = await getDocs(q);
      const list = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RecursoDoc, 'id'>),
        }))
        .sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
      setResources(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'recursos');
    } finally {
      setLoadingResources(false);
    }
  };

  useEffect(() => {
    loadUsers();
    loadResources();
  }, []);

  const acceptedNoticesEmails = useMemo(
    () =>
      users
        .filter((u) => u.aceptaAvisos === 'si')
        .map((u) => u.correo)
        .filter(Boolean),
    [users]
  );

  const individualResourceOptions = useMemo(() => {
    const map = new Map<string, { id: string; title: string }>();
    ALL_INDIVIDUAL_RESOURCE_OPTIONS.forEach((opt) => {
      map.set(opt.title.toLowerCase(), { id: opt.id, title: opt.title });
    });
    resources.forEach((r) => {
      if (r.recursoIndividual !== false && r.titulo) {
        const key = r.titulo.toLowerCase();
        if (!map.has(key)) {
          map.set(key, { id: `fs-${r.id}`, title: r.titulo });
        }
      }
    });
    return Array.from(map.values());
  }, [resources]);

  const handleCopyNoticeEmails = async () => {
    setCopiedFallbackList('');
    if (acceptedNoticesEmails.length === 0) {
      setCopiedMsg('Todavía no hay usuarios que hayan aceptado recibir avisos.');
      return;
    }

    const joined = acceptedNoticesEmails.join(', ');
    try {
      await navigator.clipboard.writeText(joined);
      setCopiedMsg(
        `Se copiaron ${acceptedNoticesEmails.length} correos de quienes aceptaron avisos.`
      );
    } catch {
      setCopiedMsg(
        `Copiá manualmente los ${acceptedNoticesEmails.length} correos de la caja de abajo:`
      );
      setCopiedFallbackList(joined);
    }
  };

  const toggleNewIndividual = (title: string) => {
    setNewIndividuales((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setUserFormMsg('Ingresá un correo de Google válido.');
      return;
    }
    if (cleanEmail === CONFIG.ADMIN_EMAIL.toLowerCase()) {
      setUserFormMsg('El correo de administración ya tiene acceso permanente.');
      return;
    }

    if (newRole === 'socio' && !newPagadoHasta) {
      setUserFormMsg(
        'Cargá la fecha de pagado hasta para habilitar el acceso del socio.'
      );
      return;
    }

    let socioEmailClean = '';
    let socioDocIdClean = '';
    if (newRole === 'consultante') {
      socioEmailClean = newSocioEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(socioEmailClean)) {
        setUserFormMsg('Ingresá el correo válido del socio que lo invitó.');
        return;
      }
      socioDocIdClean = emailToDocId(socioEmailClean);
    }

    setSavingUser(true);
    setUserFormMsg('');
    const docId = emailToDocId(cleanEmail);
    const path = `usuarios/${docId}`;

    const pagadoHastaStr = newRole === 'socio' ? newPagadoHasta : '';
    const pagadoHastaTs =
      newRole === 'socio' ? dateStrToEndOfDayTs(newPagadoHasta) : null;

    try {
      const targetRef = doc(db, 'usuarios', docId);
      const existingSnap = await getDoc(targetRef);

      if (existingSnap.exists()) {
        await updateDoc(targetRef, {
          rol: newRole,
          pack: newRole === 'socio' ? newPack : 'ninguno',
          recursosIndividuales: newRole === 'socio' ? newIndividuales : [],
          matricula: newRole === 'socio' ? newMatricula.trim() : '',
          matriculaVerificada:
            newRole === 'socio' ? newMatriculaVerificada : false,
          pagadoHasta: pagadoHastaStr,
          pagadoHastaTs,
          estado: 'activo',
          socioEmail: socioEmailClean,
          socioDocId: socioDocIdClean,
          actualizadoEn: serverTimestamp(),
        });
        setUserFormMsg(`Usuario ${cleanEmail} actualizado y activado.`);
      } else {
        await setDoc(targetRef, {
          correo: cleanEmail,
          rol: newRole,
          pack: newRole === 'socio' ? newPack : 'ninguno',
          recursosIndividuales: newRole === 'socio' ? newIndividuales : [],
          matricula: newRole === 'socio' ? newMatricula.trim() : '',
          matriculaVerificada:
            newRole === 'socio' ? newMatriculaVerificada : false,
          pagadoHasta: pagadoHastaStr,
          pagadoHastaTs,
          estado: 'activo',
          aceptaAvisos: 'pendiente',
          aceptaAvisosFecha: null,
          aceptoAvisoLegal: false,
          aceptoAvisoLegalFecha: null,
          socioEmail: socioEmailClean,
          socioDocId: socioDocIdClean,
          infografiasElegidas: [],
          periodoSeleccion: '',
          creadoEn: serverTimestamp(),
          actualizadoEn: serverTimestamp(),
        });
        setUserFormMsg(`Usuario ${cleanEmail} dado de alta correctamente.`);
      }

      setNewEmail('');
      setNewMatricula('');
      setNewMatriculaVerificada(false);
      setNewIndividuales([]);
      setNewSocioEmail('');
      await loadUsers();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleMatriculaVerificada = async (u: UsuarioDoc) => {
    const path = `usuarios/${u.id}`;
    try {
      await updateDoc(doc(db, 'usuarios', u.id), {
        matriculaVerificada: !u.matriculaVerificada,
        actualizadoEn: serverTimestamp(),
      });
      setTableStatusMsg(
        `Matrícula de ${u.correo} marcada como ${
          !u.matriculaVerificada ? 'verificada' : 'pendiente'
        }.`
      );
      await loadUsers();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleSavePagadoHasta = async (u: UsuarioDoc) => {
    const nextDate = (dateDrafts[u.id] || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      setTableStatusMsg('Elegí una fecha válida en formato AAAA-MM-DD.');
      return;
    }
    const nextTs = dateStrToEndOfDayTs(nextDate);
    if (!nextTs) return;

    const path = `usuarios/${u.id}`;
    try {
      await updateDoc(doc(db, 'usuarios', u.id), {
        pagadoHasta: nextDate,
        pagadoHastaTs: nextTs,
        actualizadoEn: serverTimestamp(),
      });
      setTableStatusMsg(
        `Fecha de vencimiento de ${u.correo} actualizada al ${nextDate}.`
      );
      await loadUsers();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleSavePackChange = async (u: UsuarioDoc) => {
    const nextPack = packDrafts[u.id] || u.pack;
    const path = `usuarios/${u.id}`;
    try {
      await updateDoc(doc(db, 'usuarios', u.id), {
        pack: nextPack,
        actualizadoEn: serverTimestamp(),
      });
      setTableStatusMsg(`Pack de ${u.correo} actualizado.`);
      await loadUsers();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleToggleUserStatus = async (u: UsuarioDoc) => {
    const nextStatus = u.estado === 'activo' ? 'baja' : 'activo';
    const path = `usuarios/${u.id}`;
    try {
      await updateDoc(doc(db, 'usuarios', u.id), {
        estado: nextStatus,
        actualizadoEn: serverTimestamp(),
      });
      setTableStatusMsg(
        `${u.correo}: estado actualizado a ${
          nextStatus === 'activo' ? 'activo' : 'baja'
        }.`
      );
      await loadUsers();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setResFileError('');
    setResFileMsg('');
    setResWebpDataUrl('');
    setResWebpBytes(null);
    if (!file) return;

    if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
      setResFileError(
        'Solo se aceptan archivos PNG o JPG. Convertimos a WebP automáticamente en tu navegador.'
      );
      return;
    }

    try {
      const { dataUrl, bytes } = await convertImageFileToWebP(file);
      const kb = Math.round(bytes / 1024);
      setResWebpBytes(bytes);

      if (bytes > MAX_DOC_BYTES) {
        setResFileError(
          `El archivo convertido a WebP pesa ${kb} KB y supera el límite de 700 KB. Archivo rechazado: achicá la imagen antes de volver a subirla.`
        );
        return;
      }

      setResWebpDataUrl(dataUrl);
      setResFileMsg(`Imagen convertida a WebP (${kb} KB). Lista para guardar.`);
    } catch (err) {
      setResFileError(
        err instanceof Error ? err.message : 'Error al convertir la imagen.'
      );
    }
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = resTitle.trim();

    if (!cleanTitle) {
      setResFileError('Completá el título del recurso.');
      return;
    }
    if (!resWebpDataUrl || !resWebpBytes || resWebpBytes > MAX_DOC_BYTES) {
      setResFileError(
        'Cargá una imagen PNG o JPG válida cuyo WebP pese menos de 700 KB.'
      );
      return;
    }

    const isIndividual = resPack === 'ninguno' ? true : resIndividual;
    setSavingResource(true);
    setResFileError('');
    const slug = cleanTitle
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60);
    const recursoId = `${slug || 'recurso'}-${Date.now()}`;
    const path = `recursos/${recursoId}`;

    try {
      await setDoc(doc(db, 'recursos', recursoId), {
        titulo: cleanTitle,
        pack: resPack,
        recursoIndividual: isIndividual,
        imagenBase64: resWebpDataUrl,
        tamanoBytes: resWebpBytes,
        creadoPor: adminUid,
        creadoEn: serverTimestamp(),
        actualizadoEn: serverTimestamp(),
      });

      setResTitle('');
      setResPack('basico');
      setResIndividual(true);
      setResWebpDataUrl('');
      setResWebpBytes(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setResFileMsg(`Recurso "${cleanTitle}" guardado en Firestore.`);
      await loadResources();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSavingResource(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    const path = `recursos/${id}`;
    try {
      await deleteDoc(doc(db, 'recursos', id));
      setConfirmDeleteResId(null);
      await loadResources();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Cabecera Administración */}
      <section className="rounded-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[17px] font-bold text-[#932741]">
              Panel de administración · {adminEmail}
            </p>
            <h1 className="mt-1 font-display text-[28px] font-bold text-[#1F4036] sm:text-[34px]">
              Gestión manual de usuarios y recursos
            </h1>
            <p className="mt-2 text-[17px] text-[#4A5A4E]">
              Los precios y textos de los packs se mantienen en la configuración
              de la microapp.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onBackToShowcase}
              className="min-h-[48px] rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
            >
              Ver vitrina pública
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#932741] px-5 py-2 text-[17px] font-bold text-white hover:bg-[#B4500F]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </section>

      <div className="mt-8 space-y-10">
        {/* 1. Tabla de usuarios ordenada por vencimiento más próximo */}
        <section className="rounded-2xl border border-[#1F4036]/25 bg-[#F8F4E4] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-[26px] font-bold text-[#1F4036]">
                Usuarios registrados ({users.length})
              </h2>
              <p className="mt-1 text-[17px] text-[#4A5A4E]">
                Ordenados por la fecha de vencimiento más próxima.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyNoticeEmails}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#1F4036] px-5 py-2.5 text-[17px] font-bold text-[#F8F4E4] hover:bg-[#1A2B26]"
            >
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Copiar correos ({acceptedNoticesEmails.length})</span>
            </button>
          </div>

          {copiedMsg && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-[#1F4036]/30 bg-[#E6E8C8] px-4 py-3 text-[17px] font-bold text-[#1A2B26]"
            >
              {copiedMsg}
              {copiedFallbackList && (
                <textarea
                  readOnly
                  rows={2}
                  value={copiedFallbackList}
                  className="mt-2 w-full rounded border border-[#1F4036]/30 bg-[#F8F4E4] p-2 font-normal text-[#1A2B26]"
                />
              )}
            </div>
          )}

          {tableStatusMsg && (
            <p
              role="status"
              className="mt-4 rounded-xl border border-[#1F4036]/30 bg-[#FBE9C0] px-4 py-3 text-[17px] font-bold text-[#1A2B26]"
            >
              {tableStatusMsg}
            </p>
          )}

          <div className="mt-6 overflow-x-auto rounded-xl border border-[#1F4036]/25">
            <table className="w-full border-collapse text-left text-[16px]">
              <thead className="bg-[#1F4036] text-[#F8F4E4]">
                <tr>
                  <th className="px-3.5 py-3 font-bold">Correo y rol</th>
                  <th className="px-3.5 py-3 font-bold">Pack / Individuales</th>
                  <th className="px-3.5 py-3 font-bold">Matrícula</th>
                  <th className="px-3.5 py-3 font-bold">Pagado hasta</th>
                  <th className="px-3.5 py-3 font-bold">Estado</th>
                  <th className="px-3.5 py-3 font-bold">Acepta avisos</th>
                  <th className="px-3.5 py-3 font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F4036]/15 bg-[#F8F4E4]">
                {loadingUsers ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center">
                      Cargando usuarios...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-6 text-center text-[#4A5A4E]"
                    >
                      Todavía no hay usuarios cargados. Usá el formulario de
                      abajo para dar de alta al primer socio.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const expired =
                      u.rol === 'socio' && !isDateNotExpiredAR(u.pagadoHasta);
                    return (
                      <tr key={u.id} className="align-top">
                        <td className="px-3.5 py-3.5">
                          <p className="font-bold text-[#1A2B26]">{u.correo}</p>
                          <p className="text-[15px] text-[#4A5A4E]">
                            {u.rol === 'socio'
                              ? 'Socio profesional'
                              : `Consultante de ${u.socioEmail || '—'}`}
                          </p>
                        </td>

                        <td className="px-3.5 py-3.5">
                          {u.rol === 'socio' ? (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <select
                                  aria-label={`Pack de ${u.correo}`}
                                  value={packDrafts[u.id] || u.pack}
                                  onChange={(e) =>
                                    setPackDrafts((prev) => ({
                                      ...prev,
                                      [u.id]: e.target.value as PackTier,
                                    }))
                                  }
                                  className="min-h-[40px] rounded border border-[#1F4036]/35 bg-[#F8F4E4] px-2 py-1 text-[15px]"
                                >
                                  <option value="ninguno">Ninguno</option>
                                  <option value="basico">Pack Básico</option>
                                  <option value="educativo">
                                    Pack Educativo
                                  </option>
                                  <option value="integral">
                                    Pack Integral
                                  </option>
                                </select>
                                {packDrafts[u.id] &&
                                  packDrafts[u.id] !== u.pack && (
                                    <button
                                      type="button"
                                      onClick={() => handleSavePackChange(u)}
                                      className="min-h-[40px] rounded bg-[#5F6B31] px-2.5 text-[14px] font-bold text-white"
                                    >
                                      Guardar
                                    </button>
                                  )}
                              </div>
                              {(u.recursosIndividuales || []).length > 0 && (
                                <p className="text-[14px] text-[#4A5A4E]">
                                  Individuales: {u.recursosIndividuales.length}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-[15px] text-[#4A5A4E]">
                              Hereda del socio
                            </span>
                          )}
                        </td>

                        <td className="px-3.5 py-3.5">
                          {u.rol === 'socio' ? (
                            <div className="space-y-1.5">
                              <p className="font-bold text-[#1A2B26]">
                                {u.matricula || 'Sin matrícula'}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleMatriculaVerificada(u)
                                }
                                className={`inline-flex min-h-[40px] items-center gap-1 rounded px-2.5 py-1 text-[14px] font-bold ${
                                  u.matriculaVerificada
                                    ? 'bg-[#E6E8C8] text-[#1F4036]'
                                    : 'border border-[#932741] bg-[#FBE9C0] text-[#932741]'
                                }`}
                              >
                                <Check
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  {u.matriculaVerificada
                                    ? 'Verificada'
                                    : 'Marcar verificada'}
                                </span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[#4A5A4E]">—</span>
                          )}
                        </td>

                        <td className="px-3.5 py-3.5">
                          {u.rol === 'socio' ? (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <input
                                  type="date"
                                  aria-label={`Pagado hasta de ${u.correo}`}
                                  value={dateDrafts[u.id] || ''}
                                  onChange={(e) =>
                                    setDateDrafts((prev) => ({
                                      ...prev,
                                      [u.id]: e.target.value,
                                    }))
                                  }
                                  className="min-h-[40px] rounded border border-[#1F4036]/35 bg-[#F8F4E4] px-2 py-1 text-[15px] tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSavePagadoHasta(u)}
                                  className="min-h-[40px] rounded bg-[#1F4036] px-3 py-1 text-[14px] font-bold text-[#F8F4E4]"
                                >
                                  Guardar
                                </button>
                              </div>
                              {expired && (
                                <p className="text-[14px] font-bold text-[#B3261E]">
                                  Vencida
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-[15px] text-[#4A5A4E]">
                              Según socio
                            </span>
                          )}
                        </td>

                        <td className="px-3.5 py-3.5">
                          <span
                            className={`inline-block rounded px-2.5 py-1 text-[15px] font-bold ${
                              u.estado === 'activo'
                                ? 'bg-[#E6E8C8] text-[#1F4036]'
                                : 'bg-[#FBE9C0] text-[#B3261E]'
                            }`}
                          >
                            {u.estado === 'activo' ? 'Activo' : 'Baja'}
                          </span>
                        </td>

                        <td className="px-3.5 py-3.5">
                          <span className="font-bold text-[#1A2B26]">
                            {u.aceptaAvisos === 'si'
                              ? 'Sí'
                              : u.aceptaAvisos === 'no'
                              ? 'No'
                              : 'Pendiente'}
                          </span>
                        </td>

                        <td className="px-3.5 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[15px] font-bold ${
                              u.estado === 'activo'
                                ? 'border-[#B3261E] bg-[#F8F4E4] text-[#B3261E] hover:bg-[#FBE9C0]'
                                : 'border-[#5F6B31] bg-[#5F6B31] text-white hover:bg-[#1F4036]'
                            }`}
                          >
                            {u.estado === 'activo' ? (
                              <>
                                <UserX
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Dar de baja</span>
                              </>
                            ) : (
                              <>
                                <UserCheck
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Reactivar</span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Formulario para dar de alta usuario */}
        <section className="rounded-2xl border border-[#1F4036]/25 bg-[#E6E8C8]/55 p-6 sm:p-8">
          <h2 className="font-display text-[26px] font-bold text-[#1F4036]">
            Dar de alta usuario
          </h2>
          <p className="mt-1 text-[17px] text-[#4A5A4E]">
            Habilitá manualmente a un profesional después de verificar su
            matrícula y transferencia bancaria, o cargá un consultante.
          </p>

          <form onSubmit={handleCreateUser} className="mt-6 space-y-5">
            {userFormMsg && (
              <p
                role="status"
                className="rounded-lg border border-[#1F4036] bg-[#FBE9C0] px-4 py-3 text-[17px] font-bold text-[#1A2B26]"
              >
                {userFormMsg}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-user-email"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Correo de Google
                </label>
                <input
                  id="admin-user-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="profesional@gmail.com"
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-user-role"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Rol
                </label>
                <select
                  id="admin-user-role"
                  value={newRole}
                  onChange={(e) =>
                    setNewRole(e.target.value as 'socio' | 'consultante')
                  }
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                >
                  <option value="socio">Socio (profesional)</option>
                  <option value="consultante">Consultante</option>
                </select>
              </div>
            </div>

            {newRole === 'socio' ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="admin-user-pack"
                      className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                    >
                      Pack
                    </label>
                    <select
                      id="admin-user-pack"
                      value={newPack}
                      onChange={(e) => setNewPack(e.target.value as PackTier)}
                      className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                    >
                      <option value="basico">Pack Básico</option>
                      <option value="educativo">Pack Educativo</option>
                      <option value="integral">Pack Integral</option>
                      <option value="ninguno">
                        Ninguno (solo individuales)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-user-matricula"
                      className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                    >
                      Matrícula profesional
                    </label>
                    <input
                      id="admin-user-matricula"
                      type="text"
                      value={newMatricula}
                      onChange={(e) => setNewMatricula(e.target.value)}
                      placeholder="Ej. N.º 12345"
                      className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-user-pagado"
                      className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                    >
                      Pagado hasta
                    </label>
                    <input
                      id="admin-user-pagado"
                      type="date"
                      required
                      value={newPagadoHasta}
                      onChange={(e) => setNewPagadoHasta(e.target.value)}
                      className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                    />
                  </div>
                </div>

                <label className="flex min-h-[48px] cursor-pointer items-center gap-3 text-[17px] font-bold text-[#1A2B26]">
                  <input
                    type="checkbox"
                    checked={newMatriculaVerificada}
                    onChange={(e) =>
                      setNewMatriculaVerificada(e.target.checked)
                    }
                    className="h-5 w-5 shrink-0 accent-[#1F4036]"
                  />
                  <span>Matrícula verificada manualmente</span>
                </label>

                <details className="rounded-xl border border-[#1F4036]/25 bg-[#F8F4E4] p-4">
                  <summary className="cursor-pointer text-[17px] font-bold text-[#1F4036]">
                    Recursos individuales contratados (opcional ·{' '}
                    {newIndividuales.length} elegidos)
                  </summary>
                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {individualResourceOptions.map((opt) => (
                      <label
                        key={opt.id}
                        className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded px-2 py-1 text-[16px] hover:bg-[#E6E8C8]/50"
                      >
                        <input
                          type="checkbox"
                          checked={newIndividuales.includes(opt.title)}
                          onChange={() => toggleNewIndividual(opt.title)}
                          className="h-5 w-5 shrink-0 accent-[#1F4036]"
                        />
                        <span>{opt.title}</span>
                      </label>
                    ))}
                  </div>
                </details>
              </>
            ) : (
              <div>
                <label
                  htmlFor="admin-user-socio-email"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Correo del socio que lo invitó
                </label>
                <input
                  id="admin-user-socio-email"
                  type="email"
                  required
                  value={newSocioEmail}
                  onChange={(e) => setNewSocioEmail(e.target.value)}
                  placeholder="socio@gmail.com"
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={savingUser}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#B4500F] px-7 py-2.5 text-[17px] font-bold text-white hover:bg-[#932741] disabled:opacity-60"
            >
              <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{savingUser ? 'Guardando...' : 'Dar de alta usuario'}</span>
            </button>
          </form>
        </section>

        {/* 3. Carga de recursos nuevos (PNG/JPG -> WebP < 700 KB en Firestore) */}
        <section className="rounded-2xl border border-[#1F4036]/25 bg-[#F8F4E4] p-6 sm:p-8">
          <h2 className="font-display text-[26px] font-bold text-[#1F4036]">
            Cargar recurso nuevo
          </h2>
          <p className="mt-1 text-[17px] text-[#4A5A4E]">
            Acepta PNG o JPG, lo convierte a WebP en el navegador, muestra el
            peso y rechaza archivos que superen los 700 KB.
          </p>

          <form onSubmit={handleCreateResource} className="mt-6 space-y-5">
            {resFileError && (
              <p
                role="alert"
                className="rounded-lg border-2 border-[#B3261E] bg-[#F8F4E4] px-4 py-3 text-[17px] font-bold text-[#B3261E]"
              >
                {resFileError}
              </p>
            )}

            {resFileMsg && (
              <p
                role="status"
                className="rounded-lg border border-[#5F6B31] bg-[#E6E8C8] px-4 py-3 text-[17px] font-bold text-[#1F4036]"
              >
                {resFileMsg}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="res-title"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Título del recurso
                </label>
                <input
                  id="res-title"
                  type="text"
                  list="official-resource-titles"
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Ej. Plato Harvard"
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                />
                <datalist id="official-resource-titles">
                  {ALL_INDIVIDUAL_RESOURCE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.title} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="res-pack"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Se ofrece en
                </label>
                <select
                  id="res-pack"
                  value={resPack}
                  onChange={(e) => {
                    const nextPack = e.target.value as ResourcePackTier;
                    setResPack(nextPack);
                    if (nextPack === 'ninguno') {
                      setResIndividual(true);
                    }
                  }}
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                >
                  <option value="basico">Pack Básico</option>
                  <option value="educativo">Pack Educativo</option>
                  <option value="integral">Pack Integral</option>
                  <option value="ninguno">Solo recurso individual</option>
                </select>
              </div>
            </div>

            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 text-[17px] font-bold text-[#1A2B26]">
              <input
                type="checkbox"
                checked={resPack === 'ninguno' ? true : resIndividual}
                disabled={resPack === 'ninguno'}
                onChange={(e) => setResIndividual(e.target.checked)}
                className="h-5 w-5 shrink-0 accent-[#1F4036]"
              />
              <span>
                También como recurso individual
                {resPack === 'ninguno'
                  ? ' (fijo cuando se elige Solo recurso individual)'
                  : ''}
              </span>
            </label>

            <div>
              <label
                htmlFor="res-file"
                className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
              >
                Archivo PNG o JPG (máximo 700 KB en WebP)
              </label>
              <input
                ref={fileInputRef}
                id="res-file"
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFileChange}
                className="block w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2.5 text-[17px] text-[#1A2B26]"
              />
              {resWebpBytes !== null && (
                <p className="mt-2 text-[16px] font-bold text-[#4A5A4E]">
                  Peso WebP generado: {Math.round(resWebpBytes / 1024)} KB (límite:
                  700 KB)
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={savingResource || !resWebpDataUrl}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#5F6B31] px-7 py-2.5 text-[17px] font-bold text-white hover:bg-[#1F4036] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Upload className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {savingResource ? 'Guardando recurso...' : 'Guardar recurso'}
              </span>
            </button>
          </form>

          {/* Biblioteca cargada */}
          <div className="mt-8 border-t border-[#1F4036]/15 pt-6">
            <h3 className="font-display text-[22px] font-bold text-[#1F4036]">
              Recursos cargados en Firestore ({resources.length})
            </h3>
            {loadingResources ? (
              <p className="mt-3 text-[17px] text-[#4A5A4E]">
                Cargando recursos...
              </p>
            ) : resources.length === 0 ? (
              <p className="mt-3 text-[17px] text-[#4A5A4E]">
                Todavía no cargaste recursos digitales en la base de datos.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#1F4036]/15 rounded-xl border border-[#1F4036]/20">
                {resources.map((r) => {
                  const packLabel =
                    r.pack === 'ninguno'
                      ? 'Solo recurso individual'
                      : r.pack === 'basico'
                      ? 'Pack Básico'
                      : r.pack === 'educativo'
                      ? 'Pack Educativo'
                      : 'Pack Integral';
                  return (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <p className="text-[17px] font-bold text-[#1A2B26]">
                        {r.titulo}
                      </p>
                      <p className="text-[15px] text-[#4A5A4E]">
                        Se ofrece en: {packLabel} · También como recurso
                        individual:{' '}
                        {r.recursoIndividual === false ? 'No' : 'Sí'} ·{' '}
                        {Math.round((r.tamanoBytes || 0) / 1024)} KB
                      </p>
                    </div>

                    {confirmDeleteResId === r.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteResource(r.id)}
                          className="min-h-[44px] rounded bg-[#B3261E] px-3.5 py-1.5 text-[15px] font-bold text-white"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteResId(null)}
                          className="min-h-[44px] rounded border border-[#1F4036]/35 bg-[#F8F4E4] px-3.5 py-1.5 text-[15px] font-bold text-[#1A2B26]"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteResId(r.id)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[#B3261E] bg-[#F8F4E4] px-3.5 py-1.5 text-[15px] font-bold text-[#B3261E] hover:bg-[#FBE9C0]"
                      >
                        <Trash2
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Eliminar</span>
                      </button>
                    )}
                  </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};
