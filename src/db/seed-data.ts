import type { HoursInput, ResourceInputRaw } from "@/lib/validation/resource";

/**
 * Demo data. Names, addresses, services, hours and conditions were taken from
 * Arrels' public guide (https://www.arrelsfundacio.org/es/guia-practica/) in
 * November 2026. Districts and coordinates were added by hand and are
 * approximate. Arrels must validate every entry before real use.
 *
 * Loaded by the seed script through saveRevision() and publishRevision()
 * (PLAN task 8).
 */

const MON_FRI = [1, 2, 3, 4, 5];
const MON_SAT = [1, 2, 3, 4, 5, 6];
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

function hours(days: number[], opens: string, closes: string): HoursInput[] {
  return days.map((weekday) => ({ weekday, opens, closes }));
}

const APPROXIMATE = "Datos de demostración. Distrito y coordenadas aproximados: verificar antes de publicar.";
const DRUG_USE = "Servicio para personas con consumo activo de drogas.";
const THREE_DAYS =
  "En los comedores municipales puedes ir por tu cuenta un máximo de tres días al año. Si necesitas ir más, pide a tu trabajador o trabajadora social que haga una derivación.";

export const seedResources: ResourceInputRaw[] = [
  // --- Social Services: always visible ---
  {
    name: "SIS - Servicio de Inserción Social",
    address: "Paseo Pujades, 29",
    district: "ciutat-vella",
    lat: 41.3895,
    lng: 2.184,
    howToGetThere: { es: "Metro L1 Arc de Triomf", ca: "Metro L1 Arc de Triomf", en: "Metro L1 Arc de Triomf" },
    notes: {
      es: "Servicio del Ayuntamiento de Barcelona para personas sin hogar.",
      ca: "Servei de l'Ajuntament de Barcelona per a persones sense llar.",
      en: "Barcelona City Council service for homeless people.",
    },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "social-services",
        description: {
          es: "Atención social municipal.",
          ca: "Atenció social municipal.",
          en: "Municipal social support.",
        },
        hours: [...hours(MON_FRI, "08:00", "14:00"), ...hours([2, 4], "16:00", "19:00")],
      },
    ],
  },
  {
    name: "SAIER - Servicio de Atención a Inmigrantes, Emigrantes y Refugiados",
    address: "c/ Tarragona, 141",
    district: "eixample",
    lat: 41.3797,
    lng: 2.1436,
    howToGetThere: { es: "Metro L3 Tarragona" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "social-services",
        hours: hours(MON_FRI, "09:00", "15:00"),
        requiresAppointment: true,
        appointmentInfo: { es: "Seguramente tendrás que pedir cita previa." },
        accessConditions: {
          es: "Solo para personas de fuera de la Unión Europea que llevan menos de dos años viviendo en España.",
          en: "Only for people from outside the European Union who have lived in Spain for less than two years.",
        },
      },
    ],
  },
  {
    name: "Arrels Fundació",
    address: "c/ Riereta, 24, bajos",
    postalCode: "08001",
    district: "ciutat-vella",
    lat: 41.3778,
    lng: 2.1688,
    phone: "934 412 990",
    website: "https://www.arrelsfundacio.org",
    howToGetThere: { es: "Metro L2 y L3 Paral·lel", ca: "Metro L2 i L3 Paral·lel", en: "Metro L2 and L3 Paral·lel" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "social-services",
        description: {
          es: "Orientación presencial.",
          ca: "Orientació presencial.",
          en: "Guidance in person.",
        },
        hours: [...hours(EVERY_DAY, "09:00", "12:00"), ...hours(EVERY_DAY, "15:30", "18:30")],
        petsPolicy: "allowed",
      },
      {
        type: "shower",
        description: { es: "Duchas privadas.", ca: "Dutxes privades.", en: "Private showers." },
        hours: [...hours(MON_FRI, "09:00", "12:00"), ...hours(MON_FRI, "15:30", "18:30")],
        accessConditions: {
          es: "Para personas con dificultad para acceder a los servicios municipales.",
          ca: "Per a persones amb dificultat per accedir als serveis municipals.",
          en: "For people who find it hard to use the municipal services.",
        },
        petsPolicy: "allowed",
      },
      {
        type: "clothing-laundry",
        description: { es: "Ropero.", ca: "Rober.", en: "Free clothes." },
        hours: [...hours(MON_FRI, "09:00", "12:00"), ...hours(MON_FRI, "15:30", "18:30")],
        petsPolicy: "allowed",
      },
      {
        type: "luggage-storage",
        description: { es: "Consigna de larga duración.", ca: "Consigna de llarga durada.", en: "Long-term locker." },
        hours: [...hours(MON_FRI, "09:00", "12:00"), ...hours(MON_FRI, "15:30", "18:30")],
        petsPolicy: "allowed",
      },
      {
        type: "mail-documents",
        description: {
          es: "Recibir correspondencia y guardar documentación.",
          ca: "Rebre correspondència i guardar documentació.",
          en: "Receive mail and store documents.",
        },
        hours: [...hours(MON_FRI, "09:00", "12:00"), ...hours(MON_FRI, "15:30", "18:30")],
        petsPolicy: "allowed",
      },
    ],
    notes: {
      es: "Puedes entrar con tu perro. Si tienes bozal, tráelo.",
      ca: "Pots entrar amb el teu gos. Si tens morrió, porta'l.",
      en: "You can go in with your dog. Bring a muzzle if you have one.",
    },
  },

  // --- Rest, showers and day centres ---
  {
    name: "Centro de día Meridiana",
    address: "Av. Meridiana, 197",
    district: "sant-marti",
    lat: 41.4118,
    lng: 2.1855,
    howToGetThere: { es: "Metro L1 Navas" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "day-rest", hours: hours(EVERY_DAY, "09:00", "19:00"), womenSpecific: "separate", womenInfo: { es: "Hay un espacio específico para mujeres." }, petsPolicy: "at_door" },
      {
        type: "shower",
        hours: hours(MON_SAT, "09:00", "11:00"),
        requiresAppointment: true,
        appointmentInfo: { es: "Tienes que ir el lunes a las 9 h para pedir cita para toda la semana." },
        petsPolicy: "at_door",
      },
      { type: "clothing-laundry", description: { es: "Ropero." }, petsPolicy: "at_door" },
    ],
  },
  {
    name: "Metzineres",
    address: "c/ de la Lluna, 3",
    district: "ciutat-vella",
    lat: 41.3817,
    lng: 2.1655,
    howToGetThere: { es: "Metro L2 Sant Antoni" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "day-rest",
        description: { es: "Espacio para descansar, ducharte y comer." },
        hours: [...hours([1, 3, 4, 5], "14:00", "21:00"), ...hours([2], "18:00", "21:00")],
        accessConditions: { es: "Para mujeres y personas de género diverso con consumo activo de drogas." },
        womenSpecific: "exclusive",
        petsPolicy: "allowed",
      },
      {
        type: "shower",
        hours: [...hours([1, 3, 4, 5], "14:00", "21:00"), ...hours([2], "18:00", "21:00")],
        accessConditions: { es: "Para mujeres y personas de género diverso con consumo activo de drogas." },
        womenSpecific: "exclusive",
        petsPolicy: "allowed",
      },
      {
        type: "luggage-storage",
        description: { es: "Consigna de larga duración y correspondencia." },
        womenSpecific: "exclusive",
        petsPolicy: "allowed",
      },
    ],
  },
  {
    name: "Assís centro de acogida",
    address: "c/ Via Augusta, 405-407",
    district: "sarria-sant-gervasi",
    lat: 41.3985,
    lng: 2.1205,
    howToGetThere: { es: "Ferrocarril L6 y L12 Reina Elisenda" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "shower", hours: hours(MON_SAT, "08:00", "12:00"), womenSpecific: "separate", womenInfo: { es: "Servicio separado para mujeres." }, petsPolicy: "allowed" },
      { type: "day-rest", hours: hours(MON_SAT, "08:00", "12:00"), womenSpecific: "separate", petsPolicy: "allowed" },
      { type: "food", description: { es: "Desayuno." }, hours: hours(MON_SAT, "08:00", "12:00"), petsPolicy: "allowed" },
      { type: "clothing-laundry", description: { es: "Ropero." }, hours: hours(MON_SAT, "08:00", "12:00"), petsPolicy: "allowed" },
    ],
    notes: { es: "Puedes entrar con tu perro. Mejor con bozal." },
  },
  {
    name: "Centro Residencial de Primera Acogida Sant Gervasi",
    address: "c/ del Císter, 20",
    district: "sarria-sant-gervasi",
    lat: 41.409,
    lng: 2.1335,
    howToGetThere: { es: "Ferrocarril L7 Av. Tibidabo" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "day-rest", hours: hours(EVERY_DAY, "07:30", "16:00"), womenSpecific: "separate", womenInfo: { es: "Hay un espacio para mujeres." }, petsPolicy: "at_door" },
      { type: "shower", requiresAppointment: true, appointmentInfo: { es: "Hay que pedir cita." }, petsPolicy: "at_door" },
      { type: "clothing-laundry", description: { es: "Lavandería y ropero." }, hours: hours(EVERY_DAY, "08:00", "20:00"), petsPolicy: "at_door" },
    ],
  },
  {
    name: "Centro de Primera Acogida Nou Barris",
    address: "c/ Marie Curie, 20",
    district: "nou-barris",
    lat: 41.4365,
    lng: 2.1735,
    howToGetThere: { es: "Metro L4 Llucmajor" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "food", description: { es: "Desayuno y merienda fría." }, hours: hours(EVERY_DAY, "07:00", "21:00"), accessConditions: { es: THREE_DAYS } },
      {
        type: "shower",
        hours: hours(EVERY_DAY, "09:30", "12:00"),
        requiresAppointment: true,
        appointmentInfo: { es: "Tienes que pedir cita el domingo a las 9 h." },
        womenSpecific: "separate",
        womenInfo: { es: "Se reservan las primeras horas para mujeres." },
      },
      {
        type: "clothing-laundry",
        description: { es: "Lavandería todos los días a las 10 h, a las 12 h y a las 16 h." },
        requiresAppointment: true,
        appointmentInfo: { es: "Pide cita previa cualquier día por la mañana." },
      },
      {
        type: "luggage-storage",
        description: { es: "Consigna de día." },
        hours: hours(EVERY_DAY, "07:00", "21:00"),
        accessConditions: { es: "El día que vayas, necesitarás hablar con la persona encargada." },
      },
    ],
  },
  {
    name: "Equipamiento integral Zona Franca",
    address: "c/ Carrer 60, 9",
    district: "sants-montjuic",
    lat: 41.334,
    lng: 2.133,
    howToGetThere: { es: "Metro L10S Zona Franca" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "shower",
        hours: hours(EVERY_DAY, "08:00", "12:00"),
        requiresAppointment: true,
        appointmentInfo: { es: "Debes pedir cita el domingo de 8 h a 12 h." },
        petsPolicy: "allowed",
      },
      {
        type: "clothing-laundry",
        description: { es: "Ropero y lavandería." },
        hours: hours(EVERY_DAY, "09:00", "19:00"),
        accessConditions: { es: "Antes de acceder al servicio, necesitarás hablar con alguna de las personas responsables del centro." },
        petsPolicy: "allowed",
      },
    ],
  },
  {
    name: "Centre Obert Heura",
    address: "Av. República Argentina, 24",
    district: "gracia",
    lat: 41.4075,
    lng: 2.1485,
    howToGetThere: { es: "Metro L3 Lesseps" },
    internalNotes: `${APPROXIMATE} La guía pública da dos números de calle distintos (24 y 1 D).`,
    services: [
      {
        type: "luggage-storage",
        description: { es: "Consigna de larga duración." },
        hours: hours(MON_FRI, "17:30", "18:30"),
        accessConditions: { es: "Puedes guardar tus cosas un máximo de 3 meses." },
      },
      {
        type: "shower",
        hours: [...hours(MON_FRI, "11:00", "13:00"), ...hours(MON_FRI, "16:00", "19:00")],
        womenSpecific: "separate",
        womenInfo: { es: "Los viernes por la tarde ofrecen un servicio separado para mujeres." },
      },
      { type: "food", description: { es: "Merienda y cena." }, hours: hours(MON_FRI, "16:00", "19:00") },
      {
        type: "day-rest",
        hours: hours(MON_FRI, "16:00", "19:00"),
        womenSpecific: "separate",
        womenInfo: { es: "Espacio específico para mujeres los viernes de 16 h a 19 h." },
      },
    ],
  },
  {
    name: "REDAN Gràcia",
    address: "Av. del Santuari de Sant Josep de la Muntanya, 12",
    district: "gracia",
    lat: 41.411,
    lng: 2.153,
    howToGetThere: { es: "Metro L3 Lesseps" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "day-rest", hours: hours(MON_FRI, "08:00", "12:00"), accessConditions: { es: DRUG_USE }, petsPolicy: "at_door" },
      { type: "food", hours: hours(MON_FRI, "08:00", "12:00"), accessConditions: { es: DRUG_USE }, petsPolicy: "at_door" },
      { type: "shower", hours: hours(MON_FRI, "08:00", "12:00"), accessConditions: { es: DRUG_USE }, petsPolicy: "at_door" },
      { type: "luggage-storage", description: { es: "Consigna de día." }, hours: hours(MON_FRI, "08:00", "12:00"), accessConditions: { es: DRUG_USE }, petsPolicy: "at_door" },
    ],
  },

  // --- Food ---
  {
    name: "Comedor social de Paralelo",
    address: "Av. del Paral·lel, 97B",
    district: "sants-montjuic",
    lat: 41.3745,
    lng: 2.1655,
    howToGetThere: { es: "Metro L2 y L3 Paral·lel" },
    internalNotes: APPROXIMATE,
    services: [{ type: "food", description: { es: "Comida." }, hours: hours(EVERY_DAY, "12:00", "14:00"), accessConditions: { es: THREE_DAYS } }],
  },
  {
    name: "Comedor social de Navas",
    address: "Av. Meridiana, 238-240",
    district: "sant-andreu",
    lat: 41.416,
    lng: 2.1868,
    howToGetThere: { es: "Metro L1 Navas" },
    internalNotes: APPROXIMATE,
    services: [{ type: "food", description: { es: "Comida." }, hours: hours(EVERY_DAY, "12:00", "14:00"), accessConditions: { es: THREE_DAYS } }],
  },
  {
    name: "La Terrasseta",
    address: "c/ Fraternitat, 40",
    district: "gracia",
    lat: 41.401,
    lng: 2.159,
    howToGetThere: { es: "Metro L3 y L4" },
    internalNotes: APPROXIMATE,
    services: [{ type: "food", description: { es: "Cena." }, hours: hours(EVERY_DAY, "18:00", "21:00"), accessConditions: { es: THREE_DAYS } }],
  },
  {
    name: "Comedor social Sant Cebrià",
    address: "c/ Arenys, 65",
    district: "horta-guinardo",
    lat: 41.424,
    lng: 2.142,
    howToGetThere: { es: "Metro L5 El Coll-La Teixonera, L3 y L5 Vall d'Hebron" },
    internalNotes: APPROXIMATE,
    services: [{ type: "food", description: { es: "Desayuno." }, hours: hours(MON_SAT, "08:30", "09:30") }],
  },
  {
    name: "Pa dels Pobres",
    address: "c/ Calaf, 16",
    district: "sarria-sant-gervasi",
    lat: 41.3955,
    lng: 2.1425,
    howToGetThere: { es: "Ferrocarril S1 y S2 Muntaner" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "food", description: { es: "Merienda y cena." }, hours: hours(MON_FRI, "17:00", "19:00"), petsPolicy: "allowed" },
      {
        type: "clothing-laundry",
        description: { es: "Ropero." },
        hours: [...hours([1], "10:00", "12:00"), ...hours([4], "11:00", "13:00")],
        petsPolicy: "allowed",
      },
    ],
    notes: { es: "Puedes entrar con tu perro. Si tienes bozal, tráelo." },
  },

  // --- Clothes, mail, health, addiction, work ---
  {
    name: "Obra Mercedària",
    address: "c/ Torres Amat, 15",
    district: "ciutat-vella",
    lat: 41.385,
    lng: 2.164,
    howToGetThere: { es: "Metro L1 y L2 Universitat" },
    internalNotes: `${APPROXIMATE} La guía pública se contradice sobre si los perros pueden entrar: confirmar por teléfono.`,
    services: [
      {
        type: "clothing-laundry",
        description: { es: "Ropero." },
        hours: hours(MON_FRI, "10:00", "13:00"),
        requiresAppointment: true,
        appointmentInfo: { es: "Tienes que ir otro día a pedir cita." },
      },
      {
        type: "advice",
        description: { es: "Si has salido de prisión y no tienes domicilio, o tienes algún problema o duda jurídica, pueden asesorarte." },
        hours: hours(MON_FRI, "10:00", "13:00"),
        requiresAppointment: true,
        appointmentInfo: { es: "Antes debes pedir cita." },
      },
    ],
  },
  {
    name: "Àmbit Prevenció",
    address: "c/ de Robador, 15",
    district: "ciutat-vella",
    lat: 41.379,
    lng: 2.1715,
    howToGetThere: { es: "Metro L3 Liceu" },
    internalNotes: `${APPROXIMATE} La guía pública indica dos paradas de metro distintas (Paral·lel y Liceu).`,
    services: [
      {
        type: "mail-documents",
        description: { es: "Recibir correspondencia." },
        hours: [...hours(MON_FRI, "10:00", "13:30"), ...hours(MON_FRI, "15:30", "19:00")],
        accessConditions: { es: DRUG_USE },
        petsPolicy: "at_door",
      },
      {
        type: "food",
        description: { es: "Merienda y cena." },
        hours: [...hours([1, 2, 3, 5], "15:00", "19:00"), ...hours([4], "16:30", "19:00")],
        petsPolicy: "at_door",
      },
      {
        type: "health",
        description: { es: "Enfermería." },
        hours: [...hours(MON_FRI, "10:00", "13:30"), ...hours(MON_FRI, "15:30", "19:30")],
        accessConditions: { es: "No hace falta que tengas tarjeta sanitaria. Antes tendrás que hablar con algún educador o educadora." },
        petsPolicy: "at_door",
      },
      {
        type: "employment",
        hours: [...hours(MON_FRI, "10:00", "13:30"), ...hours(MON_FRI, "15:30", "19:30")],
        accessConditions: { es: "Espacio para personas que viven en la calle y consumen droga." },
        petsPolicy: "at_door",
      },
    ],
  },
  {
    name: "Salut Sense Sostre",
    address: "c/ Cecs de Sant Cugat, 9",
    district: "ciutat-vella",
    lat: 41.3855,
    lng: 2.1795,
    howToGetThere: { es: "Metro L1 y L3 Catalunya" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "health",
        description: { es: "Servicios de salud." },
        hours: [...hours([2], "09:00", "13:00"), ...hours([4], "09:30", "13:00")],
        accessConditions: { es: "No hace falta que tengas la tarjeta sanitaria para ir." },
      },
    ],
  },
  {
    name: "Centre de Dia Poble Sec",
    address: "c/ Font Honrada, 8",
    district: "sants-montjuic",
    lat: 41.374,
    lng: 2.156,
    howToGetThere: { es: "Metro L3 Poble Sec y L1 Espanya" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "health", description: { es: "La entidad cuenta con personal médico y de enfermería." }, hours: hours(MON_SAT, "09:00", "12:30") },
      { type: "employment", description: { es: "Te pueden orientar y ayudarte a buscar trabajo." }, hours: hours(MON_FRI, "09:00", "13:00") },
      {
        type: "shower",
        hours: hours(MON_FRI, "09:00", "11:00"),
        requiresAppointment: true,
        appointmentInfo: { es: "Hay que ir el domingo a las 9 h a pedir cita." },
        womenSpecific: "separate",
        womenInfo: { es: "Reservan las últimas horas para mujeres." },
      },
    ],
  },
  {
    name: "CAS Baluard",
    address: "Av. Drassanes, 13-15",
    district: "ciutat-vella",
    lat: 41.3765,
    lng: 2.1752,
    howToGetThere: { es: "Metro L3 Drassanes" },
    internalNotes: APPROXIMATE,
    services: [
      { type: "addiction", description: { es: "Atención a personas con consumo activo de drogas." }, accessConditions: { es: DRUG_USE } },
      {
        type: "shower",
        description: { es: "Duchas y lavandería. Peluquería los miércoles." },
        hours: [...hours(MON_FRI, "07:30", "10:30"), ...hours(MON_FRI, "14:30", "17:30")],
        accessConditions: { es: DRUG_USE },
      },
      {
        type: "day-rest",
        accessConditions: { es: DRUG_USE },
        womenSpecific: "separate",
        womenInfo: { es: "Espacio de descanso para mujeres los viernes de 19 h a 21 h." },
      },
    ],
  },
  {
    name: "CAS Vall d'Hebron",
    address: "Passeig de la Vall d'Hebron, 119-129",
    district: "horta-guinardo",
    lat: 41.427,
    lng: 2.142,
    howToGetThere: { es: "Metro L3 y L5 Vall d'Hebron" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "shower",
        hours: [...hours(MON_FRI, "11:00", "14:00"), ...hours(MON_FRI, "16:00", "18:00")],
        requiresAppointment: true,
        appointmentInfo: { es: "Tienes que ir otro día a pedir cita." },
        accessConditions: { es: DRUG_USE },
      },
      { type: "day-rest", hours: hours(EVERY_DAY, "11:00", "19:00"), accessConditions: { es: DRUG_USE } },
    ],
  },
  {
    name: "Barcelona Activa",
    address: "c/ Llacuna, 162-164",
    district: "sant-marti",
    lat: 41.403,
    lng: 2.193,
    phone: "900 53 31 75",
    email: "porta22@barcelonactiva.cat",
    howToGetThere: { es: "Metro L1 Glòries y L2 Clot" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "employment",
        description: { es: "Orientación laboral y ayuda para hacer el currículum." },
        requiresAppointment: true,
        appointmentInfo: { es: "Pide cita enviando un WhatsApp o llamando al 900 53 31 75, o escribiendo a porta22@barcelonactiva.cat." },
        accessConditions: { es: "Necesitas tener la documentación en regla (DNI, NIE o pasaporte) y hablar catalán." },
      },
    ],
  },
  {
    name: "Plazas de noche de invierno",
    address: "c/ Ramon Turró, 161-167",
    district: "sant-marti",
    lat: 41.3985,
    lng: 2.2005,
    howToGetThere: { es: "Metro L4 Llacuna" },
    internalNotes: APPROXIMATE,
    services: [
      {
        type: "night-shelter",
        description: { es: "Plazas para dormir durante el invierno, de diciembre a marzo." },
        hours: hours(MON_FRI, "10:00", "13:00"),
        hoursNote: { es: "El horario indicado es para pedir plaza, los días laborables." },
        accessConditions: { es: "Primero te harán una entrevista. Puede haber lista de espera." },
      },
    ],
  },
];
