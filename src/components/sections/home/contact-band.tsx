import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { ContactForm } from "@/components/interactive/contact-form";
import { FadeUp } from "@/components/motion/primitives";
import { site } from "@/lib/site";
import { Eyebrow, SectionTitle } from "./shared";

/** Lead form beside a blue contact panel. */
export function ContactBand() {
  const address = `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}`;
  const routes = [
    { icon: Phone, label: "Call sales", value: site.phone, href: site.phoneHref },
    { icon: Mail, label: "Email", value: site.salesEmail, href: `mailto:${site.salesEmail}` },
    { icon: MessageCircle, label: "WhatsApp", value: "Chat with our team", href: site.whatsapp },
    { icon: MapPin, label: "Office", value: address },
    { icon: Clock, label: "Hours", value: site.hours },
  ];

  return (
    <section id="contact" className="relative bg-background-subtle py-24 lg:py-32">
      <div className="container-figma grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <FadeUp className="rounded-[2rem] border border-border bg-surface p-6 shadow-soft sm:p-10">
          <Eyebrow>Contact us</Eyebrow>
          <SectionTitle className="!text-[1.8rem] sm:!text-[2.2rem]">Tell us about your project</SectionTitle>
          <p className="mt-3 text-[1rem] text-muted-foreground">
            Share a few details and we will reply within one business day with next steps.
          </p>
          <div className="mt-8">
            <ContactForm />
          </div>
        </FadeUp>

        <FadeUp delay={0.1} className="ring-gradient relative isolate overflow-hidden rounded-[2rem] bg-[#0a0e1a] p-8 text-white sm:p-10">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(36rem_22rem_at_100%_0%,rgba(91,120,255,0.42),transparent_62%),radial-gradient(26rem_18rem_at_0%_100%,rgba(14,165,198,0.18),transparent_65%)]" />
          <svg aria-hidden viewBox="0 0 200 200" className="absolute -right-16 -top-16 size-72 text-white/[0.07]" fill="none">
            {Array.from({ length: 6 }, (_, k) => (
              <circle key={k} cx="100" cy="100" r={30 + k * 14} stroke="currentColor" />
            ))}
          </svg>
          <p className="relative text-xs font-semibold uppercase tracking-[0.14em] text-white/55">Get in touch</p>
          <p className="relative mt-3 font-display text-[1.9rem] font-semibold leading-tight tracking-[-0.03em]">Speak with our team</p>
          <p className="relative mt-3 text-[0.95rem] leading-relaxed text-white/65">
            A free 30-minute consultation, followed by a written proposal and a fixed quote.
          </p>
          <ul className="relative mt-8 space-y-5">
            {routes.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex items-start gap-4">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-[#a9bcff]">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-medium uppercase tracking-[0.08em] text-white/50">{label}</span>
                  {href ? (
                    <a href={href} className="block break-words text-[1rem] font-semibold underline-offset-4 hover:underline" {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      {value}
                    </a>
                  ) : (
                    <span className="block text-[1rem] font-semibold">{value}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </FadeUp>
      </div>
    </section>
  );
}
