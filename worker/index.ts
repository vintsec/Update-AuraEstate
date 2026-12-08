interface Env {
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_GATEWAY_ID?: string;
  CLOUDFLARE_AI_GATEWAY_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
  CF_GATEWAY_ID?: string;
  CF_AIG_TOKEN?: string;
  CF_API_TOKEN?: string;
  CF_MODEL?: string;

  NVIDIA_API_KEY?: string;
  NVIDIA_MODEL?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  MISTRAL_API_KEY?: string;
  MISTRAL_MODEL?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;

  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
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

interface FallbackTarget {
  name: string;
  provider: string;
  model: string;
  url: string;
  apiKey?: string;
  isNativeGemini?: boolean;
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

        // Sanitize and filter prior conversation turns
        const sanitizedMessages = messages
          .filter((m) => {
            if (!m || typeof m.text !== 'string') return false;
            const txt = m.text.trim();
            if (txt.length === 0) return false;
            if (m.isError) return false;
            return true;
          })
          .map((m) => ({
            role: m.role === 'model' ? 'assistant' : 'user',
            content: m.text.trim(),
          }));

        if (sanitizedMessages.length === 0) {
          return new Response(JSON.stringify({ error: 'Message content cannot be empty.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const systemInstruction = buildSystemInstruction(knowledgeSources);

        const accountId =
          env.CLOUDFLARE_ACCOUNT_ID || env.CF_ACCOUNT_ID || 'cdf1d0e3ed63cc0c00ed83f14f1110be';
        const gatewayId = env.CLOUDFLARE_GATEWAY_ID || env.CF_GATEWAY_ID || 'master-gateway';
        const gatewayToken =
          env.CLOUDFLARE_AI_GATEWAY_TOKEN || env.CF_AIG_TOKEN || env.CF_API_TOKEN || '';
        const gatewayRoot = `https://gateway.ai.cloudflare.com/v1/${accountId}/${gatewayId}`;

        // Build fallback targets chain dynamically
        const targets: FallbackTarget[] = [];

        // 1. NVIDIA / Custom NVIDIA
        if (env.NVIDIA_MODEL) {
          targets.push({
            name: 'NVIDIA',
            provider: 'custom-nvidia',
            model: env.NVIDIA_MODEL,
            url: `${gatewayRoot}/custom-nvidia/v1/chat/completions`,
            apiKey: env.NVIDIA_API_KEY,
          });
        }

        // 2. OpenAI
        if (env.OPENAI_MODEL) {
          targets.push({
            name: 'OpenAI',
            provider: 'openai',
            model: env.OPENAI_MODEL,
            url: `${gatewayRoot}/openai/v1/chat/completions`,
            apiKey: env.OPENAI_API_KEY,
          });
        }

        // 3. Google AI Studio / Gemini
        if (env.GEMINI_MODEL) {
          targets.push({
            name: 'Google AI Studio',
            provider: 'google-ai-studio',
            model: env.GEMINI_MODEL,
            url: `${gatewayRoot}/google-ai-studio/v1beta/models/${env.GEMINI_MODEL}:generateContent`,
            apiKey: env.GEMINI_API_KEY,
            isNativeGemini: true,
          });
        }

        // 4. Groq
        if (env.GROQ_MODEL) {
          targets.push({
            name: 'Groq',
            provider: 'groq',
            model: env.GROQ_MODEL,
            url: `${gatewayRoot}/groq/openai/v1/chat/completions`,
            apiKey: env.GROQ_API_KEY,
          });
        }

        // 5. Mistral
        if (env.MISTRAL_MODEL) {
          targets.push({
            name: 'Mistral',
            provider: 'mistral',
            model: env.MISTRAL_MODEL,
            url: `${gatewayRoot}/mistral/v1/chat/completions`,
            apiKey: env.MISTRAL_API_KEY,
          });
        }

        // 6. OpenRouter
        if (env.OPENROUTER_MODEL) {
          targets.push({
            name: 'OpenRouter',
            provider: 'openrouter',
            model: env.OPENROUTER_MODEL,
            url: `${gatewayRoot}/openrouter/v1/chat/completions`,
            apiKey: env.OPENROUTER_API_KEY,
          });
        }

        // Default fallback sequence
        const defaultModels = [
          env.CF_MODEL || 'custom/my-auto',
          'google-ai-studio/gemini-2.5-flash',
          'groq/llama-3.3-70b-versatile',
          'custom-nvidia/nvidia/nemotron-3-ultra-550b-a55b',
          'mistral/mistral-small-latest',
          'openrouter/openrouter/free',
        ];

        for (const dm of defaultModels) {
          if (!targets.some((t) => t.model === dm)) {
            const isGemini = dm.includes('gemini');
            if (isGemini) {
              const cleanModel = dm.replace('google-ai-studio/', '');
              targets.push({
                name: `Default (${dm})`,
                provider: 'google-ai-studio',
                model: cleanModel,
                url: `${gatewayRoot}/google-ai-studio/v1beta/models/${cleanModel}:generateContent`,
                isNativeGemini: true,
              });
            } else {
              let prov = 'compat';
              if (dm.startsWith('groq/')) prov = 'groq';
              else if (dm.startsWith('custom-nvidia/')) prov = 'custom-nvidia';
              else if (dm.startsWith('mistral/')) prov = 'mistral';
              else if (dm.startsWith('openrouter/')) prov = 'openrouter';
              else if (dm.startsWith('openai/')) prov = 'openai';

              targets.push({
                name: `Default (${dm})`,
                provider: prov,
                model: dm,
                url: `${gatewayRoot}/${prov}/v1/chat/completions`,
              });
            }
          }
        }

        const attemptLogs: Array<{
          provider: string;
          model: string;
          status?: number;
          error?: string;
          latencyMs: number;
        }> = [];

        for (const target of targets) {
          const startTime = Date.now();
          const attemptId = `aig-${startTime}-${Math.random().toString(36).substring(2, 7)}`;
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 25000);

          try {
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              'cf-aig-collect-log': 'true',
              'cf-aig-event-id': attemptId,
              'cf-aig-metadata': JSON.stringify({
                app: 'ai-tech-stack-advisor',
                provider: target.provider,
                model: target.model,
              }),
              'cf-aig-request-timeout': '25000',
              ...(gatewayToken ? { 'cf-aig-authorization': `Bearer ${gatewayToken}` } : {}),
              ...(target.apiKey ? { 'Authorization': `Bearer ${target.apiKey}` } : {}),
            };

            let bodyPayload: unknown;
            if (target.isNativeGemini) {
              bodyPayload = {
                contents: sanitizedMessages.map((m) => ({
                  role: m.role === 'assistant' ? 'model' : 'user',
                  parts: [{ text: m.content }],
                })),
                systemInstruction: {
                  parts: [{ text: systemInstruction }],
                },
                generationConfig: {
                  maxOutputTokens: 8192,
                },
              };
            } else {
              bodyPayload = {
                model: target.model,
                messages: [
                  { role: 'system', content: systemInstruction },
                  ...sanitizedMessages,
                ],
                max_tokens: 8192,
                stream: true,
              };
            }

            const resp = await fetch(target.url, {
              method: 'POST',
              headers,
              body: JSON.stringify(bodyPayload),
              signal: controller.signal,
            });

            clearTimeout(timeoutId);
            const latencyMs = Date.now() - startTime;

            if (resp.ok && resp.body) {
              return new Response(resp.body, {
                status: 200,
                headers: {
                  'Content-Type': 'text/event-stream; charset=utf-8',
                  'Cache-Control': 'no-cache, no-transform',
                  'Connection': 'keep-alive',
                  'X-AI-Provider': target.provider,
                  'X-AI-Model': target.model,
                },
              });
            } else {
              const errBody = await resp.text().catch(() => '');
              attemptLogs.push({
                provider: target.provider,
                model: target.model,
                status: resp.status,
                error: errBody.slice(0, 300),
                latencyMs,
              });
            }
          } catch (err) {
            clearTimeout(timeoutId);
            const latencyMs = Date.now() - startTime;
            attemptLogs.push({
              provider: target.provider,
              model: target.model,
              error: err instanceof Error ? err.message : String(err),
              latencyMs,
            });
          }
        }

        return new Response(
          JSON.stringify({
            error: 'All AI Gateway fallback models and providers failed.',
            attempts: attemptLogs,
          }),
          {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
          }
        );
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
