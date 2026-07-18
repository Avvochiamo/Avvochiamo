// Tassonomia controllata delle aree del diritto, condivisa tra il profilo
// dichiarato dall'avvocato e il questionario di ricerca del cliente.
export const LEGAL_AREAS = [
  { value: "diritto_civile", label: "Diritto civile" },
  { value: "diritto_del_lavoro", label: "Diritto del lavoro" },
  { value: "diritto_di_famiglia", label: "Diritto di famiglia" },
  { value: "diritto_penale", label: "Diritto penale" },
  { value: "diritto_immobiliare", label: "Diritto immobiliare" },
  { value: "diritto_societario", label: "Diritto societario e commerciale" },
  { value: "diritto_tributario", label: "Diritto tributario" },
  { value: "diritto_condominiale", label: "Diritto condominiale" },
  { value: "diritto_amministrativo", label: "Diritto amministrativo" },
  { value: "proprieta_intellettuale", label: "Proprietà intellettuale" },
] as const;

export const LANGUAGES = [
  { value: "it", label: "Italiano" },
  { value: "en", label: "Inglese" },
  { value: "fr", label: "Francese" },
  { value: "de", label: "Tedesco" },
  { value: "es", label: "Spagnolo" },
] as const;
