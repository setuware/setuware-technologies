/**
 * Data behind the "see your project" builder on the home page.
 *
 * The wording inside each sample site is illustrative. The price and timeline
 * are not: they come from the same `estimateProject` engine as the estimator,
 * so the home page can never quote something /estimate would not.
 */

import type { EstimateInput, FeatureKey } from "./pricing";

export type BusinessKey = "shop" | "clinic" | "restaurant" | "coaching" | "property" | "services";

export interface BusinessPreview {
  label: string;
  /** Shown until the visitor types a name. */
  sampleName: string;
  image: string;
  headline: string;
  headlineHindi: string;
  action: string;
  actionHindi: string;
  menu: readonly [string, string, string];
  cards: readonly [string, string, string];
  /** WhatsApp message a customer of this business would get. */
  message: string;
  /** Question a customer might ask the AI assistant. */
  question: string;
}

export const BUSINESSES: Record<BusinessKey, BusinessPreview> = {
  shop: {
    label: "Online shop",
    sampleName: "Your Shop",
    image: "/images/industries/retail-ecommerce.jpg",
    headline: "Made with care, delivered to your door",
    headlineHindi: "प्यार से बना, आपके घर तक पहुँचा",
    action: "Shop now",
    actionHindi: "अभी खरीदें",
    menu: ["Shop", "Offers", "Track order"],
    cards: ["New arrivals", "Best sellers", "Gift boxes"],
    message: "Your order is packed and on its way.",
    question: "Do you deliver to Jaipur?",
  },
  clinic: {
    label: "Clinic",
    sampleName: "Your Clinic",
    image: "/images/industries/healthcare-clinics.jpg",
    headline: "See the right doctor, without the wait",
    headlineHindi: "सही डॉक्टर से मिलें, बिना इंतज़ार",
    action: "Book a visit",
    actionHindi: "अपॉइंटमेंट लें",
    menu: ["Doctors", "Services", "Timings"],
    cards: ["General care", "Lab tests", "Child health"],
    message: "Your visit is confirmed for 10:30 am.",
    question: "Is the doctor in on Sunday?",
  },
  restaurant: {
    label: "Restaurant",
    sampleName: "Your Restaurant",
    image: "/images/industries/hospitality-restaurants.jpg",
    headline: "A table is waiting for you tonight",
    headlineHindi: "आज रात आपकी टेबल तैयार है",
    action: "Reserve a table",
    actionHindi: "टेबल बुक करें",
    menu: ["Menu", "Order", "Find us"],
    cards: ["Chef's menu", "Order online", "Private events"],
    message: "Table for four booked at 8 pm.",
    question: "Do you have Jain options?",
  },
  coaching: {
    label: "Coaching",
    sampleName: "Your Academy",
    image: "/images/industries/education-coaching.jpg",
    headline: "Learn from teachers who know your exam",
    headlineHindi: "उन शिक्षकों से सीखें जो आपकी परीक्षा जानते हैं",
    action: "Join a free class",
    actionHindi: "मुफ़्त क्लास लें",
    menu: ["Courses", "Teachers", "Results"],
    cards: ["Live classes", "Test series", "Doubt support"],
    message: "Your class starts in 30 minutes.",
    question: "When does the next batch start?",
  },
  property: {
    label: "Real estate",
    sampleName: "Your Realty",
    image: "/images/industries/real-estate-construction.jpg",
    headline: "Find a home that fits your family",
    headlineHindi: "अपने परिवार के लिए सही घर पाएँ",
    action: "Book a site visit",
    actionHindi: "साइट विज़िट बुक करें",
    menu: ["Projects", "Locations", "Visit"],
    cards: ["Ready to move", "New launches", "Plots"],
    message: "Your site visit is set for Saturday.",
    question: "Any 3 BHK near the metro?",
  },
  services: {
    label: "Professional firm",
    sampleName: "Your Firm",
    image: "/images/industries/professional-services.jpg",
    headline: "Clear advice for growing businesses",
    headlineHindi: "बढ़ते कारोबार के लिए सही सलाह",
    action: "Talk to an expert",
    actionHindi: "विशेषज्ञ से बात करें",
    menu: ["Services", "Team", "Insights"],
    cards: ["Tax & accounts", "Legal", "Advisory"],
    message: "Your documents are ready to review.",
    question: "What do I need to file GST?",
  },
};

export const BUSINESS_KEYS = Object.keys(BUSINESSES) as BusinessKey[];

/** Estimator features that show up visibly in the sample site. */
export const PREVIEW_FEATURES = [
  { key: "payments", label: "Online payments" },
  { key: "integrations", label: "WhatsApp updates" },
  { key: "ai", label: "AI assistant" },
  { key: "auth", label: "Customer login" },
  { key: "i18n", label: "Hindi + English" },
] as const satisfies readonly { key: FeatureKey; label: string }[];

export type PreviewFeature = (typeof PREVIEW_FEATURES)[number]["key"];

export function previewEstimateInput(
  business: BusinessKey,
  features: readonly PreviewFeature[],
): EstimateInput {
  const shop = business === "shop";
  return {
    service: shop ? "ecommerce-stores" : "business-websites",
    scope: shop ? 3 : 5,
    design: "starter",
    features: [...features],
    timeline: "standard",
    platforms: ["web"],
    retainer: false,
  };
}

/** "Sharma & Sons Sweets" → "sharmasonssweets.in", for the sample address bar. */
export function sampleDomain(name: string): string {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 24);
  return `${slug || "yourbusiness"}.in`;
}
