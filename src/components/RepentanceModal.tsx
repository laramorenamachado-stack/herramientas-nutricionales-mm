import React, { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { CONFIG } from '../config';

interface RepentanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RepentanceModal: React.FC<RepentanceModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [whatsappHref, setWhatsappHref] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nombre.trim();
    const cleanEmail = email.trim();
    const cleanPhone = telefono.trim();
    const cleanMsg = mensaje.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !cleanMsg) {
      setErrorMsg(
        'Completá Nombre, Email, Teléfono y Mensaje para enviar tu solicitud.'
      );
      return;
    }

    setErrorMsg('');
    const lines = [
      'Solicitud desde BOTÓN DE ARREPENTIMIENTO',
      `Nombre: ${cleanName}`,
      `Email: ${cleanEmail}`,
      `Teléfono: ${cleanPhone}`,
      `Mensaje: ${cleanMsg}`,
    ];
    const encoded = encodeURIComponent(lines.join('\n'));
    setWhatsappHref(`${CONFIG.WHATSAPP.url}?text=${encoded}`);
  };

  const resetAndClose = () => {
    setErrorMsg('');
    setWhatsappHref('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A2B26]/70 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="repentance-modal-title"
      onClick={resetAndClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-sheet-up max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border-2 border-[#1F4036] bg-[#F8F4E4] p-6 text-[#1A2B26] shadow-xl sm:max-w-xl sm:rounded-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1F4036]/15 pb-4">
          <div>
            <h2
              id="repentance-modal-title"
              className="font-display text-[26px] font-bold text-[#1F4036]"
            >
              BOTÓN DE ARREPENTIMIENTO
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Cerrar BOTÓN DE ARREPENTIMIENTO"
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-[#1F4036]/30 bg-[#F8F4E4] text-[#1F4036] hover:bg-[#FBE9C0]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-[17px] leading-[1.6] text-[#1A2B26]">
          Si te arrepentiste de una compra, podés pedir la cancelación
          enviando este formulario e indicando en el mensaje tu pack y la fecha
          de pago. Tenés como máximo hasta 10 días corridos desde que recibiste
          el producto.
        </p>

        {whatsappHref ? (
          <div className="mt-6 space-y-4 rounded-xl border-2 border-[#1F4036] bg-[#E6E8C8] p-5">
            <p className="text-[17px] font-bold leading-[1.6] text-[#1F4036]">
              Recibimos tu pedido. Morena te responde con un código de
              confirmación dentro de las 24 horas.
            </p>
            <div className="rounded-lg border-2 border-dashed border-[#1F4036] bg-[#FBE9C0] px-4 py-2.5 text-[17px] font-bold text-[#1A2B26]">
              [COMPLETAR] revisión legal del texto.
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#B4500F] px-6 py-3 text-[17px] font-bold text-white transition-colors hover:bg-[#932741]"
              >
                <MessageCircle
                  className="h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <span>Abrir WhatsApp para enviar</span>
              </a>
              <button
                type="button"
                onClick={() => setWhatsappHref('')}
                className="min-h-[48px] rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-4 py-2 text-[17px] font-bold text-[#1F4036] hover:bg-[#FBE9C0]"
              >
                Editar datos
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <p
                role="alert"
                className="rounded-lg border-2 border-[#B3261E] bg-[#F8F4E4] px-4 py-3 text-[17px] font-bold text-[#B3261E]"
              >
                {errorMsg}
              </p>
            )}

            <div>
              <label
                htmlFor="rep-nombre"
                className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
              >
                Nombre
              </label>
              <input
                id="rep-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Tu nombre y apellido"
                className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="rep-email"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Email
                </label>
                <input
                  id="rep-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                />
              </div>

              <div>
                <label
                  htmlFor="rep-telefono"
                  className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
                >
                  Teléfono
                </label>
                <input
                  id="rep-telefono"
                  type="tel"
                  required
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="+54 9 ..."
                  className="min-h-[48px] w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2 text-[17px] text-[#1A2B26]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="rep-mensaje"
                className="mb-1.5 block text-[17px] font-bold text-[#1A2B26]"
              >
                Mensaje
              </label>
              <textarea
                id="rep-mensaje"
                rows={3}
                required
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                placeholder="Indicá tu pack y la fecha de pago"
                className="w-full rounded-lg border border-[#1F4036]/40 bg-[#F8F4E4] px-3.5 py-2.5 text-[17px] text-[#1A2B26]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="min-h-[48px] rounded-lg border border-[#1F4036]/35 bg-[#F8F4E4] px-5 py-2.5 text-[17px] font-bold text-[#1F4036] hover:bg-[#E6E8C8]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#B4500F] px-7 py-2.5 text-[17px] font-bold text-white transition-colors hover:bg-[#932741]"
              >
                Enviar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
