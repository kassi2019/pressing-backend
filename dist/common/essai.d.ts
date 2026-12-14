import { UnauthorizedException } from '@nestjs/common';
export declare const CODE_ESSAI_EXPIRE = "ESSAI_EXPIRE";
export declare function essaiExpire(pressing: {
    finEssaiLe: Date | null;
} | null | undefined, maintenant?: Date): boolean;
export declare function erreurEssaiExpire(): UnauthorizedException;
