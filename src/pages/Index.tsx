import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import AboutApartment from "@/components/AboutApartment";
import CopacabanaInfo from "@/components/CopacabanaInfo";
import ThingsToDo from "@/components/ThingsToDo";
import LocalGuide from "@/components/LocalGuide";
import Testimonials from "@/components/Testimonials";
import FAQSection from "@/components/FAQSection";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import VirtualAssistant from "@/components/VirtualAssistant";
import BookingModal from "@/components/BookingModal";
import CookieBanner from "@/components/CookieBanner";
import { shouldAutoOpenAssistant } from "@/lib/reservationRules";

const Index = () => {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);

  // Auto-open assistant once per session on desktop only.
  useEffect(() => {
    const canAutoOpen = shouldAutoOpenAssistant({
      hasShownInSession: sessionStorage.getItem("assistant-welcome-shown") === "1",
      viewportWidth: window.innerWidth,
    });
    if (!canAutoOpen) return;

    const timer = setTimeout(() => {
      setAssistantOpen(true);
      sessionStorage.setItem("assistant-welcome-shown", "1");
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const { data: sectionVisibility } = useQuery({
    queryKey: ["landing-content", "sections_visibility"],
    queryFn: async () => {
      const { data } = await supabase
        .from("landing_content")
        .select("content")
        .eq("section", "sections_visibility")
        .maybeSingle();
      return (data?.content as any) || {};
    },
  });

  const vis = sectionVisibility || {};
  const isVisible = (section: string) => vis[section] !== false;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {isVisible("hero") && <Hero />}
      {isVisible("about") && (
        <AboutApartment
          onOpenAvailability={() => setBookingOpen(true)}
          onOpenAssistant={() => setAssistantOpen(true)}
        />
      )}
      {isVisible("copacabana") && <CopacabanaInfo />}
      {isVisible("things_to_do") && <ThingsToDo />}
      {isVisible("local_guide") && <LocalGuide />}
      {isVisible("testimonials") && <Testimonials />}
      {isVisible("faq") && <FAQSection />}
      {isVisible("contact") && <Contact />}
      <Footer />
      <CookieBanner />
      <VirtualAssistant isOpen={assistantOpen} onToggle={() => setAssistantOpen(!assistantOpen)} />
      <BookingModal isOpen={bookingOpen} onClose={() => setBookingOpen(false)} />
    </div>
  );
};

export default Index;
