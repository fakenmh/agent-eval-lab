// Classificador determinístico para fins didáticos. Não é um LLM.
export function classify(text) {
  const t = text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  if (/\b(atendente|humano)\b/.test(t)) return 'handoff';
  if (/\b(como|onde)\s+(faco para\s+)?devolver\b|\borientacoes de devolucao\b/.test(t)) return 'return_guide';
  if (/\b(cotacao|orcamento|diaria|preco|valor)\b/.test(t)) return 'quote';
  return 'other';
}

export function newSession() {
  return { owner: 'agent', guide: 'not_sent' };
}

// A sessão representa somente uma conversa; chamadas devem ser serializadas.
// O adaptador pode devolver {status:'sent', messageId}, {status:'not_sent'} ou
// um resultado ambíguo. Um envio ambíguo exige reconciliação antes de retentar.
export async function handleMessage({ text, session, sendGuide, infer = classify }) {
  if (session.owner === 'human') return { action: 'human_owned' };

  const intent = infer(text);
  if (intent === 'handoff') {
    session.owner = 'human';
    return { action: 'handoff' };
  }
  if (intent !== 'return_guide') return { action: intent === 'quote' ? 'quote' : 'clarify' };
  if (session.guide === 'sent') return { action: 'already_sent' };
  if (session.guide === 'unknown') return { action: 'reconcile_required' };

  // Estado pessimista antes do efeito: uma exceção não autoriza reenvio cego.
  session.guide = 'unknown';
  try {
    const result = await sendGuide();
    if (result?.status === 'sent' && typeof result.messageId === 'string' && result.messageId.trim()) {
      session.guide = 'sent';
      return { action: 'guide_sent', messageId: result.messageId };
    }
    if (result?.status === 'not_sent') {
      session.guide = 'not_sent';
      return { action: 'guide_failed' };
    }
  } catch {
    // O envio pode ter acontecido antes da exceção.
  }
  return { action: 'reconcile_required' };
}
