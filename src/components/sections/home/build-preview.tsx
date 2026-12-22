import { FadeUp } from "@/components/motion/primitives";
import { ProjectPreview } from "@/components/interactive/project-preview";
import { Section } from "@/components/ui/section";
import { Eyebrow, SectionTitle } from "./shared";

/** Interactive "see your project before you call us" band. */
export function BuildPreview() {
  return (
    <Section id="see-your-project" surface="ink">
      <div className="container-figma">
        <FadeUp className="max-w-[44rem]">
          <Eyebrow light>Try it</Eyebrow>
          <SectionTitle light>
            See your website <span className="text-[#9db4ff]">before you call us</span>
          </SectionTitle>
          <p className="mt-4 text-pretty text-[1.02rem] leading-relaxed text-white/75">
            Name your business and choose what it needs. The design, price and timeline update as you go.
          </p>
        </FadeUp>
        <FadeUp delay={0.1} className="mt-10 md:mt-12">
          <ProjectPreview />
        </FadeUp>
      </div>
    </Section>
  );
}
