// Registo de erros em memória (sem dados pessoais) para o relatório de diagnóstico.
export const errorLog: { ts: number; msg: string }[] = [];
let done = false;
export function installErrorLog() {
  if (done) return; done = true;
  addEventListener('error', (e) => { errorLog.push({ ts: Date.now(), msg: String(e.message).slice(0, 300) }); if (errorLog.length > 50) errorLog.shift(); });
  addEventListener('unhandledrejection', (e) => { errorLog.push({ ts: Date.now(), msg: 'Promise: ' + String((e.reason && e.reason.message) || e.reason).slice(0, 300) }); if (errorLog.length > 50) errorLog.shift(); });
}
