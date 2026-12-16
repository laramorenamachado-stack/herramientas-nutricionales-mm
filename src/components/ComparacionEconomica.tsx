import React, { useEffect, useState } from 'react';
import { formatArsAmount } from '../config';
import { comparacionEconomica } from '../utils/comparacionPacks';

/*
 * Comparación económica. Enfrenta el costo de adquirir individualmente todos los recursos de cada pack con el precio
 * del pack, sobre una misma escala. Usa solo los precios vigentes. No hay precios tachados, promociones ni valor para
 * Calendu.
 */
export const ComparacionEconomica: React.FC = () => {
  const filas = comparacionEconomica();
  const escala = Math.max(...filas.map((f) => f.costoIndividual));
  // Las barras crecen desde cero al aparecer. Con movimiento reducido quedan en su tamaño final.
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const ancho = (valor: number) => (visible ? `${(valor / escala) * 100}%` : '0%');

  return (
    <div
      id="comparacion-economica"
      aria-labelledby="economica-heading"
      className="section-reveal mt-16 scroll-mt-24 rounded-2xl border border-[#1F4036]/20 bg-[#F8F4E4] p-6 sm:p-8"
    >
      <p className="text-[17px] font-bold text-[#5F6B31]">Comparación económica</p>
      <h3 id="economica-heading" className="mt-1 font-display text-[24px] font-bold text-[#1F4036] sm:text-[26px]">
        Cuánto costaría cada pack si adquirieras los recursos por separado
      </h3>
      <p className="mt-2 max-w-3xl text-[17px] leading-[1.6] text-[#4A5A4E]">
        Las barras comparten la misma escala para que puedas ver la diferencia mensual de cada pack.
      </p>

      <ul className="mt-6 space-y-6" aria-label="Costo individual y precio de cada pack">
        {filas.map((f) => (
          <li key={f.id} data-testid={`fila-economica-${f.id}`}>
            <p className="font-display text-[20px] font-bold text-[#1F4036]">
              {f.nombre} <span className="font-sans text-[17px] font-normal text-[#4A5A4E]">· {f.recursos} recursos</span>
            </p>

            <div className="mt-2 space-y-2">
              <div>
                <div className="flex items-baseline justify-between gap-3 text-[17px]">
                  <span className="text-[#4A5A4E]">Los {f.recursos} recursos por separado</span>
                  <span className="font-bold tabular-nums text-[#782438]">{formatArsAmount(f.costoIndividual)}</span>
                </div>
                <div className="mt-1 h-4 w-full rounded-full bg-[#E6E8C8]" role="img" aria-label={`Recursos por separado: ${formatArsAmount(f.costoIndividual)} por mes`}>
                  <div
                    className="h-full rounded-full bg-[#782438] transition-[width] duration-700 ease-out motion-reduce:transition-none"
                    style={{ width: ancho(f.costoIndividual) }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-3 text-[17px]">
                  <span className="font-bold text-[#1F4036]">Membresía {f.nombre}</span>
                  <span className="font-bold tabular-nums text-[#1F4036]">{formatArsAmount(f.precioPack)}</span>
                </div>
                <div className="mt-1 h-4 w-full rounded-full bg-[#E6E8C8]" role="img" aria-label={`Membresía: ${formatArsAmount(f.precioPack)} por mes`}>
                  <div
                    className="h-full rounded-full bg-[#1F4036] transition-[width] duration-700 ease-out motion-reduce:transition-none"
                    style={{ width: ancho(f.precioPack) }}
                  />
                </div>
              </div>
            </div>

            <p className="mt-2 text-[17px] font-bold text-[#1A2B26]">
              Diferencia mensual: <span className="tabular-nums text-[#932741]">{formatArsAmount(f.diferencia)}</span>
            </p>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-[15px] leading-[1.55] text-[#4A5A4E]">
        La comparación supone adquirir individualmente todos los recursos incluidos en cada pack, a{' '}
        {formatArsAmount(10000)} por mes cada uno. Calendu, que forma parte del Pack Integral, no se vende suelto y no se
        valora en este cálculo.
      </p>
    </div>
  );
};
