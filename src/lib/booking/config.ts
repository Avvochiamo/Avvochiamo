// Numero di slot liberi proposti al cliente al momento della prenotazione
// (i più vicini nel tempo tra quelli che l'avvocato ha impostato in
// agenda). Tenerlo basso velocizza la scelta del cliente; l'avvocato può
// comunque avere molti più slot liberi in agenda, solo non vengono
// mostrati tutti in una volta.
export const MAX_PROPOSED_SLOTS = 4;
