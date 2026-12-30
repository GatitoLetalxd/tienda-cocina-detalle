import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { openDatabase, runTransaction, toPlain } from '../db/connection.js';
import { ensureInitialAdmin } from '../services/auth.js';
import { processAndSaveImage } from '../services/images.js';

interface SeedCategory {
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

interface SeedVariant {
  key: string;
  label: string;
  sku: string;
  dimensions_label?: string;
}

interface SeedImage {
  file: string;
  alt: string;
  variantKey?: string;
  isPrimary?: boolean;
}

interface SeedProduct {
  slug: string;
  categorySlug: string;
  name: string;
  subtitle: string;
  description: string;
  material: string;
  presentation: string;
  dimensions_label?: string;
  sku: string;
  is_featured: boolean;
  sort_order: number;
  case_units?: number | null;
  variants?: SeedVariant[];
  images: SeedImage[];
}

const CATEGORIES: SeedCategory[] = [
  {
    slug: 'tazas-y-sets-de-cafe',
    name: 'Tazas y sets de café',
    description: 'Tazas sueltas y juegos en caja para café, té o para regalar.',
    sort_order: 1,
  },
  {
    slug: 'vasos-y-copitas',
    name: 'Vasos y copitas',
    description: 'Vasos Cristar por unidad o docena, copitas para brindis y copitas shot.',
    sort_order: 2,
  },
  {
    slug: 'chops-y-jarros',
    name: 'Chops y jarros',
    description: 'Chops labrados y estampados en caja con ventana, listos para regalar.',
    sort_order: 3,
  },
  {
    slug: 'bowls-y-ensaladeras',
    name: 'Bowls y ensaladeras',
    description: 'Bowls de vidrio tallado y juegos Maxim para ensaladas, frutas o postres.',
    sort_order: 4,
  },
  {
    slug: 'jarras-y-frascos',
    name: 'Jarras y frascos',
    description: 'Jarras de vidrio de 1 litro y frascos con tapa hermética.',
    sort_order: 5,
  },
  {
    slug: 'bandejas-y-asaderas',
    name: 'Bandejas y asaderas',
    description: 'Asaderas de acero inoxidable en 5 medidas y chanchera rectangular de 65 × 50 cm.',
    sort_order: 6,
  },
  {
    slug: 'decoracion',
    name: 'Decoración',
    description: 'Piezas de vidrio para decorar la mesa o cualquier rincón de tu casa.',
    sort_order: 7,
  },
];

// All prices are intentionally seeded as 0 (S/ 0.00 -> "Consultar precio") per store setup
const PRODUCTS: SeedProduct[] = [
  {
    slug: 'set-taza-platito-sumo',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: 'Set de taza y platito Sumo',
    subtitle: 'Viene en caja lista para regalo',
    description: 'Taza de vidrio transparente con su platito Sumo en caja. Cómoda para el café de la mañana, té o un detalle sencillo para casa.',
    material: 'Vidrio transparente',
    presentation: 'En caja (taza + platito)',
    sku: 'CD-001',
    is_featured: true,
    sort_order: 1,
    images: [
      { file: '01_set_taza_platito_sumo_1x1.jpg', alt: 'Set de taza y platito Sumo en caja, vista principal', isPrimary: true },
      { file: '01_set_taza_platito_sumo_a.jpg', alt: 'Set de taza y platito Sumo, vista lateral' },
      { file: '01_set_taza_platito_sumo_b.jpg', alt: 'Set de taza y platito Sumo, detalle de caja' },
    ],
  },
  {
    slug: 'set-taza-platito-ghorse-420ml',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: 'Set de taza y platito Ghorse 420 ml',
    subtitle: 'Taza amplia de 420 ml en caja',
    description: 'Taza grande de 420 ml con su platito en caja. Tiene buen peso en mano y entra una buena porción de café con leche o chocolate caliente.',
    material: 'Vidrio transparente',
    presentation: 'En caja (taza + platito)',
    dimensions_label: '420 ml',
    sku: 'CD-002',
    is_featured: true,
    sort_order: 2,
    images: [
      { file: '02_set_taza_platito_ghorse_420ml_frente.jpg', alt: 'Set taza y platito Ghorse 420 ml, frente', isPrimary: true },
      { file: '02_set_taza_platito_ghorse_420ml_reverso.jpg', alt: 'Set taza y platito Ghorse 420 ml, reverso de caja' },
    ],
  },
  {
    slug: 'vaso-cristar-optico-210ml',
    categorySlug: 'vasos-y-copitas',
    name: 'Vaso Cristar Óptico 210 ml',
    subtitle: 'Por unidad o por docena',
    description: 'Vaso clásico de vidrio Cristar de 210 ml con aros horizontales. No trae caja individual, así que lo envolvemos con papel protector en bolsa para que llegue entero.',
    material: 'Vidrio transparente',
    presentation: 'Por unidad (envuelto en papel protector)',
    dimensions_label: '210 ml',
    sku: 'CD-003',
    is_featured: false,
    sort_order: 3,
    case_units: 12,
    images: [
      { file: '03_vaso_cristar_optico_210ml_a.jpg', alt: 'Vaso Cristar óptico 210 ml, vista principal', isPrimary: true },
      { file: '03_vaso_cristar_optico_210ml_b.jpg', alt: 'Vaso Cristar óptico 210 ml, ángulo alterno' },
    ],
  },
  {
    slug: 'vaso-cristar-ondas-209ml',
    categorySlug: 'vasos-y-copitas',
    name: 'Vaso Cristar Ondas 209 ml',
    subtitle: 'Por unidad o por docena',
    description: 'Vaso Cristar de 209 ml con relieve de ondas, firme para el día a día en casa o negocio. Lo entregamos protegido con papel en bolsa.',
    material: 'Vidrio transparente',
    presentation: 'Por unidad (envuelto en papel protector)',
    dimensions_label: '209 ml',
    sku: 'CD-004',
    is_featured: false,
    sort_order: 4,
    case_units: 12,
    images: [
      { file: '04_vaso_cristar_ondas_209ml.jpg', alt: 'Vaso Cristar ondas 209 ml', isPrimary: true },
    ],
  },
  {
    slug: 'set-jarro-chop-labrado-zb01-300',
    categorySlug: 'chops-y-jarros',
    name: 'Set jarro chop labrado ZB01-300',
    subtitle: 'Vidrio labrado con asa en caja',
    description: 'Jarro chop de vidrio transparente con relieve labrado y asa gruesa. Viene en caja, cómodo para servir cerveza helada, refrescos o para regalar.',
    material: 'Vidrio transparente labrado',
    presentation: 'En caja',
    sku: 'ZB01-300',
    is_featured: false,
    sort_order: 5,
    images: [
      { file: '05_set_jarro_chop_labrado_zb01_300.jpg', alt: 'Set jarro chop labrado ZB01-300 en caja', isPrimary: true },
    ],
  },
  {
    slug: 'taza-ceramica-blanca-lisa',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: 'Taza de cerámica blanca lisa',
    subtitle: 'Para uso diario o personalizar',
    description: 'Taza blanca clásica sin estampado, buena para tomar café todos los días o para sublimar. Va envuelta con papel protector; pregunta si la necesitas por docena.',
    material: 'Cerámica blanca',
    presentation: 'Por unidad (sin caja individual)',
    sku: 'CD-006',
    is_featured: false,
    sort_order: 6,
    images: [
      { file: '06_taza_ceramica_blanca_lisa.jpg', alt: 'Taza de cerámica blanca lisa', isPrimary: true },
    ],
  },
  {
    slug: 'frasco-vidrio-tapa-hermetica',
    categorySlug: 'jarras-y-frascos',
    name: 'Frasco de vidrio con tapa hermética',
    subtitle: 'Para guardar café, granos o azúcar',
    description: 'Frasco grueso con cierre hermético que mantiene secos tus granos, café, azúcar, especias o conservas. Viene en caja individual.',
    material: 'Vidrio con tapa hermética',
    presentation: 'En caja individual',
    sku: 'CD-007',
    is_featured: false,
    sort_order: 7,
    images: [
      { file: '07_frasco_vidrio_tapa_hermetica.jpg', alt: 'Frasco de vidrio con tapa hermética', isPrimary: true },
    ],
  },
  {
    slug: 'set-tazas-vidrio-lirmartur-2pcs-zb88',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: 'Set de tazas de vidrio Lirmartur 2 piezas (ZB88)',
    subtitle: 'Caja con 2 tazas modelo ZB88',
    description: 'Trae 2 tazas grandes de vidrio Lirmartur (90 mm de diámetro por 125 mm de alto, aprox. 550 ml según la caja). Vienen listas para regalar o usar en casa.',
    material: 'Vidrio transparente',
    presentation: 'En caja (2 piezas)',
    dimensions_label: '90 mm × 125 mm (ZB88)',
    sku: 'ZB88',
    is_featured: false,
    sort_order: 8,
    images: [
      { file: '08_set_tazas_vidrio_lirmartur_2pcs_zb88.jpg', alt: 'Set 2 tazas de vidrio Lirmartur ZB88 en caja', isPrimary: true },
    ],
  },
  {
    slug: 'chop-vidrio-estampado-caja-ventana',
    categorySlug: 'chops-y-jarros',
    name: 'Chop de vidrio estampado en caja con ventana',
    subtitle: '6 diseños para escoger',
    description: 'Chop cervecero de vidrio grueso que viene en caja con ventana para regalar tal cual. Elige tu frase favorita abajo; el modelo Día del Padre tiene foto del frente y del reverso.',
    material: 'Vidrio transparente estampado',
    presentation: 'En caja con ventana (1 chop)',
    sku: 'CD-009',
    is_featured: true,
    sort_order: 9,
    variants: [
      { key: 'papa', label: 'Día del Padre', sku: 'CD-009-PAPA' },
      { key: 'vamos-peru', label: 'Vamos Perú', sku: 'CD-009-VAMOS' },
      { key: 'yo-tambien-peru', label: 'Yo También Perú', sku: 'CD-009-YOPERU' },
      { key: 'orgullo-peruano', label: 'Orgullo Peruano', sku: 'CD-009-ORGULLO' },
      { key: 'super-poderes', label: 'Super Poderes', sku: 'CD-009-SUPER' },
      { key: 'el-beber-me-llama', label: 'El Beber Me Llama', sku: 'CD-009-BEBER' },
    ],
    images: [
      { file: '09a_chop_ventana_papa_feliz_dia.jpg', alt: 'Chop Día del Padre, Feliz Día Papá', variantKey: 'papa', isPrimary: true },
      { file: '09b_chop_ventana_papa_mejor_del_mundo.jpg', alt: 'Chop Día del Padre, El Mejor Papá del Mundo (reverso)', variantKey: 'papa' },
      { file: '09c_chop_ventana_vamos_peru.jpg', alt: 'Chop en caja, diseño Vamos Perú', variantKey: 'vamos-peru' },
      { file: '09d_chop_ventana_yo_tambien_peru.jpg', alt: 'Chop en caja, diseño Yo También Perú', variantKey: 'yo-tambien-peru' },
      { file: '09e_chop_ventana_orgullo_peruano.jpg', alt: 'Chop en caja, diseño Orgullo Peruano', variantKey: 'orgullo-peruano' },
      { file: '09f_chop_ventana_super_poderes.jpg', alt: 'Chop en caja, diseño Super Poderes', variantKey: 'super-poderes' },
      { file: '09g_chop_ventana_el_beber_me_llama.jpg', alt: 'Chop en caja, diseño El Beber Me Llama', variantKey: 'el-beber-me-llama' },
    ],
  },
  {
    slug: 'set-tazas-vidrio-lirmartur-2pcs-ancha',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: 'Set de tazas de vidrio Lirmartur 2 piezas (ancha)',
    subtitle: 'Modelo ancho en caja de 2 piezas',
    description: 'Caja con 2 tazas anchas de vidrio transparente Lirmartur. Sirven bien para capuchino, café con leche, avena o sopas ligeras.',
    material: 'Vidrio transparente',
    presentation: 'En caja (2 piezas)',
    sku: 'CD-010',
    is_featured: false,
    sort_order: 10,
    images: [
      { file: '10_set_tazas_vidrio_lirmartur_2pcs_ancha.jpg', alt: 'Set 2 tazas anchas de vidrio Lirmartur en caja', isPrimary: true },
    ],
  },
  {
    slug: 'set-copitas-shot-syc07-6pcs',
    categorySlug: 'vasos-y-copitas',
    name: 'Set de copitas shot SYC07 (6 piezas)',
    subtitle: 'Caja con 6 copitas de vidrio',
    description: 'Juego de 6 copitas shot de vidrio grueso modelo SYC07 en su caja. Prácticas para reuniones en casa o para tener a mano.',
    material: 'Vidrio transparente',
    presentation: 'En caja (6 piezas)',
    sku: 'SYC07',
    is_featured: false,
    sort_order: 11,
    images: [
      { file: '11_set_copitas_shot_syc07_6pcs.jpg', alt: 'Set de 6 copitas shot SYC07 en caja', isPrimary: true },
    ],
  },
  {
    slug: 'jarra-botella-decantador-vidrio-1l',
    categorySlug: 'jarras-y-frascos',
    name: 'Jarra decantadora de vidrio 1 L',
    subtitle: 'Capacidad de 1 litro en caja',
    description: 'Jarra tipo botella de vidrio transparente de 1 litro. Entra cómoda en la puerta de la refri y queda bien en la mesa para agua, jugos o limonada.',
    material: 'Vidrio transparente',
    presentation: 'En caja individual',
    dimensions_label: '1 L',
    sku: 'CD-012',
    is_featured: false,
    sort_order: 12,
    images: [
      { file: '12_jarra_botella_decantador_vidrio_1l.jpg', alt: 'Jarra botella decantador de vidrio 1 L en caja', isPrimary: true },
    ],
  },
  {
    slug: 'set-bowls-vidrio-tallado-6pcs',
    categorySlug: 'bowls-y-ensaladeras',
    name: 'Set de bowls de vidrio tallado (6 piezas)',
    subtitle: 'Caja con 6 bowls labrados',
    description: 'Juego de 6 bowls de vidrio con relieve tallado. Ideales para servir helados, fruta picada, gelatinas, cremas o entradas.',
    material: 'Vidrio tallado',
    presentation: 'En caja (6 piezas)',
    sku: 'CD-013',
    is_featured: false,
    sort_order: 13,
    images: [
      { file: '13_set_bowls_vidrio_tallado_6pcs.jpg', alt: 'Set 6 bowls de vidrio tallado en caja', isPrimary: true },
    ],
  },
  {
    slug: 'set-vasos-base-labrada-6pcs',
    categorySlug: 'vasos-y-copitas',
    name: 'Set de copitas con base labrada (6 piezas)',
    subtitle: 'Caja con 6 copitas pequeñas para vino o brindis',
    description: 'Juego de 6 copitas pequeñas de vidrio transparente con base labrada. Pensadas para servir vino, licores dulces o hacer un brindis en reuniones.',
    material: 'Vidrio transparente',
    presentation: 'En caja (6 piezas)',
    sku: 'CD-014',
    is_featured: false,
    sort_order: 14,
    images: [
      { file: '14_set_vasos_base_labrada_6pcs.jpg', alt: 'Set 6 copitas de vidrio con base labrada en caja', isPrimary: true },
    ],
  },
  {
    slug: 'set-bowls-maxim-cascara-7pcs',
    categorySlug: 'bowls-y-ensaladeras',
    name: 'Set de bowls Maxim Cascara (7 piezas)',
    subtitle: '1 bowl grande + 6 bowls pequeños en caja',
    description: 'Juego completo de 7 piezas Maxim en caja. Muy útil para servir ensaladas al centro con sus 6 porciones individuales, frutas o bocaditos.',
    material: 'Vidrio',
    presentation: 'En caja (7 piezas)',
    sku: 'CD-015',
    is_featured: true,
    sort_order: 15,
    images: [
      { file: '15_set_bowls_maxim_cascara_7pcs.jpg', alt: 'Set 7 bowls Maxim Cascara en caja', isPrimary: true },
    ],
  },
  {
    slug: 'taza-ceramica-estampada-profesiones-maestros',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: 'Taza de cerámica estampada (profesiones y maestros)',
    subtitle: '6 frases disponibles para regalar',
    description: 'Taza de cerámica blanca con estampado dedicado a profesores y profesiones. No trae caja individual, pero la envolvemos con cuidado para la entrega. Escoge el diseño abajo.',
    material: 'Cerámica estampada',
    presentation: 'Por unidad (sin caja individual)',
    sku: 'CD-016',
    is_featured: false,
    sort_order: 16,
    variants: [
      { key: 'gracias-profe', label: 'Gracias Profe', sku: 'CD-016-PROFE' },
      { key: 'superprofesor', label: 'Superprofesor', sku: 'CD-016-SUPER' },
      { key: 'mejor-chef', label: 'Mejor Chef', sku: 'CD-016-CHEF' },
      { key: 'mejor-profesora', label: 'Mejor Profesora', sku: 'CD-016-PROFESORA' },
      { key: 'ing-industrial', label: 'Ing. Industrial', sku: 'CD-016-ING' },
      { key: 'abogado', label: 'Abogado', sku: 'CD-016-ABOGADO' },
    ],
    images: [
      { file: '16a_taza_gracias_profe.jpg', alt: 'Taza estampada Gracias Profe', variantKey: 'gracias-profe', isPrimary: true },
      { file: '16b_taza_superprofesor.jpg', alt: 'Taza estampada Superprofesor', variantKey: 'superprofesor' },
      { file: '16c_taza_mejor_chef.jpg', alt: 'Taza estampada Mejor Chef', variantKey: 'mejor-chef' },
      { file: '16d_taza_mejor_profesora.jpg', alt: 'Taza estampada Mejor Profesora', variantKey: 'mejor-profesora' },
      { file: '16e_taza_ing_industrial.jpg', alt: 'Taza estampada Ing. Industrial', variantKey: 'ing-industrial' },
      { file: '16f_taza_abogado.jpg', alt: 'Taza estampada Abogado', variantKey: 'abogado' },
    ],
  },
  {
    slug: 'set-tazas-dvina-red-cherry-6pcs',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: "Set de tazas D'Vina Red Cherry (6 piezas)",
    subtitle: 'Juego decorado en caja de 6 piezas',
    description: "Caja con 6 tazas D'Vina Red Cherry. Buena opción para renovar las tazas del desayuno o regalar en casa nueva.",
    material: 'Vidrio decorado',
    presentation: 'En caja (6 piezas)',
    sku: 'CD-017',
    is_featured: false,
    sort_order: 17,
    images: [
      { file: '17_set_tazas_dvina_red_cherry_6pcs.jpg', alt: "Set 6 tazas D'Vina Red Cherry en caja", isPrimary: true },
    ],
  },
  {
    slug: 'set-jarros-refined-zb86-6pcs',
    categorySlug: 'chops-y-jarros',
    name: 'Set de jarros Refined ZB86 (6 piezas)',
    subtitle: 'Caja con 6 jarros de vidrio',
    description: 'Juego de 6 jarros de vidrio Refined modelo ZB86 en caja. Prácticos para refrescos, jugos, cerveza o bebidas frías en familia.',
    material: 'Vidrio transparente',
    presentation: 'En caja (6 piezas)',
    sku: 'ZB86',
    is_featured: false,
    sort_order: 18,
    images: [
      { file: '18_set_jarros_refined_zb86_6pcs.jpg', alt: 'Set 6 jarros de vidrio Refined ZB86 en caja', isPrimary: true },
    ],
  },
  {
    slug: 'set-tazas-talladas-diamonds-6pcs',
    categorySlug: 'tazas-y-sets-de-cafe',
    name: 'Set de tazas talladas Diamonds (6 piezas)',
    subtitle: 'Relieve tipo diamante en caja',
    description: 'Juego de 6 tazas de vidrio con tallado geométrico Diamonds en caja. Quedan muy bien para café, té o servir postres fríos.',
    material: 'Vidrio tallado',
    presentation: 'En caja (6 piezas)',
    sku: 'CD-019',
    is_featured: false,
    sort_order: 19,
    images: [
      { file: '19_set_tazas_talladas_diamonds_6pcs.jpg', alt: 'Set 6 tazas talladas Diamonds en caja', isPrimary: true },
    ],
  },
  {
    slug: 'asadera-acero-inoxidable-horno',
    categorySlug: 'bandejas-y-asaderas',
    name: 'Asadera de acero inoxidable para horno',
    subtitle: '5 medidas con film protector azul',
    description: 'Asadera rectangular profunda de acero inoxidable con asas remachadas. Viene nueva con su film protector azul (solo tienes que retirarlo antes de estrenarla en el horno). Elige la medida que necesitas.',
    material: 'Acero inoxidable',
    presentation: 'Por unidad (con film protector azul)',
    dimensions_label: '36×27×7 cm hasta 60×40×7 cm',
    sku: 'CD-020',
    is_featured: true,
    sort_order: 20,
    variants: [
      { key: '36x27x7', label: '36 × 27 × 7 cm', sku: 'CD-020-36', dimensions_label: '36 × 27 × 7 cm' },
      { key: '40x30x7', label: '40 × 30 × 7 cm', sku: 'CD-020-40', dimensions_label: '40 × 30 × 7 cm' },
      { key: '45x35x7', label: '45 × 35 × 7 cm', sku: 'CD-020-45', dimensions_label: '45 × 35 × 7 cm' },
      { key: '50x35x7', label: '50 × 35 × 7 cm', sku: 'CD-020-50', dimensions_label: '50 × 35 × 7 cm' },
      { key: '60x40x7', label: '60 × 40 × 7 cm', sku: 'CD-020-60', dimensions_label: '60 × 40 × 7 cm' },
    ],
    images: [
      { file: '20a_asadera_acero_36x27x7.jpg', alt: 'Asadera de acero inoxidable 36 × 27 × 7 cm', variantKey: '36x27x7', isPrimary: true },
      { file: '20b_asadera_acero_40x30x7.jpg', alt: 'Asadera de acero inoxidable 40 × 30 × 7 cm', variantKey: '40x30x7' },
      { file: '20c_asadera_acero_45x35x7.jpg', alt: 'Asadera de acero inoxidable 45 × 35 × 7 cm', variantKey: '45x35x7' },
      { file: '20d_asadera_acero_50x35x7.jpg', alt: 'Asadera de acero inoxidable 50 × 35 × 7 cm', variantKey: '50x35x7' },
      { file: '20e_asadera_acero_60x40x7.jpg', alt: 'Asadera de acero inoxidable 60 × 40 × 7 cm', variantKey: '60x40x7' },
    ],
  },
  {
    slug: 'chanchera-acero-inoxidable-65x50',
    categorySlug: 'bandejas-y-asaderas',
    name: 'Chanchera de acero inoxidable 65 × 50 cm',
    subtitle: 'Bandeja grande de esquinas rectas (90°)',
    description: 'Chanchera grande de acero inoxidable de 65 × 50 cm, pensada para caja china, horno, asados familiares o trabajo en cocina. Esquinas bien cuadradas a 90° y lista para usar (sin film).',
    material: 'Acero inoxidable',
    presentation: 'Por unidad (sin film)',
    dimensions_label: '65 × 50 cm',
    sku: 'CD-020F',
    is_featured: true,
    sort_order: 21,
    images: [
      { file: '20f_chanchera_acero_65x50.jpg', alt: 'Chanchera de acero inoxidable 65 × 50 cm', isPrimary: true },
    ],
  },
  {
    slug: 'florero-aurora-ichimatsu',
    categorySlug: 'decoracion',
    name: 'Florero Aurora Ichimatsu',
    subtitle: 'Vidrio tallado en caja',
    description: 'Florero Aurora de vidrio transparente con relieve floral y acanalado. Queda bien con flores frescas, ramas secas o solo como centro de mesa. Viene en caja individual.',
    material: 'Vidrio decorativo',
    presentation: 'En caja individual',
    sku: 'CD-021',
    is_featured: true,
    sort_order: 22,
    images: [
      { file: '21_florero_aurora_ichimatsu.jpg', alt: 'Florero Aurora Ichimatsu en caja', isPrimary: true },
    ],
  },
];

function getArgValue(name: string): string | undefined {
  const idx = process.argv.indexOf(name);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return undefined;
}

async function runSeed() {
  const defaultSource = path.resolve(process.cwd(), '../../Fotos_Editadas_Para_Web');
  const sourceDir = path.resolve(getArgValue('--source') || defaultSource);
  const dbPath = path.resolve(process.env.DB_PATH || './data/tienda.db');
  const uploadsDir = path.resolve(process.env.UPLOADS_DIR || './uploads');
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'cambiar-esta-clave-segura';

  console.log(`Source images: ${sourceDir}`);
  console.log(`Database path: ${dbPath}`);
  console.log(`Uploads dir:   ${uploadsDir}`);

  await fs.access(sourceDir);
  await fs.mkdir(uploadsDir, { recursive: true });

  const db = openDatabase(dbPath);
  ensureInitialAdmin(db, adminUser, adminPass);

  let createdCategories = 0;
  let createdProducts = 0;
  let skippedProducts = 0;
  let convertedImages = 0;
  let originalTotalBytes = 0;
  let webpFullBytes = 0;
  let webpThumbBytes = 0;

  // 1. Seed categories idempotently
  const categoryIdBySlug = new Map<string, number>();
  runTransaction(db, () => {
    const insertCat = db.prepare(
      `INSERT OR IGNORE INTO categories (slug, name, description, sort_order, is_active)
       VALUES (?, ?, ?, ?, 1)`
    );
    const selectCat = db.prepare('SELECT id FROM categories WHERE slug = ?');
    for (const cat of CATEGORIES) {
      const res = insertCat.run(cat.slug, cat.name, cat.description, cat.sort_order);
      if (Number(res.changes) > 0) createdCategories++;
      const row = toPlain<{ id: number }>(selectCat.get(cat.slug));
      categoryIdBySlug.set(cat.slug, row.id);
    }
  });

  // 2. Seed products idempotently (skip existing slugs so admin edits are preserved)
  for (const prod of PRODUCTS) {
    const existing = db.prepare('SELECT id FROM products WHERE slug = ?').get(prod.slug);
    if (existing) {
      skippedProducts++;
      continue;
    }

    // Convert images before opening DB transaction so we never hold a SQLite lock during sharp I/O
    const processedImages: Array<{
      spec: SeedImage;
      fileFull: string;
      fileThumb: string;
    }> = [];

    for (const imgSpec of prod.images) {
      const imgPath = path.join(sourceDir, imgSpec.file);
      const buffer = await fs.readFile(imgPath);
      originalTotalBytes += buffer.length;

      const prefix = path.basename(imgSpec.file, path.extname(imgSpec.file)).slice(0, 20);
      const saved = await processAndSaveImage(buffer, uploadsDir, prefix);
      webpFullBytes += saved.fullBytes;
      webpThumbBytes += saved.thumbBytes;
      convertedImages++;
      processedImages.push({ spec: imgSpec, fileFull: saved.fileFull, fileThumb: saved.fileThumb });
    }

    runTransaction(db, () => {
      const catId = categoryIdBySlug.get(prod.categorySlug) ?? null;
      const res = db
        .prepare(
          `INSERT INTO products (
            category_id, slug, name, subtitle, description, material, presentation,
            dimensions_label, sku, price_retail_cents, price_dozen_cents, price_case_cents,
            case_units, stock_qty, is_featured, is_active, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, ?, 0, ?, 1, ?)`
        )
        .run(
          catId,
          prod.slug,
          prod.name,
          prod.subtitle,
          prod.description,
          prod.material,
          prod.presentation,
          prod.dimensions_label ?? '',
          prod.sku,
          prod.case_units ?? null,
          prod.is_featured ? 1 : 0,
          prod.sort_order
        );
      const productId = Number(res.lastInsertRowid);

      const variantIdByKey = new Map<string, number>();
      if (prod.variants && prod.variants.length > 0) {
        const insertVariant = db.prepare(
          `INSERT INTO product_variants (
            product_id, label, sku, dimensions_label, price_retail_cents, stock_qty, is_active, sort_order
          ) VALUES (?, ?, ?, ?, 0, 0, 1, ?)`
        );
        prod.variants.forEach((v, idx) => {
          const vRes = insertVariant.run(
            productId,
            v.label,
            v.sku,
            v.dimensions_label ?? '',
            idx
          );
          variantIdByKey.set(v.key, Number(vRes.lastInsertRowid));
        });
      }

      const insertImg = db.prepare(
        `INSERT INTO product_images (
          product_id, variant_id, file_full, file_thumb, alt_text, is_primary, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      processedImages.forEach((item, idx) => {
        const varId = item.spec.variantKey ? variantIdByKey.get(item.spec.variantKey) ?? null : null;
        const isPrimary = item.spec.isPrimary ? 1 : idx === 0 ? 1 : 0;
        insertImg.run(
          productId,
          varId,
          item.fileFull,
          item.fileThumb,
          item.spec.alt,
          isPrimary,
          idx
        );
      });
    });

    createdProducts++;
  }

  db.close();

  const mb = (b: number) => `${(b / (1024 * 1024)).toFixed(2)} MB`;
  console.log('\nSeed completado:');
  console.log(`- Categorías nuevas: ${createdCategories}`);
  console.log(`- Productos nuevos:  ${createdProducts} (omitidos por existir: ${skippedProducts})`);
  console.log(`- Imágenes WebP:     ${convertedImages}`);
  if (convertedImages > 0) {
    console.log(`- Peso original:     ${mb(originalTotalBytes)}`);
    console.log(`- WebP full (1024):  ${mb(webpFullBytes)}`);
    console.log(`- WebP thumb (480):  ${mb(webpThumbBytes)}`);
    console.log(`- Total WebP:        ${mb(webpFullBytes + webpThumbBytes)}`);
  }
}

runSeed().catch((err) => {
  console.error('Error ejecutando seed:', err);
  process.exit(1);
});
