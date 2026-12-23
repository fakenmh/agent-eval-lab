import test from 'node:test';
import assert from 'node:assert/strict';
import { handleMessage, newSession } from '../src/agent.js';

function fixture(outcomes = [{ status: 'sent', messageId: 'mock-001' }]) {
  let calls = 0;
  const session = newSession();
  const sendGuide = async () => {
    const result = outcomes[calls++];
    if (result instanceof Error) throw result;
    return result;
  };
  return {
    session,
    get calls() { return calls; },
    send: text => handleMessage({ text, session, sendGuide }),
  };
}

test('uma cotação com data de devolução não dispara o guia', async () => {
  const f = fixture();
  const result = await f.send('Quero retirar sexta e devolver domingo. Qual o valor da diária?');
  assert.equal(result.action, 'quote');
  assert.equal(f.calls, 0);
});
test('pedido direto de orientação dispara o guia uma vez', async () => {
  const f = fixture();
  const result = await f.send('Como faço para devolver?');
  assert.deepEqual(result, { action: 'guide_sent', messageId: 'mock-001' });
  assert.equal(f.session.guide, 'sent');
  assert.equal(f.calls, 1);
});
test('repetir a pergunta após sucesso não aciona a ferramenta novamente', async () => {
  const f = fixture();
  await f.send('Como faço para devolver?');
  assert.equal((await f.send('Como faço para devolver?')).action, 'already_sent');
  assert.equal(f.calls, 1);
});
test('handoff humano bloqueia efeitos posteriores do agente', async () => {
  const f = fixture();
  assert.equal((await f.send('Quero falar com um atendente.')).action, 'handoff');
  assert.equal((await f.send('Como faço para devolver?')).action, 'human_owned');
  assert.equal(f.calls, 0);
});
test('sucesso sem identificador é ambíguo e não permite reenvio cego', async () => {
  const f = fixture([{ status: 'sent', messageId: '' }]);
  assert.equal((await f.send('Como faço para devolver?')).action, 'reconcile_required');
  assert.equal((await f.send('Como faço para devolver?')).action, 'reconcile_required');
  assert.equal(f.calls, 1);
});
test('falha explícita permite tentar novamente, se a entrega foi descartada', async () => {
  const f = fixture([{ status: 'not_sent' }, { status: 'sent', messageId: 'mock-002' }]);
  assert.equal((await f.send('Como faço para devolver?')).action, 'guide_failed');
  assert.equal((await f.send('Como faço para devolver?')).action, 'guide_sent');
  assert.equal(f.calls, 2);
});
test('timeout ambíguo requer reconciliação sem repetir o envio', async () => {
  const f = fixture([new Error('timeout simulado')]);
  assert.equal((await f.send('Como faço para devolver?')).action, 'reconcile_required');
  assert.equal((await f.send('Como faço para devolver?')).action, 'reconcile_required');
  assert.equal(f.calls, 1);
});
test('o estado de uma conversa não interfere na outra', async () => {
  const a = fixture();
  const b = fixture();
  await a.send('Como faço para devolver?');
  assert.equal((await b.send('Como faço para devolver?')).action, 'guide_sent');
  assert.equal(b.calls, 1);
});
