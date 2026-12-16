export interface PackConfig {
  id: 'basico' | 'educativo' | 'integral';
  name: string;
  bajada: string;
  resourcesLabel: string;
  resourcesCount: number;
  price: number;
  /** Obsoleto desde V1.3: ningún pack se destaca por defecto. Se mantiene en false. */
  featured: boolean;
  imageUrl: string;
  /** Texto alternativo descriptivo de la fotografía del pack. */
  imageAlt?: string;
  description: string;
  items: string[];
  itemGroups?: {
    title: string;
    items: string[];
  }[];
  /** A quién está orientado el pack. Se muestra bajo el nombre. */
  orientadoA?: string;
  /** Qué hereda del pack anterior. Se muestra en la tarjeta cuando corresponde. */
  incluye?: string;
  inheritedLine?: string;
  whyChooseTitle?: string;
  whyChooseItems?: string[];
  closingQuote?: string;
  extraNotes?: string[];
}

export interface IndividualResourceGroup {
  id: string;
  packName: string;
  resources: { id: string; name: string }[];
}

/**
 * Experiencia de uso mostrada en la sección «Cómo podrían integrarse estas herramientas a tu consulta».
 * Los casos 'ilustrativo' son perfiles ficticios y se identifican como tales en pantalla.
 * Para reemplazarlos por testimonios reales: cambiar `tipo` a 'real', cargar el nombre real, poner
 * `consentimientoEscrito: true` solo si existe la autorización escrita de la persona y revisar el texto.
 * Un caso 'real' sin consentimiento escrito no se muestra.
 */
export interface ExperienciaDeUso {
  id: string;
  tipo: 'ilustrativo' | 'real';
  consentimientoEscrito?: boolean;
  iniciales: string;
  nombre: string;
  perfil: string;
  ubicacion: string;
  texto: string;
  herramienta: 'compras' | 'sintomas';
}

export interface TestimonialItem {
  id: string;
  text: string;
  name: string;
  role: string;
  photoUrl?: string;
}

export interface LegalSectionBlock {
  /** Identificador para enlazar el apartado desde el pie de página. */
  id?: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: {
    id: string;
    label: string;
    /** Pack al que apunta la respuesta. null: la respuesta no orienta hacia ningún pack. */
    packId: PackConfig['id'] | null;
    /** Peso de la respuesta en la recomendación. Por defecto 1. */
    peso?: number;
  }[];
}

export type MealCode = 'D' | 'A' | 'M' | 'C';

export type FoodTag = 'gluten' | 'carne' | 'pescado';

export type ApproachId = 'sin_tacc' | 'vegetariano' | 'proteico';

export type FoodGroupId =
  | 'frutas_verduras'
  | 'cereales_papa_legumbres'
  | 'lacteos'
  | 'carnes_huevos'
  | 'grasas_frutos_semillas';

export interface FoodGroupMeta {
  id: FoodGroupId;
  label: string;
  color: string;
  hasBorder?: boolean;
}

export interface ApproachDefinition {
  id: ApproachId;
  label: string;
  excludesTags: FoodTag[];
  requiresDishMark?: 'proteico';
  note: string;
}

export interface CommonFoodItem {
  id: string;
  canonicalKey: string;
  name: string;
  category:
    | 'Frutas y verduras'
    | 'Cereales, papa y legumbres'
    | 'Lácteos'
    | 'Carnes y huevos'
    | 'Grasas, frutos secos y semillas'
    | 'Almacén';
  group: FoodGroupId | null;
  meals: MealCode[];
  tags: FoodTag[];
  source: string;
}

export interface SubstituteFoodItem {
  id: string;
  canonicalKey: string;
  name: string;
  meals: MealCode[];
  requiredApproaches: ApproachId[];
  replacesKeys: string[];
  onlyWithApproach?: ApproachId;
  group: FoodGroupId | null;
  tags: FoodTag[];
  source: string;
}

export interface DishItem {
  id: string;
  name: string;
  meals: MealCode[];
  ingredientKeys: string[];
  onlyWithApproach?: ApproachId;
  proteico?: boolean;
  distribucion?: Partial<Record<FoodGroupId, number>>;
}

