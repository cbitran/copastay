import { motion } from "framer-motion";
import copacabanaImg from "@/assets/copacabana-aerial.jpg";

const CopacabanaInfo = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl overflow-hidden shadow-soft"
          >
            <img
              src={copacabanaImg}
              alt="Vista aérea da praia de Copacabana"
              className="w-full h-80 lg:h-[450px] object-cover"
              loading="lazy"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span className="text-sm font-semibold text-accent uppercase tracking-widest">Descubra</span>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-3 mb-6">
              Copacabana: O Bairro Mais Famoso do Mundo
            </h2>
            <div className="space-y-4 text-muted-foreground text-sm leading-relaxed">
              <p>
                Copacabana é muito mais do que uma praia. É um dos bairros mais vibrantes e cosmopolitas do planeta, 
                onde a cultura carioca pulsa em cada esquina. Seu icônico calçadão com ondas em pedra portuguesa 
                é cartão-postal reconhecido mundialmente.
              </p>
              <p>
                Com 4km de extensão, a praia de Copacabana é palco de alguns dos maiores eventos do mundo, 
                como o Réveillon — que reúne milhões de pessoas — e shows internacionais na areia.
              </p>
              <p>
                O bairro oferece uma gastronomia diversificada, desde quiosques à beira-mar até restaurantes 
                estrelados. A vida noturna é efervescente, com bares históricos, casas de shows e a famosa 
                roda de samba que acontece todas as semanas.
              </p>
              <p>
                Morar em Copacabana, mesmo que por alguns dias, é viver a essência do Rio de Janeiro. 
                É acordar com o som do mar, caminhar no calçadão ao pôr do sol e sentir a energia única 
                da Cidade Maravilhosa.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default CopacabanaInfo;
