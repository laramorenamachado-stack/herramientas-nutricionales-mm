import { useId, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { obtenerAlimentosActivos } from '../data/datosNutricion';
import {
  CATEGORIAS_PRODUCTO,
  ENLACE_LISTADO_ANMAT,
  MAX_LARGO_MARCA,
  MAX_LARGO_NOMBRE,
  borradorDesdeProducto,
  borradorVacio,
  validarBorradorProducto,
  type BorradorProducto,
  type CampoProducto,
  type EstadoGlutenDeclarado,
  type OrigenAnimalProducto,
  type ProductoPersonal,
  type ResultadoValidacionProducto,
} from '../lib/misProductos';

export type DatosProducto = NonNullable<ResultadoValidacionProducto['producto']>;

interface FormularioProductoProps {
  // Productos ya guardados, para validar que el nombre no se repita.
  productos: ReadonlyArray<ProductoPersonal>;
  // Producto que se edita. Sin él, el formulario crea uno nuevo.
  producto?: ProductoPersonal;
  onGuardar: (datos: DatosProducto) => void;
  onCancelar: () => void;
}

const CLASE_CAMPO =
  'mt-1 block min-h-[44px] w-full rounded-xl border bg-white px-3 py-2 text-base text-[#1A2B26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]';
const CLASE_ETIQUETA = 'block text-sm font-bold text-[#1F4036]';
const CLASE_AYUDA = 'mt-1 text-xs leading-snug text-[#4A5A4E]';
const CLASE_ERROR = 'mt-1 text-sm font-bold leading-snug text-[#782438]';

const OPCIONES_ORIGEN: Array<{ valor: OrigenAnimalProducto; texto: string }> = [
  { valor: 'ninguno', texto: 'Sin carne, pescado ni gelatina animal' },
  { valor: 'carne', texto: 'Contiene carne' },
  { valor: 'pescado', texto: 'Contiene pescado' },
  { valor: 'gelatina_animal', texto: 'Contiene gelatina de origen animal' },
  { valor: 'no_se', texto: 'No lo sé' },
];

const OPCIONES_GLUTEN: Array<{ valor: EstadoGlutenDeclarado; texto: string }> = [
  { valor: 'contiene_gluten', texto: 'Contiene gluten (trigo, avena, cebada o centeno)' },
  { valor: 'sin_gluten_declarado', texto: 'Es Sin TACC según mi verificación' },
  { valor: 'no_se', texto: 'No lo sé' },
];

export function FormularioProducto({
  productos,
  producto,
  onGuardar,
  onCancelar,
}: FormularioProductoProps) {
  const [borrador, setBorrador] = useState<BorradorProducto>(() =>
    producto ? borradorDesdeProducto(producto) : borradorVacio()
  );
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const idBase = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const resultado = validarBorradorProducto(borrador, {
    nombresCatalogo: obtenerAlimentosActivos().map((a) => a.nombre),
    productosExistentes: productos,
    idEnEdicion: producto?.id,
  });
  const errores = intentoGuardar ? resultado.errores : {};

  const id = (campo: string) => `${idBase}-${campo}`;
  const actualizar = (cambio: Partial<BorradorProducto>) =>
    setBorrador((prev) => ({ ...prev, ...cambio }));

  const propsCampo = (campo: CampoProducto) => ({
    id: id(campo),
    'aria-invalid': errores[campo] ? true : undefined,
    'aria-describedby': errores[campo] ? `${id(campo)}-error` : undefined,
  });
  const bordeCampo = (campo: CampoProducto) =>
    errores[campo] ? 'border-[#782438]' : 'border-[#1F4036]/25';
  const mensajeError = (campo: CampoProducto) =>
    errores[campo] ? (
      <p id={`${id(campo)}-error`} className={CLASE_ERROR}>
        {errores[campo]}
      </p>
    ) : null;

  const base = borrador.base;
  const unidadNutrientes =
    base === 'por100ml' ? 'por 100 ml' : base === 'porcion' ? 'por porción' : 'por 100 g';
  const sinTACC = borrador.gluten.estado === 'sin_gluten_declarado';

  const alEnviar = (e: React.FormEvent) => {
    e.preventDefault();
    setIntentoGuardar(true);
    if (resultado.producto) {
      onGuardar(resultado.producto);
      return;
    }
    // Lleva el foco al primer campo con error.
    const primero = Object.keys(resultado.errores)[0] as CampoProducto | undefined;
    if (primero) {
      window.setTimeout(() => {
        formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(id(primero))}`)?.focus();
      }, 0);
    }
  };

  return (
    <form ref={formRef} onSubmit={alEnviar} noValidate className="space-y-5">
      <h3 className="font-display text-xl font-semibold text-[#1F4036]">
        {producto ? 'Editar mi producto' : 'Cargar un producto del supermercado'}
      </h3>
      <p className="text-sm leading-relaxed text-[#4A5A4E]">
        Escribí los datos del envase. Se guardan en este dispositivo y la aplicación no los verifica.
        Lo que no sepas, dejalo vacío: no se reemplaza por cero.
      </p>

      <div>
        <label htmlFor={id('nombre')} className={CLASE_ETIQUETA}>
          Nombre del producto
        </label>
        <input
          {...propsCampo('nombre')}
          type="text"
          value={borrador.nombre}
          maxLength={MAX_LARGO_NOMBRE + 20}
          onChange={(e) => actualizar({ nombre: e.target.value })}
          className={`${CLASE_CAMPO} ${bordeCampo('nombre')}`}
          autoComplete="off"
        />
        {mensajeError('nombre')}
      </div>

      <div>
        <label htmlFor={id('marca')} className={CLASE_ETIQUETA}>
          Marca (opcional)
        </label>
        <input
          {...propsCampo('marca')}
          type="text"
          value={borrador.marca}
          onChange={(e) => actualizar({ marca: e.target.value })}
          className={`${CLASE_CAMPO} ${bordeCampo('marca')}`}
          autoComplete="off"
        />
        <p className={CLASE_AYUDA}>Hasta {MAX_LARGO_MARCA} caracteres.</p>
        {mensajeError('marca')}
      </div>

      <div>
        <label htmlFor={id('categoria')} className={CLASE_ETIQUETA}>
          Categoría en la lista de compras
        </label>
        <select
          id={id('categoria')}
          value={borrador.categoria}
          onChange={(e) =>
            actualizar({ categoria: e.target.value as BorradorProducto['categoria'] })
          }
          className={`${CLASE_CAMPO} border-[#1F4036]/25`}
        >
          {CATEGORIAS_PRODUCTO.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className={CLASE_ETIQUETA}>La tabla nutricional del envase es</legend>
        {(
          [
            ['por100g', 'Por 100 g'],
            ['por100ml', 'Por 100 ml'],
            ['porcion', 'Por porción'],
          ] as const
        ).map(([valor, texto]) => (
          <label
            key={valor}
            className="flex min-h-[44px] items-center gap-3 rounded-xl border border-[#1F4036]/15 bg-white px-3 py-2 text-sm text-[#1A2B26]"
          >
            <input
              type="radio"
              name={id('base')}
              value={valor}
              checked={base === valor}
              onChange={() => actualizar({ base: valor })}
              className="h-5 w-5 accent-[#1F4036]"
            />
            <span>{texto}</span>
          </label>
        ))}
      </fieldset>

      {base === 'porcion' && (
        <div>
          <label htmlFor={id('porcion')} className={CLASE_ETIQUETA}>
            Tamaño de la porción declarada en el envase (obligatorio)
          </label>
          <div className="flex gap-2">
            <input
              {...propsCampo('porcion')}
              aria-required="true"
              type="text"
              inputMode="decimal"
              value={borrador.porcionCantidad}
              onChange={(e) => actualizar({ porcionCantidad: e.target.value })}
              className={`${CLASE_CAMPO} ${bordeCampo('porcion')}`}
            />
            <select
              aria-label="Unidad de la porción"
              value={borrador.porcionUnidad}
              onChange={(e) => actualizar({ porcionUnidad: e.target.value as 'g' | 'ml' })}
              className={`${CLASE_CAMPO} w-24 shrink-0 border-[#1F4036]/25`}
            >
              <option value="g">g</option>
              <option value="ml">ml</option>
            </select>
          </div>
          {mensajeError('porcion')}
        </div>
      )}

      <fieldset className="space-y-3">
        <legend className={CLASE_ETIQUETA}>Información nutricional ({unidadNutrientes})</legend>
        {(
          [
            ['energia', 'Energía (kcal)', borrador.energia],
            ['proteinas', 'Proteínas (g)', borrador.proteinas],
            ['hidratos', 'Carbohidratos (g)', borrador.hidratos],
            ['fibra', 'Fibra alimentaria (g), opcional', borrador.fibra ?? ''],
            ['grasas', 'Grasas totales (g)', borrador.grasas],
          ] as const
        ).map(([campo, texto, valor]) => (
          <div key={campo}>
            <label htmlFor={id(campo)} className="block text-sm text-[#1A2B26]">
              {texto}
            </label>
            <input
              {...propsCampo(campo)}
              type="text"
              inputMode="decimal"
              value={valor}
              placeholder="Sin dato"
              onChange={(e) => actualizar({ [campo]: e.target.value } as Partial<BorradorProducto>)}
              className={`${CLASE_CAMPO} ${bordeCampo(campo)}`}
            />
            {mensajeError(campo)}
          </div>
        ))}
        <p className={CLASE_AYUDA} data-testid="ayuda-fibra-envase">
          Copiá los valores del envase tal como figuran, para la misma cantidad (100 g, 100 ml o la
          porción elegida). En el envase, «Carbohidratos» no incluye la fibra, que se informa aparte.
          Si la fibra figura como 0 o «no contiene», escribí 0. Si no figura, dejá el campo vacío.
        </p>
      </fieldset>

      <div>
        <label htmlFor={id('origen')} className={CLASE_ETIQUETA}>
          Origen animal
        </label>
        <select
          id={id('origen')}
          value={borrador.origenAnimal}
          onChange={(e) => actualizar({ origenAnimal: e.target.value as OrigenAnimalProducto })}
          className={`${CLASE_CAMPO} border-[#1F4036]/25`}
        >
          {OPCIONES_ORIGEN.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
        <p className={CLASE_AYUDA}>
          Se usa para saber si la preparación sigue siendo vegetariana. Con «No lo sé» no se puede
          confirmar.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className={CLASE_ETIQUETA}>Gluten</legend>
        {OPCIONES_GLUTEN.map((o) => (
          <label
            key={o.valor}
            className="flex min-h-[44px] items-center gap-3 rounded-xl border border-[#1F4036]/15 bg-white px-3 py-2 text-sm text-[#1A2B26]"
          >
            <input
              type="radio"
              name={id('gluten')}
              value={o.valor}
              checked={borrador.gluten.estado === o.valor}
              onChange={() =>
                actualizar({
                  gluten: {
                    estado: o.valor,
                    selloOficial: o.valor === 'sin_gluten_declarado' ? borrador.gluten.selloOficial : false,
                    listadoOficial:
                      o.valor === 'sin_gluten_declarado' ? borrador.gluten.listadoOficial : false,
                  },
                })
              }
              className="h-5 w-5 accent-[#1F4036]"
            />
            <span>{o.texto}</span>
          </label>
        ))}

        {sinTACC && (
          <div className="space-y-2 rounded-xl border border-[#1F4036]/15 bg-[#F5F2E3] p-3">
            <label className="flex min-h-[44px] items-start gap-3 text-sm text-[#1A2B26]">
              <input
                type="checkbox"
                checked={borrador.gluten.selloOficial}
                onChange={(e) =>
                  actualizar({ gluten: { ...borrador.gluten, selloOficial: e.target.checked } })
                }
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#1F4036]"
              />
              <span>Verifiqué que el envase tiene el sello oficial Sin TACC</span>
            </label>
            <label className="flex min-h-[44px] items-start gap-3 text-sm text-[#1A2B26]">
              <input
                type="checkbox"
                checked={borrador.gluten.listadoOficial}
                onChange={(e) =>
                  actualizar({ gluten: { ...borrador.gluten, listadoOficial: e.target.checked } })
                }
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#1F4036]"
              />
              <span>Verifiqué que el producto figura en el listado oficial de alimentos libres de gluten</span>
            </label>
            <a
              href={ENLACE_LISTADO_ANMAT}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 break-words text-sm font-bold text-[#1F4036] underline underline-offset-2 hover:text-[#B4500F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
            >
              <span>Consultar el listado oficial de ANMAT</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">(se abre en una pestaña nueva)</span>
            </a>
            <p className={CLASE_AYUDA}>
              Es una declaración tuya. La aplicación no certifica que el producto sea Sin TACC.
            </p>
          </div>
        )}
        {mensajeError('gluten')}
      </fieldset>

      {resultado.advertencias.length > 0 && Object.keys(resultado.errores).length === 0 && (
        <ul
          className="space-y-1 rounded-xl border border-dotted border-[#B4500F] bg-[#FBE9C0]/45 p-3 text-sm leading-snug text-[#1A2B26]"
          aria-label="Avisos sobre los datos cargados"
        >
          {resultado.advertencias.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}

      {intentoGuardar && Object.keys(resultado.errores).length > 0 && (
        <p role="alert" className={CLASE_ERROR}>
          Revisá los campos marcados antes de guardar.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="submit"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#1F4036] px-6 py-3 text-sm font-bold text-white hover:bg-[#17332A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
        >
          Guardar producto
        </button>
        <button
          type="button"
          onClick={onCancelar}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#1F4036]/30 bg-white px-6 py-3 text-sm font-bold text-[#1F4036] hover:bg-[#E6E8C8]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4036]"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
