import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { ProjectPreview } from "@/components/interactive/project-preview";
import { PageHero } from "@/components/layout/page-hero";
import { Section } from "@/components/ui/section";

export const metadata = pageMetadata({
  title: "Preview Your Website: Design, Price & Timeline",
  description:
    "Type your business name, choose the features you need and see a sample of your website with an indicative price and timeline.",
  path: "/website-preview",
});

export default function WebsitePreviewPage() {
  return (
    <>
      <PageHero
        eyebrow="Website preview"
        title="See your website before you call us"
        description="Name your business and choose what it needs. The design, price and timeline update as you go."
      />

      <Section surface="ink" aria-label="Website builder">
        <div className="container-page">
          <ProjectPreview />
        </div>
      </Section>
      <JsonLd data={breadcrumbJsonLd([{ name: "Website preview", path: "/website-preview" }])} />
    </>
  );
}
