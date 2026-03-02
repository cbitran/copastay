import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { COUNTRIES, BRAZIL_STATES, getCitiesForState } from "@/lib/locationData";
import { Lock, ChevronsUpDown, Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfileFormProps {
  userId: string;
}

const COUNTRY_CODES = [
  { code: "+55", label: "🇧🇷 +55" },
  { code: "+1", label: "🇺🇸 +1" },
  { code: "+44", label: "🇬🇧 +44" },
  { code: "+351", label: "🇵🇹 +351" },
  { code: "+34", label: "🇪🇸 +34" },
  { code: "+33", label: "🇫🇷 +33" },
  { code: "+49", label: "🇩🇪 +49" },
  { code: "+39", label: "🇮🇹 +39" },
  { code: "+81", label: "🇯🇵 +81" },
  { code: "+86", label: "🇨🇳 +86" },
  { code: "+54", label: "🇦🇷 +54" },
  { code: "+56", label: "🇨🇱 +56" },
  { code: "+57", label: "🇨🇴 +57" },
  { code: "+52", label: "🇲🇽 +52" },
  { code: "+598", label: "🇺🇾 +598" },
  { code: "+595", label: "🇵🇾 +595" },
];

const formatPhoneWithDDD = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (digits.length <= 2) return digits;
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2, 11);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  if (rest.length <= 5) return `(${ddd}) ${rest}`;
  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
};

