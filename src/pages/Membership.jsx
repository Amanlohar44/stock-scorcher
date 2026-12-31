import MembershipHero from "../components/membership/MembershipHero";
import PremiumFeatures from "../components/membership/PremiumFeatures";
import PricingCards from "../components/membership/PricingCards";
import MembershipFAQ from "../components/membership/MembershipFAQ";
import MembershipCTA from "../components/membership/MembershipCTA";

export default function Membership() {
  return (
    <div className="min-h-screen bg-black text-white">
      <MembershipHero />

      <PremiumFeatures />

      <section id="pricing">
        <PricingCards />
      </section>

      <MembershipFAQ />

      <MembershipCTA />

      <section className="pb-16 px-4 sm:px-6 max-w-5xl mx-auto">
        <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-5 text-xs text-zinc-400 leading-relaxed">
          <strong className="text-zinc-200">Educational Disclaimer:</strong>{" "}
          Stock Scorcher Pro Membership provides educational market scanners, paper trading simulations, and analytical study tools. We are{" "}
          <strong className="text-zinc-200">not SEBI-registered investment advisors</strong>{" "}
          and do not offer buy/sell tips or guaranteed returns.
        </div>
      </section>
    </div>
  );
}
