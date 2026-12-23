import { handleMessage, newSession } from './agent.js';

const session = newSession();
let calls = 0;
const sendGuide = async () => ({ status: 'sent', messageId: `mock-${++calls}` });
for (const text of [
  'Quero retirar sexta e devolver domingo. Qual o valor da diária?',
  'Como faço para devolver?',
  'Como faço para devolver?',
  'Quero falar com um atendente.',
  'Como faço para devolver?',
]) {
  const result = await handleMessage({ text, session, sendGuide });
  console.log(JSON.stringify({ input: text, ...result, toolCalls: calls }));
}
