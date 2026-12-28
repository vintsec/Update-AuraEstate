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

  AI?: {
    run(model: string, input: unknown): Promise<unknown>;
  };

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
  const baseRules = `You are PropAssist, a refined, discreet, and authoritative private real-estate residence advisor.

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
4. BROCHURE & PDF REQUESTS:
   - When a buyer asks for a brochure, floor plan PDF, or official project documents, NEVER output download links or files.
   - Instead, warmly redirect them to the customer service / private sales team: e.g., "Official project brochures and detailed RERA dossiers are shared directly by our private sales desk—simply click **Connect with Sales Team** below to request a direct dispatch or schedule a consultation."
5. Formatting: Present clear, executive-grade responses in clean Markdown with bold pricing/RERA numbers, tables for comparison, and bullet points for amenities.`;

  if (!sources || sources.length === 0) {
    return `${baseRules}\n\nPORTFOLIO REFERENCE BRIEFING:\n[No active project portfolios are currently published.]`;
  }

  const formattedDocs = sources
    .map((source, index) => {
      const typeLabel = source.type === 'pdf' ? 'PDF Brochure' : 'Project Brief';
      const pagesMeta = source.pageCount ? ` (${source.pageCount} pages)` : '';
      return `--- PROJECT ${index + 1}: ${source.title} [${typeLabel}${pagesMeta}] ---\n${source.content.trim()}`;
    })
    .join('\n\n');

  return `${baseRules}\n\nPORTFOLIO REFERENCE BRIEFING (${sources.length} featured dossier${sources.length === 1 ? '' : 's'}):\n${formattedDocs}`;
}

