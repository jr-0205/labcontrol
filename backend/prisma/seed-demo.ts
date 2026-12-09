import { runSeed } from './seed-helpers.js';

runSeed(false, {
  emailDomain: 'labcontrol.edu',
  codePrefix: 'LAB',
  groupName: 'Laboratorio A',
}).catch((error: unknown) => {
  console.error('[seed-demo] Error al sembrar datos de demostración:', error);
  process.exit(1);
});
