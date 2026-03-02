import { Heart } from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="bg-foreground py-12">
      <div className="container mx-auto px-6">
        <div className="grid md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="font-display text-lg font-bold text-primary-foreground mb-3">
              Copacabana<span className="text-accent">Stay</span>
            </h3>
            <p className="text-sm text-primary-foreground/50 leading-relaxed">
              Sua experiência premium em Copacabana. Aluguel direto com proprietário, sem taxas extras.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-primary-foreground mb-3">Links Rápidos</h4>
            <div className="space-y-2">
              {["Galeria", "O Apartamento", "Depoimentos", "FAQ", "Contato"].map((link) => (
                <a
                  key={link}
                  href={`#${link.toLowerCase().replace(/\s/g, "")}`}
                  className="block text-sm text-primary-foreground/50 hover:text-accent transition-colors"
                >
                  {link}
                </a>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-primary-foreground mb-3">Legal</h4>
            <div className="space-y-2">
              <Link to="/termos-de-uso" className="block text-sm text-primary-foreground/50 hover:text-accent transition-colors">
                Termos de Uso
              </Link>
              <Link to="/politica-de-privacidade" className="block text-sm text-primary-foreground/50 hover:text-accent transition-colors">
                Política de Privacidade
              </Link>
              <Link to="/politica-de-cookies" className="block text-sm text-primary-foreground/50 hover:text-accent transition-colors">
                Política de Cookies
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-primary-foreground/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-primary-foreground/40">
            © {new Date().getFullYear()} Copacabana Stay. Todos os direitos reservados.
          </p>
          <p className="text-xs text-primary-foreground/40 flex items-center gap-1">
            Feito com <Heart size={12} className="text-accent" /> no Rio de Janeiro
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
