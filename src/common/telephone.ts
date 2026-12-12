/**
 * =============================================================================
 * NUMÉROS DE TÉLÉPHONE
 * =============================================================================
 * Le numéro est la clé de recherche des clients (cahier §4.1). Il est stocké
 * uniquement en chiffres, pour que « +225 07 07 12 34 56 », « 0707123456 » et
 * « 07 07 12 34 56 » désignent le même client :
 *   - l'indicatif de la Côte d'Ivoire (+225 / 00225) est retiré devant un
 *     numéro local à 10 chiffres ;
 *   - un numéro étranger garde son indicatif (ex. 33612345678).
 * L'affichage par groupes de 2 chiffres est fait par l'application web.
 * =============================================================================
 */
export function normaliserTelephone(saisie: string): string {
  let chiffres = (saisie || '').replace(/\D/g, '');
  if (chiffres.startsWith('00')) chiffres = chiffres.slice(2);
  if (chiffres.startsWith('225') && chiffres.length === 13) chiffres = chiffres.slice(3);
  return chiffres;
}

/** « 0707123456 » → « 07 ** ** ** 56 » (ticket : téléphone masqué, cahier §12.1) */
export function masquerTelephone(telephone: string): string {
  if (!telephone || telephone.length < 6) return telephone;
  const debut = telephone.slice(0, 2);
  const fin = telephone.slice(-2);
  return `${debut} ** ** ** ${fin}`;
}