export const CONFIG = {
  ADMIN_EMAIL: 'laramorenamachado@gmail.com',

  FORM_URL:
    'https://docs.google.com/forms/d/e/1FAIpQLSfasuqUJi-JfkrEr6Vz-x8A9--pKxSzKuWeSlbm4C1b6rx86Q/viewform',

  BRAND: {
    name: 'Lic. Morena Machado, Herramientas Nutricionales',
    shortTitle: 'Lic. Morena Machado',
    shortSubtitle: 'Herramientas nutricionales',
    tagline: 'Hecho por y para nutricionistas',
    location: 'Rosario, Santa Fe, Argentina',
    logoImageUrl: '/assets/aistudio/logo.png_20df8daa.png',
    morenaPhotoUrl: '/assets/aistudio/foto-morena.jpg_fba41ba7.png',
    morenaPhotoAlt:
      'Morena Machado, licenciada en Nutrición, sonriendo frente a su computadora',
  },

  RESPONSIBLE: {
    name: 'Morena Machado',
    fullTitle: 'Lic. Morena Machado',
    degree: 'licenciada en Nutrición, UCEL, egreso 2026',
    cuit: '27-40905029-3',
    address: 'Rosario, Santa Fe',
    license:
      'Matrícula profesional N.º 21267, Colegio de Graduados en Nutrición de la Provincia de Santa Fe, 2.ª Circunscripción, Rosario',
    email: 'laramorenamachado@gmail.com',
  },

  WHATSAPP: {
    display: '+54 9 341 601 6149',
    url: 'https://wa.me/5493416016149',
  },

  INSTAGRAM: {
    handle: '@licmorenamachado',
    url: 'https://www.instagram.com/licmorenamachado',
  },

  CALENDU: {
    /** Beneficio exclusivo del Pack Integral. Aplicación externa, no desarrollada por Herramientas Nutricionales. */
    kicker: 'Beneficio exclusivo',
    title: 'Gestión de turnos con Calendu',
    subtitle:
      'Complementá tus herramientas nutricionales con una solución de gestión de turnos que facilite la organización cotidiana de tu consulta.',
    beneficios: [
      'Organización de la agenda profesional.',
      'Gestión de turnos desde una plataforma digital.',
      'Complemento de las herramientas de planificación y seguimiento nutricional.',
    ],
    text: 'Activación asociada a la adquisición del pack.',
    externo: 'Aplicación externa a Herramientas Nutricionales MM.',
    appCtaLabel: 'Acceder a Calendu',
    webLabel: 'Conocé Calendu',
    webUrl: 'https://www.calendu.com.ar/',
    appLabel: 'Calendu APP',
    appUrl: 'https://app.calendu.com.ar/',
  },

  GOOGLE_REVIEWS_URL: '',

  INDIVIDUAL_RESOURCE_PRICE: 10000,

  PACKS: [
    {
      id: 'basico',
      name: 'Pack Básico',
      bajada: 'Lo básico para ordenar tu consulta',
      resourcesLabel: '15',
      resourcesCount: 15,
      price: 40000,
      featured: false,
      imageUrl: '/assets/packs/pack-basico.webp',
      imageAlt:
        'Tablet apoyada sobre un escritorio que muestra el recurso «Rotulado nutricional: información e ingredientes», con una tabla de información nutricional y la lista de ingredientes, ilustrativas.',
      description:
        'Herramientas esenciales para organizar tus consultas y comenzar a utilizar recursos de educación alimentaria desde el primer día.',
      items: [
        'Guías alimentarias',
        'Plato Harvard',
        'Guía de porciones y equivalencias',
        'Rotulado nutricional: Información, Ingredientes',
        'Alimentos de alta densidad calórica',
        'Fuentes de Proteínas',
        'Fuentes de Grasas',
        'Fuentes de Carbohidratos',
        'Kids: Comé el Arcoíris',
        'Plato saludable kids digital',
        'Guía de hidratación adecuada',
        'Escala de Bristol',
        'Guía de colación saludable',
        'Lista de compras digital',
        'Registro de síntomas',
      ],
    },
    {
      id: 'educativo',
      name: 'Pack Educativo',
      bajada: 'Nutrientes y patologías para explicar con material específico',
      resourcesLabel: '37, los 22 propios más los 15 del Pack Básico',
      resourcesCount: 37,
      price: 80000,
      featured: false,
      incluye: 'Incluye todo el Pack Básico y 22 recursos propios.',
      imageUrl: '/assets/packs/pack-educativo.webp',
      imageAlt:
        'Tablet apoyada sobre una mesa con alimentos, que muestra el recurso «Fuentes de hierro» con lentejas, garbanzos, tofu, espinaca, quinoa y semillas.',
      description:
        'Ampliá tus materiales de educación alimentaria con recursos específicos sobre nutrientes y patologías.',
      itemGroups: [
        {
          title: 'Fuentes de nutrientes',
          items: [
            'Fuentes de Hierro',
            'Fuentes de Sodio',
            'Fuentes de Calcio',
            'Fuentes de Magnesio',
            'Fuentes de Zinc',
            'Fuentes de Yodo',
            'Fuentes de Triptófano',
            'Fuentes de Selenio',
            'Fuentes de Vitamina B12',
            'Prebióticos',
          ],
        },
        {
          title: 'Patologías',
          items: [
            'Celiaquía y Premezclas sin TACC',
            'FODMAPs',
            'Inflamación crónica',
            'Hipercolesterolemia',
            'Hipertrigliceridemia',
            'Enfermedad renal',
            'Intolerancia a la lactosa',
            'Hígado graso',
            'SIBO',
            'Diabetes',
            'Hipertensión arterial',
            'Plato Bariátrico',
          ],
        },
      ],
      items: [
        'Fuentes de Hierro',
        'Fuentes de Sodio',
        'Fuentes de Calcio',
        'Fuentes de Magnesio',
        'Fuentes de Zinc',
        'Fuentes de Yodo',
        'Fuentes de Triptófano',
        'Fuentes de Selenio',
        'Fuentes de Vitamina B12',
        'Prebióticos',
        'Celiaquía y Premezclas sin TACC',
        'FODMAPs',
        'Inflamación crónica',
        'Hipercolesterolemia',
        'Hipertrigliceridemia',
        'Enfermedad renal',
        'Intolerancia a la lactosa',
        'Hígado graso',
        'SIBO',
        'Diabetes',
        'Hipertensión arterial',
        'Plato Bariátrico',
      ],
      inheritedLine: 'Todo el Pack Básico',
      whyChooseTitle:
        'Por qué elegir estos recursos: facilitan la comprensión de la información nutricional de una amplia variedad de temas, combinando ciencia y diseño.',
      whyChooseItems: [
        'Contenido basado en evidencia científica, diseñado para educar a tus consultantes con información clara y accesible',
        'Diseño atractivo y profesional',
        'Diseño ideal para mostrar en pantalla durante la consulta y facilitar la educación nutricional',
      ],
      closingQuote: 'Una consulta más visual es una consulta más efectiva.',
      extraNotes: [
        'Somos marca registrada.',
        'Seguinos en Instagram para más contenido y novedades: @licmorenamachado',
      ],
    },
    {
      id: 'integral',
      name: 'Pack Integral',
      bajada: 'Todo para equipar tu consultorio',
      resourcesLabel:
        '50, los 13 propios más los 37 del Pack Educativo',
      resourcesCount: 50,
      price: 160000,
      featured: false,
      incluye: 'Incluye todo el Pack Educativo y 13 recursos propios.',
      imageUrl: '/assets/packs/pack-integral.webp',
      imageAlt:
        'Notebook que muestra el recurso «Plato vegetariano» con sus grupos de alimentos y, a su lado, una tablet con una representación conceptual de un gestor de turnos. No es una captura oficial de Calendu.',
      description:
        'Una propuesta integral que incorpora vegetarianismo, etapas de la vida y herramientas de gestión profesional.',
      itemGroups: [
        {
          title: 'Vegetariano',
          items: [
            'Plato Vegano',
            'Plato Vegetariano',
            'Vegetarianismo: frutas y hortalizas de estación',
            'Vegetarianismo: nutrientes críticos',
            'Vegetarianismo: plato veggie e ideas de menú',
            'Vegetarianismo: complementación proteica',
            'Vegetarianismo: Alimentos Fermentados',
          ],
        },
        {
          title: 'Guías integrales',
          items: [
            'Guía Integral para el abordaje nutricional en el Ciclo Menstrual',
            'Guía Integral para el abordaje nutricional en Entrenamiento',
            'Guía Integral para el abordaje nutricional en Climaterio y Menopausia',
            'Guía Integral para el abordaje nutricional en Lactancia materna y alimentación complementaria',
            'Guía Integral para el abordaje nutricional en Embarazo',
            'Guía Integral para el abordaje nutricional en Pediatría',
          ],
        },
        {
          title: 'Gestor de turnos Calendu',
          items: [
            'Gestión de turnos con Calendu, aplicación externa para profesionales de la salud.',
          ],
        },
      ],
      items: [
        'Plato Vegano',
        'Plato Vegetariano',
        'Vegetarianismo: frutas y hortalizas de estación',
        'Vegetarianismo: nutrientes críticos',
        'Vegetarianismo: plato veggie e ideas de menú',
        'Vegetarianismo: complementación proteica',
        'Vegetarianismo: Alimentos Fermentados',
        'Guía Integral para el abordaje nutricional en el Ciclo Menstrual',
        'Guía Integral para el abordaje nutricional en Entrenamiento',
        'Guía Integral para el abordaje nutricional en Climaterio y Menopausia',
        'Guía Integral para el abordaje nutricional en Lactancia materna y alimentación complementaria',
        'Guía Integral para el abordaje nutricional en Embarazo',
        'Guía Integral para el abordaje nutricional en Pediatría',
        'Beneficio exclusivo: gestión de turnos con Calendu, una aplicación externa para profesionales de la salud.',
      ],
      inheritedLine:
        'Todo el Pack Educativo, que a su vez incluye el Pack Básico',
    },
  ] as PackConfig[],

  QUIZ_QUESTIONS: [
    {
      id: 'q1',
      question: '¿Qué necesitás resolver primero?',
      options: [
        {
          id: 'q1-a',
          label: 'Organizar mi consulta con herramientas esenciales',
          packId: 'basico',
        },
        {
          id: 'q1-b',
          label: 'Explicar nutrientes y patologías con material específico',
          packId: 'educativo',
        },
        {
          id: 'q1-c',
          label: 'Cubrir vegetarianismo y distintas etapas de la vida',
          packId: 'integral',
        },
      ],
    },
    {
      id: 'q2',
      question: '¿Qué temas atendés con más frecuencia?',
      options: [
        {
          id: 'q2-a',
          label: 'Alimentación general y hábitos',
          packId: 'basico',
        },
        {
          id: 'q2-b',
          label: 'Patologías y deficiencias de nutrientes',
          packId: 'educativo',
        },
        {
          id: 'q2-c',
          label: 'Vegetarianismo, embarazo, lactancia, pediatría, menopausia o entrenamiento',
          packId: 'integral',
        },
      ],
    },
    {
      id: 'q3',
      question: '¿Te interesa contar con un gestor de turnos?',
      options: [
        {
          id: 'q3-a',
          label: 'Sí, quiero acceder a Calendu',
          packId: 'integral',
          // Calendu solo se incluye en el Pack Integral: este interés define el resultado.
          peso: 3,
        },
        {
          id: 'q3-b',
          label: 'No por ahora',
          packId: null,
        },
        {
          id: 'q3-c',
          label: 'Quiero conocerlo antes de decidir',
          packId: null,
        },
      ],
    },
    {
      id: 'q4',
      question: '¿En qué etapa profesional estás?',
      options: [
        {
          id: 'q4-a',
          label: 'Recién me recibo o empiezo en un lugar nuevo',
          packId: 'integral',
          // La etapa pesa menos que cualquier respuesta sobre recursos: por sí sola no define el pack.
          peso: 0.5,
        },
        {
          id: 'q4-b',
          label: 'Ya atiendo y quiero ordenar mi consulta',
          packId: 'basico',
          peso: 0.5,
        },
        {
          id: 'q4-c',
          label: 'Ya atiendo y quiero renovar el material',
          packId: 'educativo',
          peso: 0.5,
        },
      ],
    },
  ] as QuizQuestion[],

  INDIVIDUAL_RESOURCES_BY_PACK: [
    {
      id: 'pack-basico-recursos',
      packName: 'Pack Básico (15 recursos)',
      resources: [
        { id: 'bas-1', name: 'Guías alimentarias' },
        { id: 'bas-2', name: 'Plato Harvard' },
        { id: 'bas-3', name: 'Guía de porciones y equivalencias' },
        { id: 'bas-4', name: 'Rotulado nutricional: Información, Ingredientes' },
        { id: 'bas-5', name: 'Alimentos de alta densidad calórica' },
        { id: 'bas-6', name: 'Fuentes de Proteínas' },
        { id: 'bas-7', name: 'Fuentes de Grasas' },
        { id: 'bas-8', name: 'Fuentes de Carbohidratos' },
        { id: 'bas-9', name: 'Kids: Comé el Arcoíris' },
        { id: 'bas-10', name: 'Plato saludable kids digital' },
        { id: 'bas-11', name: 'Guía de hidratación adecuada' },
        { id: 'bas-12', name: 'Escala de Bristol' },
        { id: 'bas-13', name: 'Guía de colación saludable' },
        { id: 'bas-14', name: 'Lista de compras digital' },
        { id: 'bas-15', name: 'Registro de síntomas' },
      ],
    },
    {
      id: 'pack-educativo-recursos',
      packName: 'Pack Educativo (22 recursos propios)',
      resources: [
        { id: 'edu-1', name: 'Fuentes de Hierro' },
        { id: 'edu-2', name: 'Fuentes de Sodio' },
        { id: 'edu-3', name: 'Fuentes de Calcio' },
        { id: 'edu-4', name: 'Fuentes de Magnesio' },
        { id: 'edu-5', name: 'Fuentes de Zinc' },
        { id: 'edu-6', name: 'Fuentes de Yodo' },
        { id: 'edu-7', name: 'Fuentes de Triptófano' },
        { id: 'edu-8', name: 'Fuentes de Selenio' },
        { id: 'edu-9', name: 'Fuentes de Vitamina B12' },
        { id: 'edu-10', name: 'Prebióticos' },
        { id: 'edu-11', name: 'Celiaquía y Premezclas sin TACC' },
        { id: 'edu-12', name: 'FODMAPs' },
        { id: 'edu-13', name: 'Inflamación crónica' },
        { id: 'edu-14', name: 'Hipercolesterolemia' },
        { id: 'edu-15', name: 'Hipertrigliceridemia' },
        { id: 'edu-16', name: 'Enfermedad renal' },
        { id: 'edu-17', name: 'Intolerancia a la lactosa' },
        { id: 'edu-18', name: 'Hígado graso' },
        { id: 'edu-19', name: 'SIBO' },
        { id: 'edu-20', name: 'Diabetes' },
        { id: 'edu-21', name: 'Hipertensión arterial' },
        { id: 'edu-22', name: 'Plato Bariátrico' },
      ],
    },
    {
      id: 'pack-integral-recursos',
      packName: 'Pack Integral (13 recursos propios)',
      resources: [
        { id: 'int-1', name: 'Plato Vegano' },
        { id: 'int-2', name: 'Plato Vegetariano' },
        {
          id: 'int-3',
          name: 'Vegetarianismo: frutas y hortalizas de estación',
        },
        { id: 'int-4', name: 'Vegetarianismo: nutrientes críticos' },
        {
          id: 'int-5',
          name: 'Vegetarianismo: plato veggie e ideas de menú',
        },
        { id: 'int-6', name: 'Vegetarianismo: complementación proteica' },
        { id: 'int-7', name: 'Vegetarianismo: Alimentos Fermentados' },
        {
          id: 'int-8',
          name: 'Guía Integral para el abordaje nutricional en el Ciclo Menstrual',
        },
        {
          id: 'int-9',
          name: 'Guía Integral para el abordaje nutricional en Entrenamiento',
        },
        {
          id: 'int-10',
          name: 'Guía Integral para el abordaje nutricional en Climaterio y Menopausia',
        },
        {
          id: 'int-11',
          name: 'Guía Integral para el abordaje nutricional en Lactancia materna y alimentación complementaria',
        },
        {
          id: 'int-12',
          name: 'Guía Integral para el abordaje nutricional en Embarazo',
        },
        {
          id: 'int-13',
          name: 'Guía Integral para el abordaje nutricional en Pediatría',
        },
      ],
    },
  ] as IndividualResourceGroup[],

  // Lista vacía por ahora: la sección Opiniones no se muestra hasta que Morena cargue testimonios con consentimiento escrito.
  TESTIMONIOS: [] as TestimonialItem[],

  // Casos ilustrativos con perfiles ficticios. No son testimonios ni opiniones de clientes.
  EXPERIENCIAS_USO: [
    {
      id: 'valentina-s',
      tipo: 'ilustrativo',
      iniciales: 'VS',
      nombre: 'Valentina S.',
      perfil: 'Nutrición clínica',
      ubicacion: 'Rosario, Santa Fe',
      texto:
        'La lista de compras digital me parece un recurso muy práctico para trasladar las recomendaciones nutricionales a la vida cotidiana de los consultantes. Es intuitiva, visual y fácil de personalizar.',
      herramienta: 'compras',
    },
    {
      id: 'camila-m',
      tipo: 'ilustrativo',
      iniciales: 'CM',
      nombre: 'Camila M.',
      perfil: 'Nutrición y salud digestiva',
      ubicacion: 'Córdoba, Argentina',
      texto:
        'El registro de síntomas, junto con la escala de Bristol y los gráficos de evolución, me parece especialmente útil para organizar la información y facilitar el seguimiento en consulta.',
      herramienta: 'sintomas',
    },
  ] as ExperienciaDeUso[],

  /*
   * Proceso de alta, en el orden real: lista de espera, verificación de matrícula, pago por transferencia y acceso.
   * No promete plazos de activación, porque no están definidos.
   */
  ACCESS_STEPS: [
    {
      titulo: 'Sumate a la lista de espera',
      texto: 'Completá el formulario con tus datos y el pack que te interesa.',
    },
    {
      titulo: 'Verificación profesional',
      texto: 'Morena verifica tu matrícula profesional.',
    },
    {
      titulo: 'Realizá el pago',
      texto: 'Aboná tu membresía mediante transferencia bancaria.',
    },
    {
      titulo: 'Accedé a tus recursos',
      texto:
        'Una vez habilitado tu acceso, ingresá a tu panel y explorá las herramientas de tu pack.',
    },
  ],

  SHOPPING_CATEGORIES: [
    'Frutas y verduras',
    'Cereales',
    'Carnes y huevos',
    'Lácteos',
    'Legumbres',
    'Grasas y aceites',
    'Condimentos',
  ],

  ALIMENTOS_REVISADOS: false,

  ALIMENTOS: {
    sourcesFooter:
      'Fuentes: ANMAT y Guías Alimentarias para la Población Argentina.',
    sourcesDetail: {
      GAPA: 'Guías Alimentarias para la Población Argentina, Ministerio de Salud de la Nación, https://argentina.gob.ar/salud/alimentacion-saludable/grafico',
      ANMAT_CELIAQUIA:
        'https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/celiaquía',
      LIAL: 'Listado Integrado de Alimentos Libres de Gluten, https://listadoalg.anmat.gob.ar/Home',
      ANMAT_SAL:
        'https://www.argentina.gob.ar/anmat/comunidad/informacion-de-interes-para-tu-salud/sal',
    },
    meals: [
      { code: 'D' as MealCode, label: 'Desayuno' },
      { code: 'A' as MealCode, label: 'Almuerzo' },
      { code: 'M' as MealCode, label: 'Merienda' },
      { code: 'C' as MealCode, label: 'Cena' },
    ],
    foodGroups: [
      {
        id: 'frutas_verduras',
        label: 'Frutas y verduras',
        color: '#5F6B31',
      },
      {
        id: 'cereales_papa_legumbres',
        label: 'Cereales, papa y legumbres',
        color: '#F1B85F',
      },
      {
        id: 'lacteos',
        label: 'Lácteos',
        color: '#E6E8C8',
        hasBorder: true,
      },
      {
        id: 'carnes_huevos',
        label: 'Carnes y huevos',
        color: '#932741',
      },
      {
        id: 'grasas_frutos_semillas',
        label: 'Grasas, frutos secos y semillas',
        color: '#1F4036',
      },
    ] as FoodGroupMeta[],
    categories: [
      'Frutas y verduras',
      'Cereales, papa y legumbres',
      'Lácteos',
      'Carnes y huevos',
      'Grasas, frutos secos y semillas',
      'Almacén',
    ] as CommonFoodItem['category'][],
    approaches: [
      {
        id: 'sin_tacc',
        label: 'Sin TACC',
        excludesTags: ['gluten'],
        note: 'Los alimentos envasados se eligen con el símbolo oficial sin gluten y figurando en el LIAL de ANMAT: https://listadoalg.anmat.gob.ar/Home. El límite es de 10 mg de gluten por kg. Almacenalos en envases cerrados, separados de los que tienen gluten. Ante la duda sobre un producto, no lo compres. Elegí también el arroz, las legumbres y las harinas envasados con el símbolo y dentro del LIAL.',
      },
      {
        id: 'vegetariano',
        label: 'Vegetariano',
        excludesTags: ['carne', 'pescado'],
        note: '[COMPLETAR] nota profesional sobre nutrientes críticos y suplementación.',
      },
      {
        id: 'proteico',
        label: 'Proteico',
        excludesTags: [],
        requiresDishMark: 'proteico',
        note: '',
      },
    ] as ApproachDefinition[],
    commonFoods: [
      {
        id: 'frutas-estacion',
        canonicalKey: 'frutas-estacion',
        name: 'Frutas de estación',
        category: 'Frutas y verduras',
        group: 'frutas_verduras',
        meals: ['D', 'A', 'M', 'C'],
        tags: [],
        source: 'GAPA mensaje 3',
      },
      {
        id: 'verduras-crudas-cocidas',
        canonicalKey: 'verduras-crudas-cocidas',
        name: 'Verduras crudas y cocidas',
        category: 'Frutas y verduras',
        group: 'frutas_verduras',
        meals: ['A', 'C'],
        tags: [],
        source: 'GAPA mensaje 3',
      },
      {
        id: 'pan-integral',
        canonicalKey: 'pan-integral',
        name: 'Pan integral',
        category: 'Cereales, papa y legumbres',
        group: 'cereales_papa_legumbres',
        meals: ['D', 'M', 'A', 'C'],
        tags: ['gluten'],
        source: 'GAPA mensaje 8',
      },
      {
        id: 'avena',
        canonicalKey: 'avena',
        name: 'Avena',
        category: 'Cereales, papa y legumbres',
        group: 'cereales_papa_legumbres',
        meals: ['D', 'M'],
        tags: ['gluten'],
        source:
          'GAPA mensaje 8. La avena figura como TACC en la guía de Defensa del Consumidor',
      },
      {
        id: 'arroz',
        canonicalKey: 'arroz',
        name: 'Arroz',
        category: 'Cereales, papa y legumbres',
        group: 'cereales_papa_legumbres',
        meals: ['A', 'C'],
        tags: [],
        source: '[VERIFICAR] fuente propia, confirmar libre de gluten',
      },
      {
        id: 'fideos',
        canonicalKey: 'fideos',
        name: 'Fideos',
        category: 'Cereales, papa y legumbres',
        group: 'cereales_papa_legumbres',
        meals: ['A', 'C'],
        tags: ['gluten'],
        source: 'GAPA mensaje 8',
      },
      {
        id: 'papa-batata-choclo-mandioca',
        canonicalKey: 'papa-batata-choclo-mandioca',
        name: 'Papa, batata, choclo o mandioca',
        category: 'Cereales, papa y legumbres',
        group: 'cereales_papa_legumbres',
        meals: ['A', 'C'],
        tags: [],
        source: 'GAPA mensaje 8',
      },
      {
        id: 'legumbres',
        canonicalKey: 'legumbres',
        name: 'Lentejas, garbanzos, porotos o arvejas',
        category: 'Cereales, papa y legumbres',
        group: 'cereales_papa_legumbres',
        meals: ['A', 'C'],
        tags: [],
        source: 'GAPA mensaje 8',
      },
      {
        id: 'leche',
        canonicalKey: 'leche',
        name: 'Leche',
        category: 'Lácteos',
        group: 'lacteos',
        meals: ['D', 'M'],
        tags: [],
        source: 'GAPA mensaje 6',
      },
      {
        id: 'yogur',
        canonicalKey: 'yogur',
        name: 'Yogur',
        category: 'Lácteos',
        group: 'lacteos',
        meals: ['D', 'M'],
        tags: [],
        source: 'GAPA mensaje 6',
      },
      {
        id: 'queso-blando',
        canonicalKey: 'queso-blando',
        name: 'Queso blando',
        category: 'Lácteos',
        group: 'lacteos',
        meals: ['D', 'M', 'A', 'C'],
        tags: [],
        source: 'GAPA mensaje 6 y ANMAT sal',
      },
      {
        id: 'carne-vacuna-magra',
        canonicalKey: 'carne-vacuna-magra',
        name: 'Carne vacuna magra',
        category: 'Carnes y huevos',
        group: 'carnes_huevos',
        meals: ['A', 'C'],
        tags: ['carne'],
        source: 'GAPA mensaje 7',
      },
      {
        id: 'pollo-pavo',
        canonicalKey: 'pollo-pavo',
        name: 'Pollo o pavo',
        category: 'Carnes y huevos',
        group: 'carnes_huevos',
        meals: ['A', 'C'],
        tags: ['carne'],
        source: 'GAPA mensaje 7',
      },
      {
        id: 'pescado',
        canonicalKey: 'pescado',
        name: 'Pescado',
        category: 'Carnes y huevos',
        group: 'carnes_huevos',
        meals: ['A', 'C'],
        tags: ['pescado'],
        source: 'GAPA mensaje 7',
      },
      {
        id: 'huevo',
        canonicalKey: 'huevo',
        name: 'Huevo',
        category: 'Carnes y huevos',
        group: 'carnes_huevos',
        meals: ['D', 'M', 'A', 'C'],
        tags: [],
        source: 'GAPA mensaje 7',
      },
      {
        id: 'fiambres-embutidos',
        canonicalKey: 'fiambres-embutidos',
        name: 'Fiambres y embutidos',
        category: 'Carnes y huevos',
        group: 'carnes_huevos',
        meals: ['D', 'M', 'A', 'C'],
        tags: ['carne'],
        source: 'ANMAT sal',
      },
      {
        id: 'aceite-crudo',
        canonicalKey: 'aceite-crudo',
        name: 'Aceite crudo',
        category: 'Grasas, frutos secos y semillas',
        group: 'grasas_frutos_semillas',
        meals: ['A', 'C'],
        tags: [],
        source: 'GAPA mensaje 9',
      },
      {
        id: 'frutos-secos-semillas',
        canonicalKey: 'frutos-secos-semillas',
        name: 'Frutos secos o semillas sin sal',
        category: 'Grasas, frutos secos y semillas',
        group: 'grasas_frutos_semillas',
        meals: ['D', 'M'],
        tags: [],
        source: 'GAPA mensaje 9',
      },
      {
        id: 'azucar',
        canonicalKey: 'azucar',
        name: 'Azúcar',
        category: 'Almacén',
        group: null,
        meals: ['D', 'M'],
        tags: [],
        source: 'GAPA mensaje 5',
      },
      {
        id: 'mermelada-dulce',
        canonicalKey: 'mermelada-dulce',
        name: 'Mermelada o dulce',
        category: 'Almacén',
        group: null,
        meals: ['D', 'M'],
        tags: [],
        source: 'GAPA mensaje 5',
      },
      {
        id: 'caldos-sopas-conservas',
        canonicalKey: 'caldos-sopas-conservas',
        name: 'Caldos, sopas y conservas',
        category: 'Almacén',
        group: null,
        meals: ['A', 'C'],
        tags: [],
        source: 'ANMAT sal y GAPA mensaje 4',
      },
      {
        id: 'condimentos-con-sal',
        canonicalKey: 'condimentos-con-sal',
        name: 'Condimentos de uso diario, con sal',
        category: 'Almacén',
        group: null,
        meals: ['A', 'C'],
        tags: [],
        source: 'ANMAT sal',
      },
    ] as CommonFoodItem[],
    substitutes: [
      {
        id: 'sub-premezcla-sin-tacc',
        canonicalKey: 'sub-premezcla-sin-tacc',
        name: 'Premezcla sin TACC, para pan, pizza o masas',
        meals: ['D', 'M', 'A', 'C'],
        requiredApproaches: ['sin_tacc'],
        replacesKeys: [],
        onlyWithApproach: 'sin_tacc',
        group: 'cereales_papa_legumbres',
        tags: [],
        source: 'ANMAT celiaquía. Con símbolo oficial y dentro del LIAL',
      },
      {
        id: 'sub-pan-sin-tacc',
        canonicalKey: 'sub-pan-sin-tacc',
        name: 'Pan sin TACC',
        meals: ['D', 'M', 'A', 'C'],
        requiredApproaches: ['sin_tacc'],
        replacesKeys: ['pan-integral'],
        group: 'cereales_papa_legumbres',
        tags: [],
        source: 'ANMAT celiaquía. Con símbolo oficial y dentro del LIAL',
      },
      {
        id: 'sub-fideos-sin-tacc',
        canonicalKey: 'sub-fideos-sin-tacc',
        name: 'Fideos sin TACC',
        meals: ['A', 'C'],
        requiredApproaches: ['sin_tacc'],
        replacesKeys: ['fideos'],
        group: 'cereales_papa_legumbres',
        tags: [],
        source: 'ANMAT celiaquía. Con símbolo oficial y dentro del LIAL',
      },
      {
        id: 'sub-avena-sin-tacc',
        canonicalKey: 'sub-avena-sin-tacc',
        name: 'Avena sin TACC',
        meals: ['D', 'M'],
        requiredApproaches: ['sin_tacc'],
        replacesKeys: ['avena'],
        group: 'cereales_papa_legumbres',
        tags: [],
        source: 'ANMAT celiaquía. Solo con símbolo oficial y dentro del LIAL',
      },
      {
        id: 'sub-tofu',
        canonicalKey: 'sub-tofu',
        name: 'Tofu',
        meals: ['A', 'C'],
        requiredApproaches: ['vegetariano'],
        replacesKeys: ['carne-vacuna-magra', 'pollo-pavo', 'pescado'],
        group: 'cereales_papa_legumbres',
        tags: [],
        source: '[VERIFICAR] fuente propia · [VERIFICAR] grupo del tofu',
      },
    ] as SubstituteFoodItem[],
  },

  PLATOS: [
    {
      id: 'plato-tostadas-queso-fruta',
      name: 'Tostadas con queso y fruta',
      meals: ['D', 'M'],
      ingredientKeys: ['pan-integral', 'queso-blando', 'frutas-estacion'],
    },
    {
      id: 'plato-yogur-avena-frutos',
      name: 'Yogur con avena y frutos secos',
      meals: ['D', 'M'],
      ingredientKeys: [
        'yogur',
        'avena',
        'frutos-secos-semillas',
        'frutas-estacion',
      ],
      proteico: true,
    },
    {
      id: 'plato-huevo-tostadas',
      name: 'Huevo con tostadas',
      meals: ['D', 'M'],
      ingredientKeys: ['huevo', 'pan-integral', 'aceite-crudo'],
      proteico: true,
    },
    {
      id: 'plato-leche-avena-fruta',
      name: 'Leche con avena y fruta',
      meals: ['D', 'M'],
      ingredientKeys: ['leche', 'avena', 'frutas-estacion'],
    },
    {
      id: 'plato-yogur-fruta-semillas',
      name: 'Yogur con fruta y semillas',
      meals: ['M'],
      ingredientKeys: ['yogur', 'frutas-estacion', 'frutos-secos-semillas'],
      proteico: true,
    },
    {
      id: 'plato-pan-queso-mermelada',
      name: 'Pan con queso y mermelada',
      meals: ['M'],
      ingredientKeys: ['pan-integral', 'queso-blando', 'mermelada-dulce'],
    },
    {
      id: 'plato-tostada-huevo-verduras',
      name: 'Tostada con huevo y verduras',
      meals: ['D', 'M'],
      ingredientKeys: ['pan-integral', 'huevo', 'verduras-crudas-cocidas'],
      proteico: true,
    },
    {
      id: 'plato-tostadas-premezcla-sin-tacc',
      name: 'Tostadas de premezcla sin TACC con queso y fruta',
      meals: ['D', 'M'],
      ingredientKeys: [
        'sub-premezcla-sin-tacc',
        'queso-blando',
        'frutas-estacion',
      ],
      onlyWithApproach: 'sin_tacc',
    },
    {
      id: 'plato-pollo-arroz-verduras',
      name: 'Pollo con arroz y verduras',
      meals: ['A', 'C'],
      ingredientKeys: [
        'pollo-pavo',
        'arroz',
        'verduras-crudas-cocidas',
        'aceite-crudo',
        'condimentos-con-sal',
      ],
      proteico: true,
    },
    {
      id: 'plato-lentejas-arroz-verduras',
      name: 'Lentejas con arroz y verduras',
      meals: ['A', 'C'],
      ingredientKeys: [
        'legumbres',
        'arroz',
        'verduras-crudas-cocidas',
        'aceite-crudo',
      ],
      proteico: true,
    },
    {
      id: 'plato-carne-papa-ensalada',
      name: 'Carne magra con papa y ensalada',
      meals: ['A', 'C'],
      ingredientKeys: [
        'carne-vacuna-magra',
        'papa-batata-choclo-mandioca',
        'verduras-crudas-cocidas',
        'aceite-crudo',
        'condimentos-con-sal',
      ],
      proteico: true,
    },
    {
      id: 'plato-fideos-verduras-queso',
      name: 'Fideos con verduras y queso',
      meals: ['A', 'C'],
      ingredientKeys: [
        'fideos',
        'verduras-crudas-cocidas',
        'queso-blando',
        'aceite-crudo',
      ],
    },
    {
      id: 'plato-pescado-papa-verduras',
      name: 'Pescado con papa y verduras',
      meals: ['A', 'C'],
      ingredientKeys: [
        'pescado',
        'papa-batata-choclo-mandioca',
        'verduras-crudas-cocidas',
        'aceite-crudo',
        'condimentos-con-sal',
      ],
      proteico: true,
    },
    {
      id: 'plato-tortilla-huevo-verduras',
      name: 'Tortilla de huevo y verduras',
      meals: ['A', 'C'],
      ingredientKeys: [
        'huevo',
        'verduras-crudas-cocidas',
        'papa-batata-choclo-mandioca',
        'aceite-crudo',
      ],
      proteico: true,
    },
    {
      id: 'plato-pizza-premezcla-sin-tacc',
      name: 'Pizza casera de premezcla sin TACC con queso y verduras',
      meals: ['A', 'C'],
      ingredientKeys: [
        'sub-premezcla-sin-tacc',
        'queso-blando',
        'verduras-crudas-cocidas',
      ],
      onlyWithApproach: 'sin_tacc',
    },
  ] as DishItem[],

  /*
   * Preguntas frecuentes, agrupadas por tema. Las respuestas describen solo lo que la plataforma hace hoy y las
   * condiciones reales de contratación. Las condiciones de contratación son la fuente de las políticas.
   */
  FAQ_ITEMS: [
    {
      group: 'Funcionamiento de la plataforma',
      question: '¿Para quién es la membresía?',
      answer:
        'Nació para profesionales de la nutrición y también está orientada a otros profesionales de la salud. Antes de habilitar tu acceso, Morena verifica tu matrícula profesional.',
    },
    {
      group: 'Funcionamiento de la plataforma',
      question: '¿Cómo funciona el acceso mensual?',
      answer:
        'La membresía es mensual. Cuando Morena verifica tu matrícula y vos pagás por transferencia bancaria, se habilita tu acceso. El acceso rige hasta la fecha hasta la que figura pagado.',
    },
    {
      group: 'Funcionamiento de la plataforma',
      question: '¿Necesito instalar alguna aplicación?',
      answer:
        'No. Los recursos se abren en el navegador, dentro de esta plataforma, y el ingreso es con una cuenta de Google. El Pack Integral suma el acceso a Calendu, un servicio de terceros que tiene su propia aplicación.',
    },
    {
      group: 'Demostración y elección de packs',
      question: '¿Qué incluye cada pack?',
      answer:
        'El Pack Básico tiene 15 recursos digitales por $40.000 por mes. El Pack Educativo suma 22 recursos propios a los del Básico, 37 en total, por $80.000 por mes. El Pack Integral suma 13 recursos propios a los del Educativo, 50 en total, por $160.000 por mes, y agrega el acceso a Calendu como beneficio exclusivo. Calendu es una aplicación externa de gestión de turnos y no se cuenta entre los 50 recursos.',
    },
    {
      group: 'Demostración y elección de packs',
      question: '¿Qué incluye la gestión de turnos con Calendu?',
      answer:
        'Es un beneficio exclusivo del Pack Integral y su activación está asociada a la adquisición del pack. No tiene cargos adicionales por consultante dentro del modelo comercial propuesto y, si querés cambiar de pack, podés solicitarlo mediante contacto directo. Calendu es una aplicación externa y no se cuenta entre los 50 recursos digitales.',
    },
    {
      group: 'Demostración y elección de packs',
      question: '¿Puedo probar las herramientas antes de sumarme?',
      answer:
        'Sí. En la sección «Probá dos herramientas antes de sumarte» podés usar la Lista de compras digital y el Registro de síntomas dentro de esta misma página, sin crear una cuenta.',
    },
    {
      group: 'Demostración y elección de packs',
      question: '¿Qué pack me conviene?',
      answer:
        'Respondé el cuestionario «Encontrá tu pack» y mirá cómo se suman los packs en la comparación. Si necesitás pocos recursos, armá tu selección en «¿Necesitás solo algunos recursos?» y la página te indica si algún pack incluye lo que elegiste y cuánto costaría cada opción.',
    },
    {
      group: 'Recursos individuales',
      question: '¿Puedo comprar un recurso solo?',
      answer:
        'Sí. Cada recurso cuesta $10.000 por mes. Podés armar tu selección en «¿Necesitás solo algunos recursos?».',
    },
    {
      group: 'Uso profesional',
      question: '¿Tengo que pagar un adicional por cada consultante?',
      answer:
        'No. El valor corresponde a tu membresía mensual y al acceso a los recursos incluidos en el pack contratado. Podés utilizarlos como apoyo durante tus consultas profesionales y, si querés, darles acceso a tus consultantes desde tu panel para que los vean para uso propio mientras tu membresía esté activa. Eso no tiene un costo adicional. Los accesos de consultantes son personales y no autorizan a distribuir los recursos.',
    },
    {
      group: 'Uso profesional',
      question: '¿Puedo imprimir o descargar los recursos?',
      answer:
        'No. Los recursos viven dentro de la plataforma y no se descargan ni se imprimen. La excepción es el resumen de tu propio Registro de síntomas, que podés imprimir o guardar como PDF para llevarlo a la consulta.',
    },
    {
      group: 'Acceso y pago',
      question: '¿Cómo pago?',
      answer:
        'Por transferencia bancaria, después de que Morena verifique tu matrícula.',
    },
    {
      group: 'Cambios y baja',
      question: '¿Puedo cambiar de pack?',
      answer:
        'Sí. Podés solicitar un cambio de pack a través de nuestros canales de contacto. Te informaremos las condiciones correspondientes antes de realizar el cambio.',
    },
    {
      group: 'Cambios y baja',
      question: '¿Qué pasa si me doy de baja?',
      answer:
        'Se restringe tu acceso a los recursos. Para dejar de contratar alcanza con no pagar el mes siguiente.',
    },
    {
      group: 'Privacidad',
      question: '¿Alguien ve lo que escribo o elijo en las herramientas?',
      answer:
        'Lo que registrás en las herramientas se guarda en este navegador y no se envía a ningún servidor. Si otra persona usa el mismo dispositivo y navegador, puede verlo, y si borrás los datos del navegador se pierden. Podés eliminar tus registros cuando quieras desde la herramienta.',
    },
    {
      group: 'Privacidad',
      question: '¿Cómo se tratan los datos que dejo en el formulario?',
      answer:
        'Se usan para gestionar tu solicitud y contactarte sobre el acceso a la plataforma. El formulario se aloja en Google Forms y no pide datos clínicos de tus consultantes. La política de privacidad, que podés leer desde el pie de esta página, distingue los datos del formulario, los del acceso con Firebase y los que las herramientas guardan en tu navegador.',
    },
    {
      group: 'Devoluciones y facturación',
      question: '¿Hay devolución o factura?',
      answer:
        'Una vez habilitado tu acceso no hay devoluciones, salvo una falla técnica que impida el acceso y no se resuelva en 48 horas hábiles. Se emite Factura C al correo registrado. Las condiciones completas están en Condiciones de contratación. Para reclamos: Defensa del Consumidor, https://autogestion.produccion.gob.ar/consumidores El Sitio tiene botón de arrepentimiento, en el pie de la página.',
    },
  ],

  LEGAL_NOTICE: {
    title: 'AVISO LEGAL Y TÉRMINOS DE USO',
    updatedAt: 'Última actualización: 9 de diciembre de 2026',
    sections: [
      {
        title: '1. Datos del titular',
        paragraphs: [
          'El presente sitio web, Herramientas Nutricionales, en adelante el Sitio ({{URL_DEL_SITIO}}), es propiedad y está gestionado por la Lic. Morena Machado, Licenciada en Nutrición, Matrícula Profesional N.º 21267 otorgada por el Colegio de Graduados en Nutrición de la Provincia de Santa Fe (2.ª Circunscripción, Rosario), con domicilio profesional en la ciudad de Rosario, Provincia de Santa Fe, República Argentina, CUIT N.º 27-40905029-3, correo electrónico de contacto laramorenamachado@gmail.com y WhatsApp +54 9 341 601 6149.',
        ],
      },
      {
        title: '2. Objeto del Sitio y alcance educativo',
        paragraphs: [
          'El Sitio ofrece a profesionales de la nutrición y a sus consultantes recursos visuales y educativos sobre alimentación, listos para usar en consulta: guías y láminas digitales, platos nutricionales digitales, guías por nutriente, por patología y por etapa de la vida, y herramientas interactivas (en adelante, los Materiales). El acceso es por membresía mensual, en packs o en recursos individuales, y lo otorga la titular después de verificar la matrícula del profesional y la transferencia.',
          'Descargo de responsabilidad profesional:',
        ],
        bullets: [
          'Fines educativos: Todos los Materiales tienen carácter informativo, divulgativo y de educación alimentaria general.',
          'No constituyen consulta ni tratamiento: El acceso a los Materiales no constituye una consulta nutricional ni reemplaza la evaluación, el diagnóstico, la prescripción dietoterápica o el seguimiento individualizado de un Licenciado en Nutrición o de un médico habilitado.',
          'Responsabilidad del profesional: Los Materiales son una herramienta de apoyo. El profesional que los usa en su consulta decide cuáles elegir, los adecúa a cada persona y es responsable de la atención que brinda.',
          'Particularidades individuales: Los contenidos generales no se adecuan a todas las personas, por ejemplo con patologías previas, alergias, intolerancias o requerimientos clínicos específicos. Ante cualquier duda sobre su salud, consulte siempre de manera presencial o virtual con un profesional matriculado.',
          'Servicios de terceros: El Pack Integral incluye acceso a Calendu, un servicio de terceros. Sus condiciones, sus precios y el tratamiento de los datos que cargues allí son los de Calendu. La titular no accede ni administra esos datos.',
        ],
      },
      {
        title: '3. Propiedad intelectual y licencia de uso',
        paragraphs: [
          'La totalidad de los contenidos del Sitio, incluyendo especialmente las guías y láminas digitales, platos nutricionales digitales, ilustraciones, diseños gráficos, textos, logotipos y estructura web, son obra y propiedad intelectual exclusiva de la Lic. Morena Machado y están protegidos por la Ley N.º 11.723 de Propiedad Intelectual de la República Argentina y por los tratados internacionales vigentes.',
        ],
        bullets: [
          'Uso permitido: Se concede al usuario con alta vigente una licencia personal, no exclusiva e intransferible, por el tiempo de su membresía, para ver los Materiales dentro del Sitio y mostrarlos a sus consultantes en su práctica profesional. Los consultantes invitados por un profesional los ven solo para uso propio y mientras esté vigente la membresía de quien los invitó.',
          'Forma de acceso: Los Materiales se ven solo dentro del Sitio, con una marca de agua que muestra el correo de cada usuario. No se pueden descargar, imprimir ni compartir. Las medidas técnicas frenan el uso casual y no impiden una captura de pantalla, que también está prohibida.',
          'Prohibiciones: Queda prohibida la reproducción total o parcial, la reventa, la distribución, la edición, la eliminación de la firma, el logotipo o la marca de agua, la atribución de autoría y el uso compartido de la cuenta, sin autorización previa, expresa y por escrito de su titular.',
          'Créditos: Cada Material lleva la firma de la autora: Lic. Morena Machado, Mat. N.º 21267, @licmorenamachado. La firma debe permanecer intacta.',
        ],
      },
      {
        id: 'politica-de-privacidad',
        title: '4. Datos personales (política de privacidad)',
        paragraphs: [
          'Herramientas Nutricionales tiene como finalidad facilitar la planificación alimentaria, la organización de compras y el registro de información vinculada al seguimiento nutricional. Los datos proporcionados mediante los formularios de contacto se utilizan para responder consultas y gestionar solicitudes relacionadas con las herramientas ofrecidas. En esta versión académica no deben introducirse datos personales sensibles ni información clínica identificable de pacientes reales. El tratamiento de datos personales en una futura implementación comercial deberá adecuarse a la Ley Nacional 25.326 de Protección de Datos Personales de la República Argentina. Se distinguen tres tipos de datos según dónde se tratan: los del formulario de lista de espera, los del acceso con cuenta y los que las herramientas guardan en tu navegador.',
        ],
        bullets: [
          'Formulario de lista de espera (Google Forms): Si completás el formulario, que se aloja en Google Forms, se registran tu nombre y apellido, correo electrónico, profesión, número de matrícula, pack de interés, recursos individuales si corresponde y tu consentimiento para el tratamiento de los datos. Se usan para gestionar tu solicitud y contactarte sobre el acceso a la plataforma. La inscripción no es una compra, no implica un pago y no activa una membresía. El formulario no solicita datos clínicos de consultantes.',
          'Acceso y gestión de cuentas (Firebase): El ingreso es con una cuenta de Google y lo habilita la titular con un alta manual. Se guardan correo, rol, pack o recursos contratados, matrícula (solo profesionales), estado, fechas de pago y vencimiento y fecha de aceptación de este aviso. El correo de los consultantes lo carga el profesional que los invita. Google, por Firebase, procesa estos datos.',
          'Herramientas interactivas (almacenamiento local del navegador): La Lista de compras digital y el Registro de síntomas guardan lo que cargás en tu dispositivo. El Sitio no recopila ni almacena en sus servidores datos de salud, como historial clínico, peso o patologías. Lo que escribís en las herramientas interactivas, incluidas las condiciones que elegís en la lista de compras para filtrar alimentos, se guarda solo en tu dispositivo, en el almacenamiento local de tu navegador. No se envía a ningún servidor ni la titular tiene acceso a esos datos. Quien use el mismo dispositivo y navegador puede verlos, y si borrás el almacenamiento del navegador se pierden. Podés borrarlos cuando quieras con el botón Borrar todo.',
          'Avisos de nuevos materiales: Si tildás la casilla opcional del primer ingreso, la titular te envía por correo avisos de nuevos materiales. La casilla no condiciona el acceso. Podés retirar tu consentimiento cuando quieras escribiendo a laramorenamachado@gmail.com.',
          'Confidencialidad: Los datos no se venden ni se ceden a terceros. Google actúa como proveedor del servicio.',
          'Conservación: Los datos se conservan durante 6 meses desde la baja y después se suprimen.',
          'Cookies y almacenamiento: El Sitio no usa cookies de seguimiento, analítica ni publicidad. Carga tipografías desde Google Fonts y guarda en tu dispositivo lo que escribís en las herramientas. La sesión de inicio de sesión se guarda en el navegador.',
          'Derechos del titular: Podés ejercer en cualquier momento tus derechos de acceso, rectificación, actualización o supresión enviando un mensaje a laramorenamachado@gmail.com.',
          'Órgano de control: La Agencia de Acceso a la Información Pública (AAIP), en su carácter de Órgano de Control de la Ley N.º 25.326, atiende las denuncias y reclamos de quienes vean afectados sus derechos por incumplimiento de las normas de protección de datos personales.',
        ],
      },
      {
        title: '5. Legislación aplicable y jurisdicción',
        paragraphs: [
          'El presente Aviso Legal se rige por las leyes de la República Argentina. Para cualquier controversia derivada de la interpretación, validez o cumplimiento de estos términos, la titular y el usuario se someten a la jurisdicción de los Tribunales Ordinarios de la ciudad de Rosario, Provincia de Santa Fe.',
        ],
      },
      {
        id: 'terminos-y-condiciones',
        title: '6. Términos y condiciones',
        paragraphs: [
          'Herramientas Nutricionales ofrece recursos digitales destinados a complementar la práctica profesional de la nutrición y facilitar la organización de las recomendaciones alimentarias y el seguimiento de los consultantes.',
          'Las herramientas están diseñadas como recursos de apoyo y no sustituyen la evaluación nutricional individualizada ni el criterio profesional.',
          'El acceso y las funcionalidades de cada herramienta dependerán del pack seleccionado.',
          'Los precios, beneficios y condiciones comerciales no operativas corresponden al modelo de negocio representado en este proyecto académico.',
        ],
      },
      {
        id: 'cambios-y-devoluciones',
        title: '7. Política de cambios y devoluciones',
        paragraphs: [
          'Los cambios de pack podrán solicitarse mediante los canales de contacto disponibles.',
          'Las solicitudes de devolución o los inconvenientes relacionados con el acceso y funcionamiento de las herramientas serán gestionados mediante contacto directo.',
          'En una futura implementación comercial, estas condiciones deberán ajustarse a la normativa de defensa del consumidor aplicable, sin limitar los derechos reconocidos legalmente.',
          'Esta política representa una propuesta comercial dentro de la simulación académica.',
        ],
      },
      {
        id: 'responsabilidad-profesional',
        title: '8. Aviso de responsabilidad profesional',
        paragraphs: [
          'La lista de compras digital, el registro de síntomas, la escala de Bristol y los gráficos de evolución constituyen herramientas complementarias para la práctica nutricional.',
          'No realizan diagnósticos, no prescriben tratamientos y no sustituyen la atención de un profesional de la salud.',
          'La interpretación de los registros y la adecuación de las recomendaciones alimentarias corresponden al profesional responsable.',
        ],
      },
    ] as LegalSectionBlock[],
  },

  TERMS_OF_CONTRACT: {
    title: 'CONDICIONES DE CONTRATACIÓN',
    updatedAt: 'Última actualización: 9 de diciembre de 2026',
    bullets: [
      'Precio: cada pack y cada recurso individual se paga por mes, con los precios de la configuración.',
      'Pago: por transferencia bancaria, fuera del Sitio. Después de verificar la matrícula y la transferencia, la titular da el alta.',
      'Vencimiento: el acceso termina en la fecha de pagado hasta, sin plazo de gracia.',
      'Baja: No hay renovación automática. Para dejar de contratar alcanza con no pagar el mes siguiente. El acceso rige hasta la fecha de pagado hasta.',
      'Política de reembolsos y derecho de arrepentimiento: Debido a la naturaleza digital de los recursos ofrecidos en este Sitio, y conforme al artículo 1116 inciso b) del Código Civil y Comercial de la Nación, una vez que el usuario realiza el pago y se habilita su acceso, no se admiten cambios, cancelaciones ni devoluciones de dinero. El usuario acepta expresamente esta condición antes de pagar. Solo se realiza el reintegro si existe una falla técnica comprobable imputable al Sitio que impide el acceso al recurso contratado y no se resuelve en un plazo de 48 horas hábiles. Esto no limita el uso del BOTÓN DE ARREPENTIMIENTO del Sitio.',
      'Precios, medios de pago y facturación: Todos los precios publicados en el Sitio están expresados en pesos argentinos (ARS) e incluyen los impuestos aplicables. Se pagan por mes, por transferencia bancaria, fuera del Sitio. Una vez acreditado el pago, se emite el comprobante fiscal electrónico (Factura C) conforme a la normativa de ARCA, y se envía al correo electrónico registrado por el usuario.',
      'Reclamos: Para reclamos, ingresá a https://autogestion.produccion.gob.ar/consumidores.',
    ],
  },
} as const;

export function formatArsPrice(amount: number): string {
  return `$${amount.toLocaleString('es-AR')} por mes`;
}

export function formatArsAmount(amount: number): string {
  return `$${amount.toLocaleString('es-AR')}`;
}

export const PACK_BASICO_RESOURCE_TITLES: string[] =
  CONFIG.INDIVIDUAL_RESOURCES_BY_PACK[0].resources.map((r) => r.name);

export const PACK_EDUCATIVO_OWN_RESOURCE_TITLES: string[] =
  CONFIG.INDIVIDUAL_RESOURCES_BY_PACK[1].resources.map((r) => r.name);

export const PACK_INTEGRAL_OWN_RESOURCE_TITLES: string[] =
  CONFIG.INDIVIDUAL_RESOURCES_BY_PACK[2].resources.map((r) => r.name);

export const ALL_INDIVIDUAL_RESOURCE_OPTIONS: {
  id: string;
  packName: string;
  title: string;
}[] = CONFIG.INDIVIDUAL_RESOURCES_BY_PACK.flatMap((group) =>
  group.resources.map((r) => ({
    id: r.id,
    packName: group.packName,
    title: r.name,
  }))
);

