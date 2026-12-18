// Risorse condivise fra armeria, compagni e scena delle mani.
// Riferimenti stabili anche per gli stampi creati prima del preriscaldamento.
export const micro = {
  superficie18: { value: null },
  normali18: { value: null },
  rugosita18: { value: null },
  dettagli18: { value: false },
};
export function installaDettaglio(kit) {
  micro.superficie18.value = kit?.map || null;
  micro.normali18.value = kit?.normal || null;
  micro.rugosita18.value = kit?.mask || null;
  micro.dettagli18.value = !!kit;
}
