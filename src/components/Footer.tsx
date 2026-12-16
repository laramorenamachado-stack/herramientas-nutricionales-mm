import React from 'react';
import { MessageCircle } from 'lucide-react';
import { CONFIG } from '../config';
import { LegalPageType } from './LegalPage';

interface FooterProps {
  onOpenLegal: (page: LegalPageType, anchor?: string) => void;
  onOpenRepentance: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenLegal,
  onOpenRepentance,
}) => {
  const handleLegalClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    page: LegalPageType
  ) => {
    e.preventDefault();
    onOpenLegal(page);
  };

  return (
    <footer
      id="pie-legal"
      aria-labelledby="pie-legal-heading"
      className="bg-[#1F4036] text-[#F8F4E4]"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <div>
            <h2
              id="pie-legal-heading"
              className="font-display text-[28px] font-bold leading-snug text-[#F8F4E4]"
            >
              Información profesional y marco legal
            </h2>

            <div
              className="my-4 h-[2px] w-14 bg-[#E8742A]"
              aria-hidden="true"
            />

            <p className="text-[17px] leading-[1.6] text-[#F8F4E4]">
              Los recursos son material informativo de uso profesional y no
              reemplazan el criterio clínico del profesional.
            </p>
            <p className="mt-3 text-[17px] font-bold leading-[1.6] text-[#F1B85F]">
              Está prohibido compartir, copiar o distribuir los recursos.
            </p>
            <p
              data-testid="declaracion-ia"
              className="mt-3 text-[14px] font-normal leading-[1.55] text-[#F8F4E4]"
            >
              Las imágenes de esta plataforma fueron generadas o intervenidas
              mediante inteligencia artificial con fines ilustrativos. Los
              contenidos y valores nutricionales visibles en las imágenes son
              ilustrativos y no sustituyen los recursos educativos de la
              plataforma. La pantalla de gestión de turnos del Pack Integral es
              una representación conceptual y no una captura oficial de
              Calendu. Este proyecto fue desarrollado con asistencia de
              herramientas de inteligencia artificial aplicadas al diseño, la
              programación, la generación de recursos visuales y la
              documentación, bajo supervisión humana y revisión de los
              criterios nutricionales.
            </p>

            <div className="mt-6">
              <p className="text-[17px] font-bold uppercase tracking-wider text-[#FBE9C0]">
                Legal
              </p>
              <nav
                aria-label="Enlaces legales"
                className="mt-2 flex flex-wrap gap-x-6 gap-y-2"
              >
                <a
                  href="#/aviso-legal"
                  onClick={(e) => handleLegalClick(e, 'aviso-legal')}
                  className="inline-flex min-h-[48px] items-center text-[17px] font-bold text-[#F8F4E4] underline underline-offset-4 hover:text-[#F1B85F]"
                >
                  Aviso legal
                </a>
                <a
                  href="#/aviso-legal"
                  data-testid="enlace-politica-privacidad"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenLegal('aviso-legal', 'politica-de-privacidad');
                  }}
                  className="inline-flex min-h-[48px] items-center text-[17px] font-bold text-[#F8F4E4] underline underline-offset-4 hover:text-[#F1B85F]"
                >
                  Política de privacidad
                </a>
                <a
                  href="#/aviso-legal"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenLegal('aviso-legal', 'terminos-y-condiciones');
                  }}
                  className="inline-flex min-h-[48px] items-center text-[17px] font-bold text-[#F8F4E4] underline underline-offset-4 hover:text-[#F1B85F]"
                >
                  Términos y condiciones
                </a>
                <a
                  href="#/aviso-legal"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenLegal('aviso-legal', 'cambios-y-devoluciones');
                  }}
                  className="inline-flex min-h-[48px] items-center text-[17px] font-bold text-[#F8F4E4] underline underline-offset-4 hover:text-[#F1B85F]"
                >
                  Cambios y devoluciones
                </a>
                <a
                  href="#/aviso-legal"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenLegal('aviso-legal', 'responsabilidad-profesional');
                  }}
                  className="inline-flex min-h-[48px] items-center text-[17px] font-bold text-[#F8F4E4] underline underline-offset-4 hover:text-[#F1B85F]"
                >
                  Aviso de responsabilidad profesional
                </a>
                <a
                  href="#/condiciones-de-contratacion"
                  onClick={(e) =>
                    handleLegalClick(e, 'condiciones-de-contratacion')
                  }
                  className="inline-flex min-h-[48px] items-center text-[17px] font-bold text-[#F8F4E4] underline underline-offset-4 hover:text-[#F1B85F]"
                >
                  Condiciones de contratación
                </a>
              </nav>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={onOpenRepentance}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-lg border-2 border-[#932741] bg-[#F8F4E4] px-5 py-2.5 text-[17px] font-bold text-[#932741] transition-colors hover:bg-[#FBE9C0]"
                >
                  Botón de arrepentimiento
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-[17px] leading-[1.6] text-[#F8F4E4]">
            <p>
              <span className="font-bold">Responsable:</span>{' '}
              {CONFIG.RESPONSIBLE.name}
            </p>
            <p>
              <span className="font-bold">CUIT:</span>{' '}
              <span className="tabular-nums">{CONFIG.RESPONSIBLE.cuit}</span>
            </p>
            <p>
              <span className="font-bold">Domicilio profesional:</span>{' '}
              {CONFIG.RESPONSIBLE.address}
            </p>
            <p>{CONFIG.RESPONSIBLE.license}</p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={CONFIG.WHATSAPP.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#FBE9C0]/60 px-4 py-2 text-[17px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#1A2B26]"
              >
                <MessageCircle
                  className="h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <span>WhatsApp: {CONFIG.WHATSAPP.display}</span>
              </a>

              <a
                href={CONFIG.INSTAGRAM.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center rounded-lg border border-[#FBE9C0]/60 px-4 py-2 text-[17px] font-bold text-[#F8F4E4] transition-colors hover:bg-[#1A2B26]"
              >
                Instagram: {CONFIG.INSTAGRAM.handle}
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
