import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

const COOKIE_CONSENT_KEY = "copacabana-cookie-consent-v1";

type CookieConsent = {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
};

function saveConsent(consent: Omit<CookieConsent, "timestamp">) {
  const payload: CookieConsent = {
    ...consent,
    timestamp: new Date().toISOString(),
  };
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(payload));
}

const CookieBanner = () => {
  const alreadyConsented = useMemo(() => {
    if (typeof window === "undefined") return true;
    return !!localStorage.getItem(COOKIE_CONSENT_KEY);
  }, []);

  const [visible, setVisible] = useState(!alreadyConsented);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);

  if (!visible) return null;

  const acceptAll = () => {
    saveConsent({ necessary: true, analytics: true, marketing: true });
    setVisible(false);
  };

  const rejectOptional = () => {
    saveConsent({ necessary: true, analytics: false, marketing: false });
    setVisible(false);
  };

  const savePreferences = () => {
    saveConsent({ necessary: true, analytics, marketing });
    setVisible(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-3 md:p-4">
      <div className="mx-auto w-full max-w-3xl rounded-xl border border-border/80 bg-card/95 shadow-soft backdrop-blur">
        <div className="p-3 md:p-4 space-y-2">
          <div className="flex items-start gap-2">
            <div className="mt-0.5 rounded-md bg-primary/10 p-1.5">
              <ShieldCheck size={14} className="text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Cookies</p>
              <p className="text-xs text-muted-foreground">
                Usamos cookies necessários e, com seu consentimento, análise e marketing.
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Saiba mais na <Link to="/politica-de-cookies" className="text-primary underline">Política de Cookies</Link>.
              </p>
            </div>
          </div>

          {showPrefs && (
            <div className="rounded-lg border bg-muted/30 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium">Cookies necessários</p>
                  <p className="text-[11px] text-muted-foreground">Sempre ativos.</p>
                </div>
                <Switch checked disabled />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium">Cookies de análise</p>
                  <p className="text-[11px] text-muted-foreground">Medição de acesso e performance.</p>
                </div>
                <Switch checked={analytics} onCheckedChange={setAnalytics} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium">Cookies de marketing</p>
                  <p className="text-[11px] text-muted-foreground">Personalização de campanhas.</p>
                </div>
                <Switch checked={marketing} onCheckedChange={setMarketing} />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 justify-end">
            {!showPrefs ? (
              <>
                <Button size="sm" variant="ghost" onClick={() => setShowPrefs(true)}>Preferências</Button>
                <Button size="sm" variant="outline" onClick={rejectOptional}>Rejeitar</Button>
                <Button size="sm" onClick={acceptAll} className="bg-ocean-gradient text-primary-foreground">Aceitar</Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="outline" onClick={() => setShowPrefs(false)}>Voltar</Button>
                <Button size="sm" onClick={savePreferences} className="bg-ocean-gradient text-primary-foreground">Salvar</Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
