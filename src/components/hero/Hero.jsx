import React from "react";
import Background from "./Background";
import MouseGlow from "./MouseGlow";

import HeroLeft from "./HeroLeft";
import Container from "../ui/Container";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#030303] text-white selection:bg-yellow-400 selection:text-black">
      <Background />
      <MouseGlow />

      

      <Container>
        <div className="relative z-20 flex flex-col items-center justify-center pt-28 pb-16 lg:min-h-[72vh] lg:pt-32 lg:pb-20">
          <div className="w-full max-w-4xl">
            <HeroLeft />
          </div>
        </div>
      </Container>

      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-24">
        <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/70 to-transparent" />
      </div>
    </section>
  );
}
