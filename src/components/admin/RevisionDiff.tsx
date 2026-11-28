import admin from "@/i18n/admin.es.json";
import type { FieldChange } from "@/lib/revision-diff";

const labels: Record<string, string> = {
  name: "Nombre",
  address: "Dirección",
  postalCode: "Código postal",
  district: "Distrito",
  lat: "Latitud",
  lng: "Longitud",
  phone: "Teléfono",
  email: "Correo electrónico",
  website: "Página web",
  howToGetThere: "Cómo llegar",
  notes: "Notas públicas",
  internalNotes: "Notas internas",
  contactPerson: "Persona de contacto",
  contactEmail: "Correo de contacto",
  type: "Tipo de servicio",
  description: "Qué ofrece",
  hours: "Días y horarios",
  hoursNote: "Aclaraciones del horario",
  accessConditions: "Condiciones de acceso",
  requiresAppointment: "Cita previa",
  appointmentInfo: "Cómo se pide la cita",
  womenSpecific: "Servicio para mujeres",
  womenInfo: "Detalles para mujeres",
  petsPolicy: "Animales",
  es: "castellano",
  ca: "català",
  en: "English",
};

/** "services[2].hours" becomes "Servicio 2 · Días y horarios". */
function describe(path: string): string {
  return path
    .split(".")
    .map((part) => {
      const service = /^services\[(\d+)\]$/.exec(part);
      if (service) return `Servicio ${service[1]}`;
      return labels[part] ?? part;
    })
    .join(" · ");
}

/** What a proposal changes, next to what is published now. */
export function RevisionDiff({ changes }: { changes: FieldChange[] }) {
  if (changes.length === 0) return <p>{admin.review.noChanges}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left text-base">
        <thead>
          <tr className="border-b-2 border-border">
            <th scope="col" className="p-2">{admin.review.field}</th>
            <th scope="col" className="p-2">{admin.review.before}</th>
            <th scope="col" className="p-2">{admin.review.after}</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change) => (
            <tr key={change.path} className="border-b border-border-soft align-top">
              <th scope="row" className="p-2 font-bold">{describe(change.path)}</th>
              <td className="p-2 text-muted-foreground">
                {change.before ? <del>{change.before}</del> : admin.review.empty}
              </td>
              <td className="p-2 font-bold">
                {change.after ? <ins className="no-underline">{change.after}</ins> : admin.review.empty}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
