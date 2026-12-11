import { PipeTransform } from '@nestjs/common';
export declare class EntierOptionnelPipe implements PipeTransform<string | number | undefined, number | undefined> {
    transform(valeur: string | number | undefined): number | undefined;
}
