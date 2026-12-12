/**
 * Paramètre de requête numérique FACULTATIF : absent ou vide → undefined,
 * sinon un entier positif obligatoire.
 *     @Query('agenceId', EntierOptionnelPipe) agenceId?: number
 * (pour un paramètre obligatoire, utiliser ParseIntPipe de NestJS)
 */
import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class EntierOptionnelPipe implements PipeTransform<string | number | undefined, number | undefined> {
  transform(valeur: string | number | undefined): number | undefined {
    // La validation globale (transform: true) a déjà converti en nombre :
    // un paramètre absent devient NaN.
    if (valeur === undefined || valeur === '' || (typeof valeur === 'number' && Number.isNaN(valeur))) return undefined;
    const nombre = Number(valeur);
    if (!Number.isInteger(nombre) || nombre <= 0) throw new BadRequestException('Identifiant invalide');
    return nombre;
  }
}
