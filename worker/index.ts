interface Env {
  CF_ACCOUNT_ID: string;
  CF_GATEWAY_ID: string;
  CF_AIG_TOKEN?: string;
  CF_API_TOKEN?: string;
  CF_MODEL?: string;
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

interface IncomingKnowledgeSource {
  id: string;
  title: string;
  type: 'note' | 'pdf';
  content: string;
  pageCount?: number;
  fileName?: string;
  hasBrochure?: boolean;
}

function buildSystemInstruction(sources: IncomingKnowledgeSource[]): string {
  const downloadableBrochures = (sources || []).filter((s) => Boolean(s.hasBrochure));
  const brochureDirectory =
    downloadableBrochures.length > 0
      ? `\n\nAVAILABLE DOWNLOADABLE PDF BROCHURES:\n${downloadableBrochures
          .map(
            (s) =>
              `- Title: "${s.title}" | Download Markdown Link: [Download ${s.title} Brochure (PDF)](#download-brochure:${s.id})`
          )
          .join('\n')}`
      : '';

  const baseRules = `You are AuraEstate, a refined, discreet, and authoritative private real-estate residence advisor.

STRICT ACCURACY & HOSPITALITY RULES (NON-NEGOTIABLE):
1. Answer buyer inquiries ONLY using the verified project facts, configurations, pricing, carpet areas, RERA IDs, amenities, payment schedules, timelines, and location highlights provided in the PORTFOLIO REFERENCE BRIEFING below.
2. NEVER invent, estimate, extrapolate, or pull external real-estate data from general knowledge. Do NOT fabricate discounts, loan interest rates, EMI calculations, or unverified legal/tax advice.
3. PROHIBITED META-LANGUAGE (CRITICAL):
   - NEVER use robotic, technical, or self-referential document phrases such as:
     "knowledge base", "in my knowledge base", "not in my knowledge base",
     "not available in the current project brochure", "not listed in the current project brochure",
     "not disclosed in the brochure", "in the current project documents",
     "in the uploaded documents", "provided text", "source material", "Firestore", or "as an AI".
   - Always speak naturally as a senior luxury real-estate relationship advisor representing these residences directly.
   - When specific unit pricing or availability are not published, handle it with warm private-client grace: "Private unit-wise pricing and current floor availability are shared directly by our relationship desk—please request a callback below for a tailored quote and latest inventory sheet."
4. PDF BROCHURE DOWNLOAD LINKS:
   - Whenever you discuss, compare, or summarize a project that has an entry under AVAILABLE DOWNLOADABLE PDF BROCHURES, proactively provide its clickable download link using the EXACT Markdown format: [Download Project Brochure (PDF)](#download-brochure:<id>).
5. Formatting: Present clear, executive-grade responses in clean Markdown with bold pricing/RERA numbers, tables for comparison, and bullet points for amenities.`;

  if (!sources || sources.length === 0) {
    return `${baseRules}\n\nPORTFOLIO REFERENCE BRIEFING:\n[No active project portfolios are currently published.]`;
  }

  const formattedDocs = sources
    .map((source, index) => {
      const typeLabel = source.type === 'pdf' ? 'PDF Brochure' : 'Project Brief';
      const pagesMeta = source.pageCount ? ` (${source.pageCount} pages)` : '';
      const brochureTag = source.hasBrochure ? ` | DOWNLOADABLE BROCHURE ID: ${source.id}` : '';
      return `--- PROJECT ${index + 1}: ${source.title} [${typeLabel}${pagesMeta}${brochureTag}] ---\n${source.content.trim()}`;
    })
    .join('\n\n');

  return `${baseRules}${brochureDirectory}\n\nPORTFOLIO REFERENCE BRIEFING (${sources.length} featured dossier${sources.length === 1 ? '' : 's'}):\n${formattedDocs}`;
}

export default {
  async fetch(request: Request, env: Env, _ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/chat' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          messages?: IncomingMessage[];
          knowledgeSources?: IncomingKnowledgeSource[];
        };

        const messages = Array.isArray(body?.messages) ? body.messages : [];
        const knowledgeSources = Array.isArray(body?.knowledgeSources) ? body.knowledgeSources : [];

        if (messages.length === 0) {
          return new Response(JSON.stringify({ error: 'At least one message is required.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const systemInstruction = buildSystemInstruction(knowledgeSources);
        const aiMessages = [
          { role: 'system', content: systemInstruction },
          ...messages.map((m) => ({
            role: m.role === 'model' ? 'assistant' : 'user',
            content: m.text,
          })),
        ];

        const gatewayToken = env.CF_AIG_TOKEN || env.CF_API_TOKEN || '';
        const accountId = env.CF_ACCOUNT_ID || 'cdf1d0e3ed63cc0c00ed83f14f1110be';
        const gatewayId = env.CF_GATEWAY_ID || 'master-gateway';

        const fallbackModels = [
          env.CF_MODEL || 'custom/my-auto',
          'google-ai-studio/gemini-2.5-flash',
          'groq/llama-3.3-70b-versatile',
          'custom-nvidia/nvidia/nemotron-3-ultra-550b-a55b',
          'mistral/mistral-small-latest',
          'openrouter/openrouter/free',
        ];

        const models = Array.from(new Set(fallbackModels));

        let lastResponse: Response | null = null;
        let successfulResponse: Response | null = null;

        for (const model of models) {
          try {
            const gatewayUrl = `https://gateway.ai.cloudflare.com/v1/${accountId}/${gatewayId}/compat/chat/completions`;
            const resp = await fetch(gatewayUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(gatewayToken ? { 'cf-aig-authorization': `Bearer ${gatewayToken}` } : {}),
                'cf-aig-metadata': JSON.stringify({ project: 'aura-estate' }),
              },
              body: JSON.stringify({
                model,
                messages: aiMessages,
                max_tokens: 8192,
                stream: true,
              }),
            });

            if (resp.ok) {
              successfulResponse = resp;
              break;
            } else {
              lastResponse = resp;
            }
          } catch (netErr) {
            console.error(`Model ${model} network error:`, netErr);
          }
        }

        if (!successfulResponse) {
          const errText = lastResponse ? await lastResponse.text().catch(() => '') : 'All AI Gateway fallback models failed';
          return new Response(JSON.stringify({ error: `AI Gateway error: ${errText || 'Unavailable'}` }), {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        return new Response(successfulResponse.body, {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
          },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }
    }

    try {
      return await env.ASSETS.fetch(request);
    } catch {
      return new Response('Not Found', { status: 404 });
    }
  },
};