const ProfileForm = ({ userId }: ProfileFormProps) => {
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState("+55");
  const [phone, setPhone] = useState("");
  const [whatsappCountryCode, setWhatsappCountryCode] = useState("+55");
  const [whatsapp, setWhatsapp] = useState("");
  const [cpf, setCpf] = useState("");
  const [nationality, setNationality] = useState("Brasil");
  const [addressZip, setAddressZip] = useState("");
  const [addressStreet, setAddressStreet] = useState("");
  const [addressNumber, setAddressNumber] = useState("");
  const [addressComplement, setAddressComplement] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressState, setAddressState] = useState("");
  const [addressCountry, setAddressCountry] = useState("Brasil");
  const [loadingCep, setLoadingCep] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [isProfileLocked, setIsProfileLocked] = useState(false);

  // Nationality search
  const [nationalityOpen, setNationalityOpen] = useState(false);
  const [nationalitySearch, setNationalitySearch] = useState("");

  const filteredCountries = useMemo(() => {
    if (!nationalitySearch.trim()) return COUNTRIES;
    const search = nationalitySearch.toLowerCase();
    return COUNTRIES.filter((c) => c.toLowerCase().includes(search));
  }, [nationalitySearch]);

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  useEffect(() => {
    if (nationality !== "Brasil") {
      setAddressState("");
      setAddressCity("");
      setCities([]);
      setAddressCountry("");
    } else {
      setAddressCountry("Brasil");
    }
  }, [nationality]);

  useEffect(() => {
    if (addressState && nationality === "Brasil") {
      setCities(getCitiesForState(addressState));
    } else {
      setCities([]);
    }
  }, [addressState, nationality]);

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) setEmail(user.email || "");

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .single();
    if (data) {
      setFullName(data.full_name || "");
      setCpf(data.cpf || "");
      setDateOfBirth(data.date_of_birth || "");
      setNationality(data.nationality || "Brasil");
      setAddressStreet(data.address_street || "");
      setAddressNumber(data.address_number || "");
      setAddressComplement(data.address_complement || "");
      setAddressCity(data.address_city || "");
      setAddressState(data.address_state || "");
      setAddressZip(data.address_zip || "");
      setAddressCountry(data.address_country || "Brasil");

      if (data.full_name && data.full_name.trim() !== "" && data.cpf && data.cpf.trim() !== "") {
        setIsProfileLocked(true);
      }

      const rawPhone = data.phone || "";
      const rawWhatsapp = data.whatsapp || "";
      parsePhoneIntoFields(rawPhone, setCountryCode, setPhone);
      parsePhoneIntoFields(rawWhatsapp, setWhatsappCountryCode, setWhatsapp);
    }
  };

  const parsePhoneIntoFields = (
    raw: string,
    setCode: (v: string) => void,
    setNum: (v: string) => void
  ) => {
    if (!raw) return;
    const match = raw.match(/^(\+\d{1,3})\s?(.*)$/);
    if (match) {
      setCode(match[1]);
      setNum(match[2]);
    } else {
      setNum(raw);
    }
  };

  const handlePhoneChange = (value: string) => {
    setPhone(formatPhoneWithDDD(value));
  };

  const handleWhatsappChange = (value: string) => {
    setWhatsapp(formatPhoneWithDDD(value));
  };

  const lookupCep = async (cep: string) => {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8) return;
    setLoadingCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setAddressStreet(data.logradouro || "");
        setAddressCity(data.localidade || "");
        setAddressState(data.uf || "");
        setAddressComplement(data.complemento || "");
      }
    } catch {
      // silent fail
    } finally {
      setLoadingCep(false);
    }
  };

  const handleCepChange = (value: string) => {
    const digits = value.replace(/\D/g, "");
    let formatted = digits;
    if (digits.length > 5) {
      formatted = `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
    }
    setAddressZip(formatted);
    if (digits.length === 8) {
      lookupCep(digits);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fullPhone = `${countryCode} ${phone}`;
      const fullWhatsapp = `${whatsappCountryCode} ${whatsapp}`;
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          phone: fullPhone,
          whatsapp: fullWhatsapp,
          cpf,
          date_of_birth: dateOfBirth || null,
          nationality,
          address_street: addressStreet,
          address_number: addressNumber,
          address_complement: addressComplement,
          address_city: addressCity,
          address_state: addressState,
          address_zip: addressZip,
          address_country: addressCountry,
        })
        .eq("user_id", userId);
      if (error) throw error;
      toast.success("Perfil atualizado com sucesso!", { style: { background: '#22c55e', color: '#fff', border: 'none' } });
      if (fullName.trim() && cpf.trim()) {
        setIsProfileLocked(true);
      }
    } catch {
      toast.error("Erro ao salvar perfil", { style: { background: '#ef4444', color: '#fff', border: 'none' } });
    } finally {
      setSaving(false);
    }
  };

  const isBrazil = nationality === "Brasil";
  const isForeigner = !isBrazil;
  const documentLabel = isForeigner ? "Nº do Passaporte *" : "CPF *";
  const documentPlaceholder = isForeigner ? "Número do passaporte" : "000.000.000-00";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dados Pessoais</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Full Name first */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                Nome completo *
                {isProfileLocked && <Lock size={12} className="text-muted-foreground" />}
              </Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                disabled={isProfileLocked}
                className={isProfileLocked ? "bg-muted" : ""}
              />
            </div>

            {/* Email second - always read-only */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                Email
                <Lock size={12} className="text-muted-foreground" />
              </Label>
              <Input value={email} disabled className="bg-muted" />
            </div>

            {/* Nationality with search - full width row for alignment */}
            <div className="space-y-2">
              <Label>Nacionalidade *</Label>
              <Popover open={nationalityOpen} onOpenChange={setNationalityOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={nationalityOpen}
                    className="w-full justify-between font-normal"
                  >
                    {nationality || "Selecione o país"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-popover border border-border shadow-md z-50" align="start">
                  <div className="flex items-center border-b border-border px-3 py-2">
                    <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    <input
                      className="flex h-8 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                      placeholder="Buscar país..."
                      value={nationalitySearch}
                      onChange={(e) => setNationalitySearch(e.target.value)}
                    />
                  </div>
                  <div className="max-h-[200px] overflow-y-auto">
                    {filteredCountries.length === 0 ? (
                      <p className="py-4 text-center text-sm text-muted-foreground">Nenhum país encontrado</p>
                    ) : (
                      filteredCountries.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={cn(
                            "flex w-full items-center px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer",
                            nationality === c && "bg-accent text-accent-foreground"
                          )}
                          onClick={() => {
                            setNationality(c);
                            setNationalityOpen(false);
                            setNationalitySearch("");
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", nationality === c ? "opacity-100" : "opacity-0")} />
                          {c}
                        </button>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* CPF or Passport - locked after first save */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                {documentLabel}
                {isProfileLocked && <Lock size={12} className="text-muted-foreground" />}
              </Label>
              <Input
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                placeholder={documentPlaceholder}
                required
                disabled={isProfileLocked}
                className={isProfileLocked ? "bg-muted" : ""}
              />
            </div>

            {/* Date of Birth */}
            <div className="space-y-2">
              <Label>Data de Nascimento *</Label>
              <Input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                required
              />
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label>Telefone *</Label>
              <div className="flex gap-2">
                <Select value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger className="w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="(99) 99999-9999"
                  required
                  className="flex-1"
                />
              </div>
            </div>

            {/* WhatsApp */}
            <div className="space-y-2">
              <Label>WhatsApp *</Label>
              <div className="flex gap-2">
                <Select value={whatsappCountryCode} onValueChange={setWhatsappCountryCode}>
                  <SelectTrigger className="w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={whatsapp}
                  onChange={(e) => handleWhatsappChange(e.target.value)}
                  placeholder="(99) 99999-9999"
                  required
                  className="flex-1"
                />
              </div>
            </div>
          </div>

          <h3 className="font-semibold text-lg pt-4">Endereço</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {isBrazil && (
              <div className="space-y-2">
                <Label>CEP *</Label>
                <Input
                  value={addressZip}
                  onChange={(e) => handleCepChange(e.target.value)}
                  placeholder="00000-000"
                  required
                  maxLength={9}
                />
                {loadingCep && <p className="text-xs text-muted-foreground">Buscando endereço nos Correios...</p>}
              </div>
            )}

            <div className="space-y-2 md:col-span-2">
              <Label>Rua *</Label>
              <Input value={addressStreet} onChange={(e) => setAddressStreet(e.target.value)} required />
            </div>

            <div className="space-y-2">
              <Label>Número *</Label>
              <Input value={addressNumber} onChange={(e) => setAddressNumber(e.target.value)} required />
            </div>

            <div className="space-y-2">
              <Label>Complemento</Label>
              <Input value={addressComplement} onChange={(e) => setAddressComplement(e.target.value)} placeholder="Apto, bloco, etc." />
            </div>

            <div className="space-y-2">
              <Label>Estado *</Label>
              {isBrazil ? (
                <Select value={addressState} onValueChange={setAddressState}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o estado" />
                  </SelectTrigger>
                  <SelectContent>
                    {BRAZIL_STATES.map((s) => (
                      <SelectItem key={s.uf} value={s.uf}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={addressState} onChange={(e) => setAddressState(e.target.value)} required />
              )}
            </div>

            <div className="space-y-2">
              <Label>Cidade *</Label>
              <Input value={addressCity} onChange={(e) => setAddressCity(e.target.value)} required />
            </div>

            {isForeigner && (
              <div className="space-y-2">
                <Label>CEP / Zip Code *</Label>
                <Input value={addressZip} onChange={(e) => setAddressZip(e.target.value)} required />
              </div>
            )}

            {isForeigner && (
              <div className="space-y-2">
                <Label>País *</Label>
                <Input value={addressCountry} onChange={(e) => setAddressCountry(e.target.value)} required />
              </div>
            )}
          </div>

          <Button type="submit" className="bg-ocean-gradient" disabled={saving}>
            {saving ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default ProfileForm;
