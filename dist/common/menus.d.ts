export interface MenuAffectable {
    code: string;
    libelle: string;
    section: string;
    permissions: string[];
}
export declare const MENUS_AFFECTABLES: MenuAffectable[];
export declare const CODES_MENUS: string[];
export declare function permissionsDesMenus(codes: string[]): string[];
