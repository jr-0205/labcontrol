import { runSeed } from './seed-helpers.js';

runSeed(true, {
  emailDomain: 'labcontrol.test',
  codePrefix: 'TEST',
  groupName: 'Grupo de Pruebas',
}).catch((error: unknown) => {
  console.error('[seed-test] Error al sembrar datos de prueba:', error);
  process.exit(1);
});
