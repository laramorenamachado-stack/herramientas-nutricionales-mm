import React, { useEffect, useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { LogOut } from 'lucide-react';
import {
  db,
  handleFirestoreError,
  isSocioActive,
  OperationType,
} from '../firebase';
import { RecursoDoc, UsuarioDoc } from '../types/app';
import {
  fetchAllowedResources,
  filterMemberResources,
} from '../utils/resourceFetcher';
import { InactiveMembershipView } from './InactiveMembershipView';
import { ProtectedResourceViewer } from './ProtectedResourceViewer';
import { PreviewToolsSection } from './PreviewToolsSection';

interface ConsultantePanelProps {
  userProfile: UsuarioDoc;
  userUid: string;
  onSignOut: () => void;
  onBackToShowcase: () => void;
}

export const ConsultantePanel: React.FC<ConsultantePanelProps> = ({
  userProfile,
  userUid,
  onSignOut,
  onBackToShowcase,
}) => {
  const [socioDoc, setSocioDoc] = useState<UsuarioDoc | null>(null);
  const [checkingSocio, setCheckingSocio] = useState(true);
  const [fetchedResources, setFetchedResources] = useState<RecursoDoc[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);
  const [activeTab, setActiveTab] = useState<'recursos' | 'herramientas'>(
    'recursos'
  );

  useEffect(() => {
    let active = true;
    const loadSocioAndResources = async () => {
      setCheckingSocio(true);
      if (!userProfile.socioDocId) {
        setSocioDoc(null);
        setCheckingSocio(false);
        return;
      }

      const socioPath = `usuarios/${userProfile.socioDocId}`;
      try {
        const snap = await getDoc(doc(db, 'usuarios', userProfile.socioDocId));
        if (!active) return;

        if (!snap.exists()) {
          setSocioDoc(null);
          setCheckingSocio(false);
          return;
        }

        const loadedSocio: UsuarioDoc = {
          id: snap.id,
          ...(snap.data() as Omit<UsuarioDoc, 'id'>),
        };
        setSocioDoc(loadedSocio);
        setCheckingSocio(false);

        if (isSocioActive(loadedSocio)) {
          setLoadingResources(true);
          const docs = await fetchAllowedResources(
            loadedSocio.pack,
            loadedSocio.recursosIndividuales || []
          );
          if (active) {
            setFetchedResources(docs);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, socioPath);
      } finally {
        if (active) {
          setCheckingSocio(false);
          setLoadingResources(false);
        }
      }
    };

    loadSocioAndResources();
    return () => {
      active = false;
    };
  }, [userProfile.socioDocId]);

  const { visible: visibleResources, pendingTitles } = useMemo(() => {
    if (!socioDoc) return { visible: [], pendingTitles: [] };
    return filterMemberResources(
      fetchedResources,
      socioDoc.pack,
      socioDoc.recursosIndividuales || []
    );
  }, [fetchedResources, socioDoc]);

  if (checkingSocio) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center text-[17px] text-[#1A2B26]">
        Verificando el acceso habilitado por tu profesional...
      </main>
    );
  }

  // Si el profesional que lo invitó venció o fue dado de baja, pierde el acceso
  if (!socioDoc || !isSocioActive(socioDoc)) {
    return (
      <InactiveMembershipView
        email={userProfile.correo}
        onSignOut={onSignOut}
        onBackToShowcase={onBackToShowcase}
      />
    );
  }

  const hasInteractiveToolsAccess =
    socioDoc.pack !== 'ninguno' ||
    (socioDoc.recursosIndividuales || []).some((t) => {
      const lower = t.toLowerCase();
      return (
        lower.includes('lista de compras') ||
        lower.includes('registro de síntomas')
      );
    });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="rounded-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[17px] font-bold text-[#5F6B31]">
              Acceso de consultante · {userProfile.correo}
            </p>
            <h1 className="mt-1 font-display text-[28px] font-bold text-[#1F4036] sm:text-[34px]">
              Materiales compartidos en tu consulta
            </h1>
            <p className="mt-2 text-[17px] text-[#4A5A4E]">
              Habilitado por {socioDoc.correo}. Vigente mientras su membresía
              esté activa.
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

        {hasInteractiveToolsAccess && (
          <div
            role="tablist"
            aria-label="Secciones de tu acceso"
            className="mt-6 flex flex-wrap gap-2 border-t border-[#1F4036]/15 pt-5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'recursos'}
              onClick={() => setActiveTab('recursos')}
              className={`min-h-[48px] rounded-lg px-5 py-2.5 text-[17px] font-bold ${
                activeTab === 'recursos'
                  ? 'bg-[#1F4036] text-[#F8F4E4]'
                  : 'border border-[#1F4036]/30 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
              }`}
            >
              Materiales ({visibleResources.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'herramientas'}
              onClick={() => setActiveTab('herramientas')}
              className={`min-h-[48px] rounded-lg px-5 py-2.5 text-[17px] font-bold ${
                activeTab === 'herramientas'
                  ? 'bg-[#1F4036] text-[#F8F4E4]'
                  : 'border border-[#1F4036]/30 bg-[#F8F4E4] text-[#1A2B26] hover:bg-[#E6E8C8]'
              }`}
            >
              Herramientas interactivas
            </button>
          </div>
        )}
      </section>

      <div className="mt-8">
        {activeTab === 'recursos' || !hasInteractiveToolsAccess ? (
          <ProtectedResourceViewer
            resources={visibleResources}
            userEmail={userProfile.correo}
            loading={loadingResources}
            pendingTitles={pendingTitles}
          />
        ) : (
          <PreviewToolsSection userScopeId={userUid} embeddedMode />
        )}
      </div>
    </main>
  );
};
