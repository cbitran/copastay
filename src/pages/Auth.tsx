import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";

const Auth = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup state
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupDocumentType, setSignupDocumentType] = useState<"cpf" | "passport">("cpf");
  const [signupDocument, setSignupDocument] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPassword, setSignupConfirmPassword] = useState("");

  const selectDocumentType = (type: "cpf" | "passport") => {
    setSignupDocumentType(type);
    setSignupDocument("");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      });
      if (error) throw error;
      toast.success("Login realizado com sucesso!");
      navigate("/minha-conta");
    } catch (error: any) {
      const msg = error.message?.includes("Invalid login") ? "Email ou senha incorretos. Verifique e tente novamente." : (error.message || "Erro ao fazer login");
      toast.error(msg, { style: { background: "hsl(0, 84%, 60%)", color: "white", border: "none" } });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupPassword !== signupConfirmPassword) {
      toast.error("As senhas não coincidem");
      return;
    }
    if (signupPassword.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres");
      return;
    }
    if (!signupDocument.trim()) {
      toast.error(signupDocumentType === "cpf" ? "Informe o CPF" : "Informe o passaporte");
      return;
    }
    if (signupDocumentType === "cpf") {
      const cpfDigits = signupDocument.replace(/\D/g, "");
      if (cpfDigits.length !== 11) {
        toast.error("CPF inválido. Informe os 11 dígitos.");
        return;
      }
    }
    setLoading(true);
    try {
      const documentValue = signupDocumentType === "cpf"
        ? signupDocument.replace(/\D/g, "")
        : signupDocument.trim();

      const { data: signUpData, error } = await supabase.auth.signUp({
        email: signupEmail,
        password: signupPassword,
        options: {
          data: {
            full_name: signupName,
            phone: signupPhone,
            document_type: signupDocumentType,
            document_number: documentValue,
            cpf: signupDocumentType === "cpf" ? documentValue : null,
          },
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw error;

      if (signUpData.user?.id) {
        // Best-effort profile sync right after signup.
        await supabase
          .from("profiles")
          .update({ cpf: documentValue })
          .eq("user_id", signUpData.user.id);
      }

      toast.success("Conta criada com sucesso! Bem-vindo(a)!");
      navigate("/minha-conta");
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar conta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft size={18} />
          Voltar ao site
        </button>

        <div className="text-center mb-8">
          <h1 className="font-display text-2xl font-bold text-primary">
            Copacabana<span className="text-accent">Stay</span>
          </h1>
        </div>

        <Card className="shadow-soft border-border/50">
          <Tabs defaultValue="login">
            <CardHeader className="pb-4">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="signup">Cadastrar</TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent>
              <TabsContent value="login" className="mt-0">
                <CardTitle className="text-xl mb-1">Bem-vindo(a) de volta</CardTitle>
                <CardDescription className="mb-6">Entre na sua conta para gerenciar suas reservas</CardDescription>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="seu@email.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Senha</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full bg-ocean-gradient" disabled={loading}>
                    {loading ? "Entrando..." : "Entrar"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="mt-0">
                <CardTitle className="text-xl mb-1">Criar conta</CardTitle>
                <CardDescription className="mb-6">Cadastre-se para reservar seu apartamento</CardDescription>
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Nome completo</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="Seu nome"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="seu@email.com"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-phone">WhatsApp</Label>
                    <Input
                      id="signup-phone"
                      type="tel"
                      placeholder="(21) 99999-9999"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Documento</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <label
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors cursor-pointer ${
                          signupDocumentType === "cpf"
                            ? "border-primary bg-primary/5"
                            : "border-border hover:bg-muted/40"
                        }`}
                      >
                        <Checkbox
                          checked={signupDocumentType === "cpf"}
                          onCheckedChange={() => selectDocumentType("cpf")}
                        />
                        <span className="font-medium text-foreground">CPF</span>
                      </label>
                      <label
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors cursor-pointer ${
                          signupDocumentType === "passport"
                            ? "border-primary bg-primary/5"
                            : "border-border hover:bg-muted/40"
                        }`}
                      >
                        <Checkbox
                          checked={signupDocumentType === "passport"}
                          onCheckedChange={() => selectDocumentType("passport")}
                        />
                        <span className="font-medium text-foreground">Passaporte</span>
                      </label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Escolha apenas um tipo de documento.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-document">
                      {signupDocumentType === "cpf" ? "CPF" : "Passaporte"}
                    </Label>
                    <Input
                      id="signup-document"
                      type="text"
                      placeholder={signupDocumentType === "cpf" ? "00000000000" : "Número do passaporte"}
                      value={signupDocument}
                      onChange={(e) => setSignupDocument(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Senha</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="Mínimo 6 caracteres"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-confirm">Confirmar senha</Label>
                    <Input
                      id="signup-confirm"
                      type="password"
                      placeholder="Repita a senha"
                      value={signupConfirmPassword}
                      onChange={(e) => setSignupConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full bg-ocean-gradient" disabled={loading}>
                    {loading ? "Criando conta..." : "Criar conta"}
                  </Button>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Ao clicar em <strong>Criar conta</strong>, você concorda com os{" "}
                    <Link to="/termos-de-uso" className="text-primary underline underline-offset-2">
                      Termos de Uso
                    </Link>{" "}
                    e com a{" "}
                    <Link to="/politica-de-privacidade" className="text-primary underline underline-offset-2">
                      Política de Privacidade
                    </Link>
                    .
                  </p>
                </form>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
