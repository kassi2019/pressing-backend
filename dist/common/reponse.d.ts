import { ArgumentsHost, CallHandler, ExceptionFilter, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
export declare class ReponseAvecMessage<T> {
    readonly data: T;
    readonly message: string;
    constructor(data: T, message: string);
}
export declare function avecMessage<T>(data: T, message: string): ReponseAvecMessage<T>;
export declare class FormatReponseInterceptor implements NestInterceptor {
    intercept(_context: ExecutionContext, suite: CallHandler): Observable<unknown>;
}
export declare class FiltreErreurs implements ExceptionFilter {
    private readonly logger;
    catch(erreur: unknown, hote: ArgumentsHost): void;
}
