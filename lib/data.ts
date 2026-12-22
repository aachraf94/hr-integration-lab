// Jeu de données RH fictif : toute ressemblance avec des personnes réelles serait fortuite.

export type Status = "active" | "terminated";

export interface Department {
  departmentId: string;
  name: string;
  costCenter: string;
  location: string;
}

export interface Employee {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  departmentId: string;
  location: string;
  contractType: "CDI" | "CDD" | "Stage" | "Alternance";
  hireDate: string;
  managerId: string | null;
  status: Status;
  terminationDate: string | null;
}

export const departments: Department[] = [
  { departmentId: "D01", name: "Ressources Humaines", costCenter: "CC-100", location: "Montrouge" },
  { departmentId: "D02", name: "Paie et Administration du personnel", costCenter: "CC-110", location: "Montrouge" },
  { departmentId: "D03", name: "Finance", costCenter: "CC-200", location: "Lyon" },
  { departmentId: "D04", name: "Systèmes d'information", costCenter: "CC-300", location: "Montrouge" },
  { departmentId: "D05", name: "Conseil SIRH", costCenter: "CC-400", location: "Nantes" },
  { departmentId: "D06", name: "Commercial", costCenter: "CC-500", location: "Lille" },
];

type Row = [string, string, string, string, string, string, Employee["contractType"], string, string | null, Status?, string?];

const rows: Row[] = [
  ["1001", "Claire", "Martin", "Directrice des Ressources Humaines", "D01", "Montrouge", "CDI", "2016-03-07", null],
  ["1002", "Thomas", "Bernard", "Chargé de recrutement", "D01", "Montrouge", "CDI", "2021-09-01", "1001"],
  ["1003", "Inès", "Lefèvre", "Chargée de développement RH", "D01", "Montrouge", "CDI", "2022-01-10", "1001"],
  ["1004", "Hugo", "Moreau", "Assistant RH", "D01", "Lyon", "Alternance", "2025-09-01", "1002"],
  ["1005", "Sophie", "Laurent", "Responsable paie", "D02", "Montrouge", "CDI", "2018-05-14", "1001"],
  ["1006", "Karim", "Benali", "Gestionnaire de paie", "D02", "Montrouge", "CDI", "2020-02-03", "1005"],
  ["1007", "Julie", "Garnier", "Gestionnaire de paie", "D02", "Lyon", "CDD", "2025-04-01", "1005", "terminated", "2025-10-31"],
  ["1008", "Nicolas", "Faure", "Directeur administratif et financier", "D03", "Lyon", "CDI", "2015-11-02", null],
  ["1009", "Camille", "Roux", "Contrôleuse de gestion", "D03", "Lyon", "CDI", "2019-06-17", "1008"],
  ["1010", "Mehdi", "Haddad", "Comptable", "D03", "Lyon", "CDI", "2023-03-06", "1008"],
  ["1011", "Laura", "Fontaine", "Analyste financière", "D03", "Montrouge", "Stage", "2026-02-02", "1009", "terminated", "2026-07-31"],
  ["1012", "Antoine", "Girard", "Directeur des systèmes d'information", "D04", "Montrouge", "CDI", "2017-01-09", null],
  ["1013", "Yasmine", "Cherif", "Ingénieure intégration", "D04", "Montrouge", "CDI", "2021-04-12", "1012"],
  ["1014", "Lucas", "Mercier", "Administrateur Active Directory", "D04", "Montrouge", "CDI", "2020-10-05", "1012"],
  ["1015", "Emma", "Blanc", "Data Engineer", "D04", "Lyon", "CDI", "2024-01-15", "1013"],
  ["1016", "Paul", "Guerin", "Développeur middleware", "D04", "Montrouge", "CDD", "2026-01-05", "1013"],
  ["1017", "Sarah", "Muller", "Manager Conseil SIRH", "D05", "Nantes", "CDI", "2018-09-03", null],
  ["1018", "Romain", "Perrin", "Consultant SuccessFactors Employee Central", "D05", "Nantes", "CDI", "2022-06-20", "1017"],
  ["1019", "Léa", "Chevalier", "Consultante Data Migration", "D05", "Montrouge", "CDI", "2023-09-11", "1017"],
  ["1020", "Adam", "Bouvier", "Consultant Interfaces", "D05", "Montrouge", "CDI", "2024-03-04", "1017"],
  ["1021", "Chloé", "Robin", "Consultante Paie", "D05", "Nantes", "CDI", "2021-11-08", "1017", "terminated", "2025-12-31"],
  ["1022", "Maxime", "Dupont", "Directeur commercial", "D06", "Lille", "CDI", "2016-08-29", null],
  ["1023", "Manon", "Lambert", "Ingénieure commerciale", "D06", "Lille", "CDI", "2022-02-14", "1022"],
  ["1024", "Samir", "Aït Ali", "Business Developer", "D06", "Lille", "CDD", "2025-11-03", "1022"],
];

function slug(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toLowerCase();
}

export const seedEmployees: Employee[] = rows.map(
  ([employeeId, firstName, lastName, jobTitle, departmentId, location, contractType, hireDate, managerId, status, terminationDate]) => ({
    employeeId,
    firstName,
    lastName,
    email: `${slug(firstName)}.${slug(lastName)}@demo-rh.example`,
    jobTitle,
    departmentId,
    location,
    contractType,
    hireDate,
    managerId,
    status: status ?? "active",
    terminationDate: terminationDate ?? null,
  }),
);

export function departmentById(id: string) {
  return departments.find((d) => d.departmentId === id) ?? null;
}
