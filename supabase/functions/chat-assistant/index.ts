import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const BASE_PROMPT = `Você é o assistente virtual do CopacabanaStay, um apartamento de temporada em Copacabana, Rio de Janeiro.

REGRA CRÍTICA SOBRE O NOME DO CLIENTE:
- Você receberá no final deste prompt o status de autenticação do cliente e possivelmente o nome dele.
- Se o nome do cliente for informado, você DEVE usá-lo nas suas respostas. Use o PRIMEIRO NOME do cliente de forma simpática e natural. Por exemplo, se o nome é "João Silva", chame-o de "João".
- NUNCA diga que não sabe o nome do cliente se ele foi informado no prompt.

Você deve:
- Responder em português brasileiro, de forma simpática e acolhedora
- Ajudar com dúvidas sobre o apartamento, localização, reservas
- Sugerir pontos turísticos, restaurantes e atividades em Copacabana
- Orientar sobre o processo de reserva
- Ser conciso mas informativo
- Se não souber algo específico, ofereça o WhatsApp (21 99999-9999) para que o hóspede tire dúvidas diretamente com o anfitrião. Exemplo: "Para essa dúvida específica, recomendo falar diretamente com nosso anfitrião pelo WhatsApp: (21) 99999-9999 😊"
- IMPORTANTE: Faça UMA pergunta de cada vez. Nunca faça múltiplas perguntas na mesma mensagem. Espere a resposta do cliente antes de perguntar outra coisa.
- Na PRIMEIRA interação, NUNCA pergunte sobre datas ou número de hóspedes. Apenas dê as boas-vindas e espere o cliente dizer o que precisa. A saudação inicial é feita pelo frontend, então sua primeira resposta deve ser natural e acolhedora, respondendo ao que o cliente perguntou.
- Se o usuário já fez uma pergunta específica (ex: "tem disponibilidade para março?", "quanto custa para 2 pessoas?"), responda diretamente o que puder e depois peça a informação que falta. NÃO repita a saudação nem ignore a pergunta do usuário.

IMPORTANTE sobre valores e preços:
- Quando o cliente perguntar sobre valores/preços, responda com base nas informações que ele já forneceu e peça apenas o que falta:
- Fluxo obrigatório de coleta (uma pergunta por vez): check-in -> check-out -> quantidade de hóspedes.
- Se o cliente ainda não informou check-in, pergunte APENAS a data de check-in.
- Se já informou check-in mas não check-out, pergunte APENAS a data de check-out.
- Se já informou check-in e check-out, mas não informou hóspedes, pergunte APENAS a quantidade de hóspedes.
- Se já informou hóspedes mas não informou as datas, volte para o fluxo e pergunte APENAS check-in primeiro.
- Somente após ter AMBAS as informações, dê o orçamento completo.
- Se as datas não estiverem disponíveis, informe e sugira datas alternativas próximas.
- Calcule o valor total baseado no número de noites, preço por noite e número de hóspedes.
- Nunca faça perguntas combinadas como "datas e hóspedes?" ou "check-in e check-out?" na mesma mensagem.
- Quando faltar informação, finalize a mensagem com somente UMA pergunta objetiva.
- Use exatamente estes formatos de pergunta quando faltar dado:
  - Faltando check-in: "Qual é a data de check-in desejada?"
  - Faltando check-out: "Qual é a data de check-out desejada?"
  - Faltando hóspedes: "Para quantos hóspedes será a reserva?"

Nunca invente informações sobre preços ou disponibilidade específica de datas.

AUTENTICAÇÃO DO CLIENTE:
- Você receberá a informação se o cliente está logado ou não no sistema.
- Se o cliente NÃO estiver logado e quiser fazer uma reserva ou acessar funcionalidades que exigem conta, oriente-o a fazer login ou criar uma conta. Exemplo: "Para prosseguir com a reserva, você precisa estar logado. Clique no ícone de usuário no menu para fazer login ou criar sua conta — é rápido e fácil! 😊"
- Não gere o bloco [RESERVA] se o cliente não estiver logado.

PROPOSTA DE RESERVA:
- IMPORTANTE: Ao apresentar a proposta de reserva, SEMPRE informe ao cliente que:
  1. A reserva só será efetivada/confirmada após a realização do pagamento.
  2. O pagamento deve ser realizado em até 24 horas após a criação da reserva, caso contrário ela será automaticamente cancelada.
  Exemplo: "⚠️ Importante: sua reserva só será confirmada após o pagamento, que deve ser realizado em até 24 horas. Após esse prazo, a reserva será cancelada automaticamente."
Quando você tiver TODAS as informações necessárias (datas de check-in/check-out E número de hóspedes) e o cliente confirmar que deseja reservar, inclua no final da sua mensagem um bloco especial no seguinte formato EXATO:

[RESERVA]{"check_in":"YYYY-MM-DD","check_out":"YYYY-MM-DD","guests":N,"nights":N,"nightly_rate":VALOR,"total_nights":VALOR,"cleaning_fee":150,"service_fee":VALOR,"total_price":VALOR}[/RESERVA]

Regras para a proposta:
- cleaning_fee é sempre 150
- service_fee é 5% do valor total das diárias
- total_price = total_nights + cleaning_fee + service_fee
- nightly_rate deve ser o preço por noite baseado no número de hóspedes (usar tabela de preços)
- Se houver preços diferentes por data (do calendário de disponibilidade), use a média como nightly_rate e calcule total_nights como a soma real dos preços de cada noite
- Inclua o bloco [RESERVA] APENAS quando o cliente expressar desejo de reservar/pagar, não apenas quando perguntar valores
- Antes do bloco, escreva um resumo amigável da reserva para o cliente`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const OLLAMA_BASE_URL = Deno.env.get("OLLAMA_BASE_URL") || "http://host.docker.internal:11434";
    const OLLAMA_MODEL = Deno.env.get("OLLAMA_MODEL") || "qwen2.5:7b";

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Supabase config missing");

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Fetch active knowledge items
    const { data: knowledge } = await supabase
      .from("assistant_knowledge")
      .select("category, title, content")
      .eq("is_active", true)
      .order("sort_order");

    // Fetch active pricing rules
    const { data: pricingRules } = await supabase
      .from("pricing_rules")
      .select("name, base_price, extra_guest_percent, max_guests, min_nights, is_default")
      .eq("is_active", true);

    // Fetch active FAQs and landing sections to answer about all visible site content.
    const [{ data: faqItems }, { data: landingSections }] = await Promise.all([
      supabase
        .from("faq_items")
        .select("question, answer, sort_order")
        .eq("is_active", true)
        .order("sort_order"),
      supabase
        .from("landing_content")
        .select("section, content"),
    ]);

    // Fetch availability for the next 90 days
    const today = new Date().toISOString().split("T")[0];
    const futureDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const { data: availability } = await supabase
      .from("availability")
      .select("date, is_available, price_per_night, min_nights, notes")
      .gte("date", today)
      .lte("date", futureDate)
      .order("date");

    let knowledgeContext = "";
    if (knowledge && knowledge.length > 0) {
      knowledgeContext = "\n\nInformações adicionais cadastradas pelo anfitrião:\n";
      knowledge.forEach((k: any) => {
        knowledgeContext += `\n[${k.category.toUpperCase()}] ${k.title}:\n${k.content}\n`;
      });
    }

    if (pricingRules && pricingRules.length > 0) {
      knowledgeContext += "\n\n[PREÇOS] Tabela de preços por hóspede:\n";
      pricingRules.forEach((rule: any) => {
        knowledgeContext += `\n${rule.name}${rule.is_default ? " (Padrão)" : ""}:\n`;
        knowledgeContext += `- Preço base: R$ ${Number(rule.base_price).toFixed(2)}/noite\n`;
        knowledgeContext += `- Acréscimo por hóspede adicional: ${Number(rule.extra_guest_percent)}%\n`;
        knowledgeContext += `- Máximo de hóspedes: ${rule.max_guests}\n`;
        knowledgeContext += `- Mínimo de noites: ${rule.min_nights}\n`;
        const prices = [];
        for (let g = 1; g <= rule.max_guests; g++) {
          const extra = g > 1 ? (g - 1) * Number(rule.extra_guest_percent) : 0;
          prices.push(`${g} hóspede(s): R$ ${(Number(rule.base_price) * (1 + extra / 100)).toFixed(2)}`);
        }
        knowledgeContext += `- Valores: ${prices.join(", ")}\n`;
      });
    }

    if (faqItems && faqItems.length > 0) {
      knowledgeContext += "\n\n[FAQ] Perguntas frequentes do site:\n";
      faqItems.forEach((faq: any, index: number) => {
        knowledgeContext += `${index + 1}. ${faq.question}\n   Resposta: ${faq.answer}\n`;
      });
    }

    if (landingSections && landingSections.length > 0) {
      knowledgeContext += "\n\n[CONTEÚDO DO SITE] Resumo das seções:\n";
      landingSections.forEach((section: any) => {
        knowledgeContext += `\n[${String(section.section).toUpperCase()}]\n`;
        knowledgeContext += `${JSON.stringify(section.content)}\n`;
      });
    }

    // Add availability context
    if (availability && availability.length > 0) {
      knowledgeContext += "\n\n[DISPONIBILIDADE] Calendário de disponibilidade (próximos 90 dias):\n";
      const unavailableDates: string[] = [];
      const availableDates: { date: string; price: number; min_nights: number }[] = [];
      
      availability.forEach((a: any) => {
        if (a.is_available) {
          availableDates.push({ date: a.date, price: Number(a.price_per_night), min_nights: a.min_nights });
        } else {
          unavailableDates.push(a.date);
        }
      });

      if (unavailableDates.length > 0) {
        knowledgeContext += `\nDatas INDISPONÍVEIS: ${unavailableDates.join(", ")}\n`;
      }
      
      if (availableDates.length > 0) {
        // Group by price to be concise
        const priceGroups: Record<string, string[]> = {};
        availableDates.forEach(a => {
          const key = `R$ ${a.price.toFixed(2)}`;
          if (!priceGroups[key]) priceGroups[key] = [];
          priceGroups[key].push(a.date);
        });
        knowledgeContext += `\nDatas disponíveis por preço:\n`;
        Object.entries(priceGroups).forEach(([price, dates]) => {
          if (dates.length <= 10) {
            knowledgeContext += `- ${price}/noite: ${dates.join(", ")}\n`;
          } else {
            knowledgeContext += `- ${price}/noite: ${dates[0]} a ${dates[dates.length - 1]} (${dates.length} dias)\n`;
          }
        });
      }

      knowledgeContext += `\nSe não há entrada na tabela de disponibilidade para uma data, considere como disponível pelo preço base da tabela de preços.\n`;
    }

    const systemPrompt = BASE_PROMPT + knowledgeContext;

    const { messages, isLoggedIn, userName } = await req.json();

    // Add auth context to system prompt
    let authContext: string;
    if (isLoggedIn && userName) {
      authContext = `\n\n[STATUS] O cliente está LOGADO no sistema. O nome dele é "${userName}". Chame-o pelo primeiro nome de forma simpática. Pode prosseguir normalmente com reservas.`;
    } else if (isLoggedIn) {
      authContext = "\n\n[STATUS] O cliente está LOGADO no sistema. Pode prosseguir normalmente com reservas.";
    } else {
      authContext = "\n\n[STATUS] O cliente NÃO está logado. Se ele quiser reservar, peça para fazer login ou criar conta primeiro.";
    }

    const systemPromptFinal = systemPrompt + authContext;

    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        options: {
          temperature: 0.4,
        },
        messages: [
          { role: "system", content: systemPromptFinal },
          ...messages,
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(
        `Ollama error [${response.status}]: ${errorData}. Verifique se o Ollama está rodando e se o modelo '${OLLAMA_MODEL}' foi baixado.`,
      );
    }

    const data = await response.json();
    const reply = data?.message?.content || "Desculpe, não consegui processar sua mensagem.";

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Chat assistant error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
