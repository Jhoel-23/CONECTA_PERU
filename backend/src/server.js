import 'dotenv/config';
import { app } from './app.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

app.listen(port, host, () => {

    console.log('\n========================================');
    console.log('  CONECTA PERU S16 V2');
    console.log('  SUNARP + FARMACIA');
    console.log('========================================\n');

    console.log(`Portal:    http://localhost:${port}/`);
    console.log(`SUNARP:    http://localhost:${port}/sunarp/`);
    console.log(`FARMACIA:  http://localhost:${port}/farmacia/`);
    console.log(`API:       http://localhost:${port}/api/salud`);

    console.log('\nServidor operativo.\n');
});