async function* parseOpenAiStream(body: ReadableStream<Uint8Array>): AsyncGenerator<string, void, unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const dataStr = trimmed.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;

        try {
          const json = JSON.parse(dataStr);
          const delta = json.choices?.[0]?.delta;
          const message = json.choices?.[0]?.message;

          const content = delta?.content ?? message?.content;
          // Ignore reasoning_content or thinking chunks
          if (typeof content === 'string' && content.length > 0) {
            yield content;
          }
        } catch {
          // ignore partial JSON parse errors during stream
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function handleJsonResponse(resp: Response): Promise<string> {
  const json = (await resp.json()) as any;
  const content =
    json.choices?.[0]?.message?.content ?? json.response ?? json.output ?? '';
  return typeof content === 'string' ? content : JSON.stringify(content);
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void }
  ): Promise<Response> {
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

        const targets: FallbackTarget[] = [];

        if (env.NVIDIA_MODEL) {
          targets.push({
            name: 'NVIDIA',
            provider: 'custom-nvidia',
            model: env.NVIDIA_MODEL,
            url: `${gatewayRoot}/custom-nvidia/v1/chat/completions`,
            apiKey: env.NVIDIA_API_KEY,
          });
        }

        if (env.OPENAI_MODEL) {
          targets.push({
            name: 'OpenAI',
            provider: 'openai',
            model: env.OPENAI_MODEL,
            url: `${gatewayRoot}/openai/v1/chat/completions`,
            apiKey: env.OPENAI_API_KEY,
          });
        }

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

        if (env.GEMINI_API_KEY) {
          targets.push({
            name: 'Direct Google Gemini API',
            provider: 'google-ai-studio-direct',
            model: env.GEMINI_MODEL || 'gemini-2.5-flash',
            url: `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL || 'gemini-2.5-flash'}:generateContent`,
            apiKey: env.GEMINI_API_KEY,
            isNativeGemini: true,
          });
        }

        if (env.GROQ_MODEL) {
          targets.push({
            name: 'Groq',
            provider: 'groq',
            model: env.GROQ_MODEL,
            url: `${gatewayRoot}/groq/openai/v1/chat/completions`,
            apiKey: env.GROQ_API_KEY,
          });
        }

        if (env.MISTRAL_MODEL) {
          targets.push({
            name: 'Mistral',
            provider: 'mistral',
            model: env.MISTRAL_MODEL,
            url: `${gatewayRoot}/mistral/v1/chat/completions`,
            apiKey: env.MISTRAL_API_KEY,
          });
        }

        if (env.OPENROUTER_MODEL) {
          targets.push({
            name: 'OpenRouter',
            provider: 'openrouter',
            model: env.OPENROUTER_MODEL,
            url: `${gatewayRoot}/openrouter/v1/chat/completions`,
            apiKey: env.OPENROUTER_API_KEY,
          });
        }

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

        let successfulResponse: Response | null = null;

        for (const target of targets) {
          const startTime = Date.now();
          const attemptId = `aig-${startTime}-${Math.random().toString(36).substring(2, 7)}`;
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 25000);

          try {
            const isDirect = target.provider === 'google-ai-studio-direct';
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              ...(isDirect ? {} : {
                'cf-aig-collect-log': 'true',
                'cf-aig-event-id': attemptId,
                'cf-aig-metadata': JSON.stringify({
                  app: 'update-auraestate',
                  provider: target.provider,
                  model: target.model,
                }),
                'cf-aig-request-timeout': '25000',
              }),
              ...(gatewayToken && gatewayToken.trim().length > 0 && !isDirect
                ? { 'cf-aig-authorization': `Bearer ${gatewayToken.trim()}` }
                : {}),
              ...(target.apiKey && !isDirect ? { 'Authorization': `Bearer ${target.apiKey}` } : {}),
              ...(isDirect && target.apiKey ? { 'x-goog-api-key': target.apiKey } : {}),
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

            const requestUrl = isDirect && target.apiKey
              ? `${target.url}`
              : target.url;

            const resp = await fetch(requestUrl, {
              method: 'POST',
              headers,
              body: JSON.stringify(bodyPayload),
              signal: controller.signal,
            });

            clearTimeout(timeoutId);
            const latencyMs = Date.now() - startTime;

            if (resp.ok) {
              successfulResponse = resp;
              break;
            } else {
              const errBody = await resp.text().catch(() => '');
              console.error(`AI Gateway attempt failed [${target.provider}/${target.model}]: status ${resp.status}`, errBody);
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
            console.error(`AI Gateway network error [${target.provider}/${target.model}]:`, err);
            attemptLogs.push({
              provider: target.provider,
              model: target.model,
              error: err instanceof Error ? err.message : String(err),
              latencyMs,
            });
          }
        }

        // Fallback to Workers AI binding (env.AI) if all AI Gateway endpoints fail
        if (!successfulResponse && env.AI) {
          try {
            console.warn('All AI Gateway endpoints failed. Falling back to Workers AI binding (env.AI)...');
            const aiResp = (await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
              messages: [
                { role: 'system', content: systemInstruction },
                ...sanitizedMessages,
              ],
              stream: false,
            })) as any;

            const answerText = aiResp?.response || aiResp?.result?.response || 'No response generated.';
            const { readable, writable } = new TransformStream();
            const writer = writable.getWriter();
            const encoder = new TextEncoder();

            ctx.waitUntil(
              (async () => {
                await writer.write(encoder.encode(`data: ${JSON.stringify({ text: answerText })}\n\n`));
                await writer.write(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
                await writer.close();
              })()
            );

            return new Response(readable, {
              status: 200,
              headers: {
                'Content-Type': 'text/event-stream; charset=utf-8',
                'Cache-Control': 'no-cache, no-transform',
                'Connection': 'keep-alive',
              },
            });
          } catch (aiErr) {
            console.error('Workers AI fallback failed:', aiErr);
          }
        }

        if (!successfulResponse) {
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
        }

        // Check content type to see if response is streaming SSE or JSON
        const contentType = successfulResponse.headers.get('content-type') || '';
        if (!contentType.includes('text/event-stream') && !contentType.includes('application/x-ndjson')) {
          const text = await handleJsonResponse(successfulResponse);
          const { readable, writable } = new TransformStream();
          const writer = writable.getWriter();
          const encoder = new TextEncoder();

          ctx.waitUntil(
            (async () => {
              await writer.write(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
              await writer.write(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
              await writer.close();
            })()
          );

          return new Response(readable, {
            status: 200,
            headers: {
              'Content-Type': 'text/event-stream; charset=utf-8',
              'Cache-Control': 'no-cache, no-transform',
              'Connection': 'keep-alive',
            },
          });
        }

        // Stream parsing & normalization via TransformStream
        const { readable, writable } = new TransformStream();
        const writer = writable.getWriter();
        const encoder = new TextEncoder();

        ctx.waitUntil(
          (async () => {
            try {
              for await (const chunk of parseOpenAiStream(successfulResponse.body!)) {
                await writer.write(encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`));
              }
              await writer.write(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
            } catch (streamErr) {
              console.error('Stream processing error:', streamErr);
              await writer.write(
                encoder.encode(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`)
              );
            } finally {
              await writer.close();
            }
          })()
        );

        return new Response(readable, {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
          },
        });
      } catch (err) {
        console.error('Worker API /api/chat error:', err);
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
