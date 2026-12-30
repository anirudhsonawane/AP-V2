export interface ShowcaseService {
  id: string;
  title: string;
  category: string;
  image: string;
  alt: string;
  /** Fraction of the top carousel band height (creates staggered staircase rhythm). */
  heightFactor: number;
}

export const SHOWCASE_SERVICES: ShowcaseService[] = [
  {
    id: "01",
    title: "Airflow Visualisation",
    category: "EU GMP Annex 1",
    image: "/assets/services/airflow.jpg",
    alt: "Airflow visualisation smoke study in a pharmaceutical cleanroom",
    heightFactor: 0.72,
  },
  {
    id: "02",
    title: "Aseptic Process",
    category: "Media Fill · FDA",
    image: "/assets/services/aseptic.jpg",
    alt: "Aseptic process simulation media fill on a sterile line",
    heightFactor: 0.84,
  },
  {
    id: "03",
    title: "Pure Steam Testing",
    category: "EN 285 · HTM 2010",
    image: "/assets/services/pure-steam.jpg",
    alt: "Pure steam quality testing instrumentation in a GMP lab",
    heightFactor: 0.94,
  },
  {
    id: "04",
    title: "HVAC Validations",
    category: "ISO 14644 · ASHRAE",
    image: "/assets/services/hvac.jpg",
    alt: "Cleanroom HVAC qualification and airflow validation environment",
    heightFactor: 0.78,
  },
  {
    id: "05",
    title: "CSV & PLC Validation",
    category: "21 CFR Part 11",
    image: "/assets/services/csv-validation.jpg",
    alt: "Computer system and PLC validation in a pharmaceutical facility",
    heightFactor: 0.88,
  },
  {
    id: "06",
    title: "Thermal Mapping",
    category: "Autoclave · Lyo · DHS",
    image: "/assets/services/cleanroom.jpg",
    alt: "Pharmaceutical sterile cleanroom ready for thermal mapping",
    heightFactor: 0.68,
  },
  {
    id: "07",
    title: "Compressed Gas",
    category: "ISO 8573 Sampling",
    image: "/assets/services/gas-sampling.jpg",
    alt: "Compressed air and nitrogen gas purity sampling equipment",
    heightFactor: 0.92,
  },
];
