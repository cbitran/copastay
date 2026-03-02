import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";

const legalConfig = {
  "/termos-de-uso": {
    section: "terms_of_use",
    title: "Termos de Uso",
    fallback: `# Termos de Uso\n\nAo utilizar o Copacabana Stay, você concorda em fornecer informações verdadeiras no cadastro e utilizar a plataforma de forma lícita.\n\nReservas estão sujeitas à confirmação de pagamento e às regras de cancelamento vigentes.\n\nO uso indevido da plataforma poderá resultar em bloqueio de conta.`,
  },
  "/politica-de-privacidade": {
    section: "privacy_policy",
    title: "Política de Privacidade",
    fallback: `# Política de Privacidade\n\nTratamos seus dados pessoais para cadastro, gestão de reservas e comunicação sobre sua hospedagem.\n\nOs dados são armazenados com medidas de segurança compatíveis e não são vendidos a terceiros.\n\nVocê pode solicitar atualização ou exclusão de dados conforme legislação aplicável.`,
  },
  "/politica-de-cookies": {
    section: "cookie_policy",
    title: "Política de Cookies",
    fallback: `# Política de Cookies\n\nUtilizamos cookies essenciais para funcionamento do site.\n\nCookies opcionais (análise e marketing) são usados somente com seu consentimento e podem ser alterados a qualquer momento nas preferências de cookies.`,
  },
} as const;

const LegalPage = () => {
  const { pathname } = useLocation();

  const config = useMemo(() => {
    return legalConfig[pathname as keyof typeof legalConfig] || legalConfig["/termos-de-uso"];
  }, [pathname]);

  const { data } = useQuery({
    queryKey: ["landing-content", config.section],
    queryFn: async () => {
      const { data } = await supabase
        .from("landing_content")
        .select("content")
        .eq("section", config.section)
        .maybeSingle();

      return data?.content as { body?: string } | null;
    },
  });

  const body = data?.body?.trim() || config.fallback;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-4xl px-4 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} /> Voltar para o site
        </Link>

        <div className="mt-6 rounded-2xl border bg-card p-6 md:p-8 shadow-soft">
          <h1 className="font-display text-3xl font-bold mb-6">{config.title}</h1>
          <div className="prose prose-slate max-w-none text-foreground prose-headings:font-display">
            <ReactMarkdown>{body}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LegalPage;
