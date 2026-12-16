import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ExternalLink,
  LogOut,
  MessageCircle,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react';
import { CONFIG, formatArsPrice } from '../config';
import {
  db,
  emailToDocId,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { RecursoDoc, UsuarioDoc } from '../types/app';
import {
  fetchAllowedResources,
  filterMemberResources,
} from '../utils/resourceFetcher';
import { ProtectedResourceViewer } from './ProtectedResourceViewer';
import { PreviewToolsSection } from './PreviewToolsSection';

interface SocioPanelProps {
  userProfile: UsuarioDoc;
  userUid: string;
  onProfileUpdated: () => Promise<void>;
  onSignOut: () => void;
  onBackToShowcase: () => void;
}

export const SocioPanel: React.FC<SocioPanelProps> = ({
  userProfile,
  userUid,
  onSignOut,
  onBackToShowcase,
}) => {
  const [activeTab, setActiveTab] = useState<
    'recursos' | 'herramientas' | 'consultantes'
  >('recursos');

  const [fetchedResources, setFetchedResources] = useState<RecursoDoc[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);

  // Consultantes invitados por este socio
  const [consultantes, setConsultantes] = useState<UsuarioDoc[]>([]);
  const [loadingConsultantes, setLoadingConsultantes] = useState(false);
  const [newConsultanteEmail, setNewConsultanteEmail] = useState('');
  const [consultanteMsg, setConsultanteMsg] = useState('');
  const [savingConsultante, setSavingConsultante] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingResources(true);
      try {
        const docs = await fetchAllowedResources(
          userProfile.pack,
          userProfile.recursosIndividuales || []
        );
        if (active) {
          setFetchedResources(docs);
        }
      } finally {
        if (active) {
          setLoadingResources(false);
        }
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [userProfile.pack, userProfile.recursosIndividuales]);

  const loadConsultantes = async () => {
    setLoadingConsultantes(true);
    try {
      const q = query(
        collection(db, 'usuarios'),
        where('rol', '==', 'consultante'),
        where('socioEmail', '==', userProfile.correo),
        limit(200)
      );
      const snap = await getDocs(q);
      const list: UsuarioDoc[] = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UsuarioDoc, 'id'>),
        }))
        .sort((a, b) => a.correo.localeCompare(b.correo));
      setConsultantes(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'usuarios');
    } finally {
      setLoadingConsultantes(false);
    }
  };

  useEffect(() => {
    loadConsultantes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile.correo]);

  const { visible: visibleResources, pendingTitles } = useMemo(
    () =>
      filterMemberResources(
        fetchedResources,
        userProfile.pack,
        userProfile.recursosIndividuales || []
      ),
    [fetchedResources, userProfile.pack, userProfile.recursosIndividuales]
  );

  const handleInviteConsultante = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newConsultanteEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setConsultanteMsg('Ingresá un correo electrónico válido de Google.');
      return;
    }
    if (
      cleanEmail === userProfile.correo.toLowerCase() ||
      cleanEmail === CONFIG.ADMIN_EMAIL.toLowerCase()
    ) {
      setConsultanteMsg('Ese correo no puede agregarse como consultante.');
      return;
    }

    setSavingConsultante(true);
    setConsultanteMsg('');
    const targetId = emailToDocId(cleanEmail);
    const existing = consultantes.find((c) => c.id === targetId);
    const path = `usuarios/${targetId}`;

    try {
      if (existing) {
        await updateDoc(doc(db, 'usuarios', targetId), {
          estado: 'activo',
          actualizadoEn: serverTimestamp(),
        });
        setConsultanteMsg(`Se reactivó el acceso para ${cleanEmail}.`);
      } else {
        await setDoc(doc(db, 'usuarios', targetId), {
          correo: cleanEmail,
          rol: 'consultante',
          pack: 'ninguno',
          recursosIndividuales: [],
          matricula: '',
          matriculaVerificada: false,
          pagadoHasta: '',
          pagadoHastaTs: null,
          estado: 'activo',
          aceptaAvisos: 'pendiente',
          aceptaAvisosFecha: null,
          aceptoAvisoLegal: false,
          aceptoAvisoLegalFecha: null,
          socioEmail: userProfile.correo,
          socioDocId: userProfile.id,
          infografiasElegidas: [],
          periodoSeleccion: '',
          creadoEn: serverTimestamp(),
          actualizadoEn: serverTimestamp(),
        });
        setConsultanteMsg(`Se dio de alta como consultante a ${cleanEmail}.`);
      }
      setNewConsultanteEmail('');
      await loadConsultantes();
    } catch (error) {
      setConsultanteMsg(
        'No pudimos registrar ese correo. Verificá que no pertenezca a otro profesional.'
      );
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSavingConsultante(false);
    }
  };

  const handleToggleConsultanteStatus = async (c: UsuarioDoc) => {
    const nextStatus = c.estado === 'activo' ? 'baja' : 'activo';
    const path = `usuarios/${c.id}`;
    try {
      await updateDoc(doc(db, 'usuarios', c.id), {
        estado: nextStatus,
        actualizadoEn: serverTimestamp(),
      });
      await loadConsultantes();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const packDisplayName =
    userProfile.pack === 'ninguno'
      ? 'Solo recursos individuales'
      : CONFIG.PACKS.find((p) => p.id === userProfile.pack)?.name ||
        userProfile.pack;

  const hasInteractiveToolsAccess =
    userProfile.pack !== 'ninguno' ||
    (userProfile.recursosIndividuales || []).some((t) => {
      const lower = t.toLowerCase();
      return (
        lower.includes('lista de compras') ||
        lower.includes('registro de síntomas')
      );
    });

  // Tarjeta de siguiente pack para subir
  const upgradeInfo = useMemo(() => {
    const basicoPack = CONFIG.PACKS.find((p) => p.id === 'basico');
    const educativoPack = CONFIG.PACKS.find((p) => p.id === 'educativo');
    const integralPack = CONFIG.PACKS.find((p) => p.id === 'integral');

    if (userProfile.pack === 'ninguno' && basicoPack) {
      return {
        title: 'Pasate al Pack Básico',
        description: `El Pack Básico trae 15 recursos digitales para ordenar tu consulta por ${formatArsPrice(basicoPack.price)}.`,
        waText: encodeURIComponent(
          `Hola Morena, soy ${userProfile.correo} y quiero pasar de recursos individuales al Pack Básico.`
        ),
      };
    }
    if (userProfile.pack === 'basico' && educativoPack) {
      return {
        title: 'Subí al Pack Educativo',
        description: `Sumá 22 recursos sobre fuentes de nutrientes y patologías más los 15 del Pack Básico (37 en total) por ${formatArsPrice(educativoPack.price)}.`,
        waText: encodeURIComponent(
          `Hola Morena, soy ${userProfile.correo} y quiero consultar para pasar al Pack Educativo.`
        ),
      };
    }
    if (userProfile.pack === 'educativo' && integralPack) {
      return {
        title: 'Subí al Pack Integral',
        description: `Equipate con los 13 recursos propios de vegetarianismo y etapas de la vida, todo el Pack Educativo (50 recursos en total) y acceso a Calendu por ${formatArsPrice(integralPack.price)}.`,
        waText: encodeURIComponent(
          `Hola Morena, soy ${userProfile.correo} y quiero consultar para pasar al Pack Integral.`
        ),
      };
    }
    return null;
  }, [userProfile.correo, userProfile.pack]);

  const calenduPack = CONFIG.PACKS.find((p) => p.id === 'integral');

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Cabecera del panel socio */}
      <section className="rounded-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[17px] font-bold text-[#5F6B31]">
              Panel profesional · {userProfile.correo}
            </p>
            <h1 className="mt-1 font-display text-[28px] font-bold text-[#1F4036] sm:text-[34px]">
              {packDisplayName}
            </h1>
            <p className="mt-2 text-[17px] text-[#4A5A4E]">
              Vigencia hasta:{' '}
              <span className="font-bold tabular-nums text-[#1A2B26]">
                {userProfile.pagadoHasta}
              </span>
              {userProfile.matricula && (
                <>
                  {' · '}Matrícula:{' '}
                  <span className="font-bold text-[#1A2B26]">
                    {userProfile.matricula}
                  </span>{' '}
                  (
                  {userProfile.matriculaVerificada
                    ? 'verificada'
                    : 'pendiente de verificación'}
                  )
                </>
              )}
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

        {/* Navegación interna de pestañas del socio */}
        <div
          role="tablist"
          aria-label="Secciones del panel profesional"
          className="mt-6 flex flex-wrap gap-2 border-t border-[#1F4036]/15 pt-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recursos'}
            onClick={() => setActiveTab('recursos')}
            className={`min-h-[48px] rounded-lg px-5 py-2.5 text-[17px] font-bold transition-colors ${
              activeTab === 'recursos'
                ? 'bg-[#1F4036] text-[#F8F4E4]'
                : 'border border-[#1F4036]/30 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
            }`}
          >
            Mis recursos ({visibleResources.length})
          </button>

          {hasInteractiveToolsAccess && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'herramientas'}
              onClick={() => setActiveTab('herramientas')}
              className={`min-h-[48px] rounded-lg px-5 py-2.5 text-[17px] font-bold transition-colors ${
                activeTab === 'herramientas'
                  ? 'bg-[#1F4036] text-[#F8F4E4]'
                  : 'border border-[#1F4036]/30 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
              }`}
            >
              Herramientas interactivas
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'consultantes'}
            onClick={() => setActiveTab('consultantes')}
            className={`min-h-[48px] rounded-lg px-5 py-2.5 text-[17px] font-bold transition-colors ${
              activeTab === 'consultantes'
                ? 'bg-[#1F4036] text-[#F8F4E4]'
                : 'border border-[#1F4036]/30 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
            }`}
          >
            Consultantes invitados ({consultantes.length})
          </button>
        </div>
      </section>

      {/* Contenido de pestaña activa */}
      <div className="mt-8 space-y-8">
        {activeTab === 'recursos' && (
          <ProtectedResourceViewer
            resources={visibleResources}
            userEmail={userProfile.correo}
            loading={loadingResources}
            pendingTitles={pendingTitles}
          />
        )}

        {activeTab === 'herramientas' && hasInteractiveToolsAccess && (
          <PreviewToolsSection userScopeId={userUid} embeddedMode />
        )}

        {activeTab === 'consultantes' && (
          <section className="rounded-2xl border border-[#1F4036]/25 bg-[#F8F4E4] p-6 sm:p-8">
            <h2 className="font-display text-[26px] font-bold text-[#1F4036]">
              Consultantes invitados
            </h2>
            <p className="mt-2 text-[17px] leading-[1.6] text-[#4A5A4E]">
              Podés dar acceso, por correo de Google, a tus consultantes para que
              vean los recursos de tu pack para uso propio. No tiene un costo
              adicional y depende de que tu membresía esté activa. Son accesos
              personales de consulta: no son cuentas de profesional, no permiten
              invitar a otras personas y no autorizan a distribuir los
              recursos.
            </p>

            <form
              onSubmit={handleInviteConsultante}
              className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label
                  htmlFor="consultante-email-input"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Correo de Google del consultante
                </label>
                <input
                  id="consultante-email-input"
                  type="email"
                  required
                  value={newConsultanteEmail}
                  onChange={(e) => setNewConsultanteEmail(e.target.value)}
                  placeholder="consultante@gmail.com"
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                />
              </div>
              <button
                type="submit"
                disabled={savingConsultante}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#5F6B31] px-6 py-2.5 text-[17px] font-bold text-white hover:bg-[#1F4036] disabled:opacity-60"
              >
                <UserPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  {savingConsultante ? 'Guardando...' : 'Dar de alta'}
                </span>
              </button>
            </form>

            {consultanteMsg && (
              <p
                role="status"
                className="mt-4 rounded-lg border border-[#1F4036]/25 bg-[#FBE9C0] px-4 py-3 text-[17px] font-bold text-[#1A2B26]"
              >
                {consultanteMsg}
              </p>
            )}

            <div className="mt-6">
              {loadingConsultantes ? (
                <p className="text-[17px] text-[#4A5A4E]">
                  Cargando consultantes...
                </p>
              ) : consultantes.length === 0 ? (
                <p className="text-[17px] text-[#4A5A4E]">
                  Todavía no invitaste consultantes con tu cuenta.
                </p>
              ) : (
                <ul className="divide-y divide-[#1F4036]/15 rounded-xl border border-[#1F4036]/20 bg-[#F8F4E4]">
                  {consultantes.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <div>
                        <p className="text-[17px] font-bold text-[#1A2B26]">
                          {c.correo}
                        </p>
                        <p className="text-[15px] text-[#4A5A4E]">
                          Estado:{' '}
                          <span
                            className={`font-bold ${
                              c.estado === 'activo'
                                ? 'text-[#5F6B31]'
                                : 'text-[#B3261E]'
                            }`}
                          >
                            {c.estado === 'activo' ? 'Activo' : 'Baja'}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleConsultanteStatus(c)}
                        className={`inline-flex min-h-[48px] items-center gap-2 rounded-lg border px-4 py-2 text-[17px] font-bold ${
                          c.estado === 'activo'
                            ? 'border-[#B3261E] bg-[#F8F4E4] text-[#B3261E] hover:bg-[#FBE9C0]'
                            : 'border-[#5F6B31] bg-[#5F6B31] text-white hover:bg-[#1F4036]'
                        }`}
                      >
                        {c.estado === 'activo' ? (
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
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {/* Tarjeta exclusiva de Calendu para socios de Pack Integral */}
        {userProfile.pack === 'integral' && calenduPack && (
          <section className="rounded-2xl border-2 border-[#1F4036] bg-[#E6E8C8]/65 p-6 sm:p-8">
            <h2 className="font-display text-[24px] font-bold text-[#1F4036]">
              Acceso a Calendu
            </h2>
            <p className="mt-3 text-[17px] leading-[1.6] text-[#1A2B26]">
              Gestor de turnos para profesionales de la salud. Aplicación
              externa a Herramientas Nutricionales.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={CONFIG.CALENDU.webUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#1F4036] px-5 py-2.5 text-[17px] font-bold text-[#F8F4E4] hover:bg-[#1A2B26]"
              >
                <span>{CONFIG.CALENDU.webLabel}</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={CONFIG.CALENDU.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border-2 border-[#1F4036] bg-[#F8F4E4] px-5 py-2.5 text-[17px] font-bold text-[#1F4036] hover:bg-[#FBE9C0]"
              >
                <span>{CONFIG.CALENDU.appCtaLabel}</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </section>
        )}

        {/* Tarjeta para pasar al pack siguiente por WhatsApp */}
        {upgradeInfo && (
          <section className="rounded-2xl border border-[#1F4036]/25 bg-[#FBE9C0] p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-[24px] font-bold text-[#1F4036]">
                  {upgradeInfo.title}
                </h2>
                <p className="mt-2 text-[17px] leading-[1.6] text-[#1A2B26]">
                  {upgradeInfo.description}
                </p>
              </div>
              <a
                href={`${CONFIG.WHATSAPP.url}?text=${upgradeInfo.waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#B4500F] px-6 py-3 text-[17px] font-bold text-white hover:bg-[#932741]"
              >
                <MessageCircle
                  className="h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
