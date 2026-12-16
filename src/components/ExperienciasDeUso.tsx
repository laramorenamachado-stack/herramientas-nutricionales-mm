import React from 'react';
import { Activity, ShoppingBasket } from 'lucide-react';
import { CONFIG } from '../config';

/*
 * Experiencias de uso. Los casos ilustrativos son perfiles ficticios y se identifican como tales. No se presentan
 * como testimonios, opiniones verificadas ni experiencias de clientes. Un caso 'real' solo se muestra si tiene
 * consentimiento escrito cargado en la configuración.
 */
export const ExperienciasDeUso: React.FC = () => {
  const casos = CONFIG.EXPERIENCIAS_USO.filter((c) => c.tipo === 'ilustrativo' || c.consentimientoEscrito === true);
  if (casos.length === 0) return null;
  const hayIlustrativos = casos.some((c) => c.tipo === 'ilustrativo');

  return (
    <section
      id="experiencias-de-uso"
      aria-labelledby="experiencias-heading"
      className="section-reveal bg-[#F8F4E4] text-[#1A2B26]"
    >
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="experiencias-heading"
            className="font-display text-[28px] font-bold leading-snug text-[#1F4036] sm:text-[32px]"
            style={{ textWrap: 'balance' }}
          >
            Cómo podrían integrarse estas herramientas a tu consulta
          </h2>
          <p className="mt-3 text-[17px] leading-[1.6] text-[#4A5A4E]">
            Dos ejemplos ilustrativos de aplicación en diferentes áreas de la nutrición.
          </p>
        </div>

        <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {casos.map((c, i) => (
            <li
              key={c.id}
              data-testid="experiencia-de-uso"
              data-tipo={c.tipo}
              style={{ animationDelay: `${i * 120}ms` }}
              className="panel-slide flex flex-col rounded-2xl border border-[#782438]/30 bg-[#FFFBF0] p-6 shadow-xs"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#782438] font-display text-[18px] font-bold tracking-wide text-[#F8F4E4]"
                >
                  {c.iniciales}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[20px] font-bold leading-snug text-[#1F4036]">{c.nombre}</p>
                  <p className="text-[15px] leading-snug text-[#4A5A4E]">
                    {c.perfil} · {c.ubicacion}
                  </p>
                </div>
                <span className="ml-auto hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E6E8C8] text-[#1F4036] sm:flex">
                  {c.herramienta === 'compras' ? (
                    <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Activity className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
              </div>

              {c.tipo === 'ilustrativo' && (
                <p className="mt-3 inline-flex w-fit rounded-full border border-[#782438] px-3 py-0.5 text-[14px] font-bold text-[#782438]">
                  Caso ilustrativo
                </p>
              )}

              <blockquote className="mt-3 border-l-4 border-[#782438] pl-4 font-display text-[18px] leading-[1.55] text-[#1A2B26]">
                {c.texto}
              </blockquote>
            </li>
          ))}
        </ul>

        {hayIlustrativos && (
          <p className="mx-auto mt-6 max-w-3xl text-center text-[15px] leading-[1.55] text-[#4A5A4E]">
            Perfiles ficticios utilizados para ejemplificar posibles aplicaciones de las herramientas.
          </p>
        )}
      </div>
    </section>
  );
};
