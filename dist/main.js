"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
async function demarrer() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.set('trust proxy', 1);
    app.useBodyParser('json', { limit: '2mb' });
    app.setGlobalPrefix('api');
    const origines = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true;
    app.enableCors({ origin: origines });
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    const port = Number(process.env.PORT || 3010);
    await app.listen(port, process.env.HOTE || '0.0.0.0');
    console.log(`API PRESSING SMART CI démarrée sur http://localhost:${port}/api`);
}
demarrer();
//# sourceMappingURL=main.js.map