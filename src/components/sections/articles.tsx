import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import type { Post } from "@/lib/posts";
import { formatDate } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
import { TextReveal } from "@/components/motion/text-reveal";
import { FadeUp, ImageReveal, Magnetic } from "@/components/motion/primitives";
import { SectionBackdrop } from "@/components/ui/section-backdrop";
import { Eyebrow } from "@/components/sections/home/shared";

/** Slow expo-out zoom shared by every card image on hover. */
const IMAGE_HOVER =
  "object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] group-focus-visible:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

/**
 * Zero-width slot after the title, so the arrow can slide in on hover without
 * reflowing the line it sits on.
 */
function TitleArrow() {
  return (
    <span aria-hidden className="relative inline-block w-0 align-middle">
      <ArrowUpRight className="absolute left-1.5 top-1/2 size-[1.05em] -translate-x-2 -translate-y-1/2 opacity-0 transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100" />
    </span>
  );
}

function ArticleCard({
  post,
  delay = 0,
}: {
  post: Post;
  delay?: number;
}) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col gap-4 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <ImageReveal
        delay={delay}
        className="relative aspect-[16/10] rounded-2xl"
      >
        {/* ImageReveal's inner layer is unpositioned; `fill` needs a relative parent. */}
        <div className="relative size-full">
          <Image
            src={post.cover.src}
            unoptimized={post.cover.src.startsWith("/media/")}
            alt={post.cover.alt}
            fill
            sizes="(min-width: 768px) 26rem, 90vw"
            className={IMAGE_HOVER}
          />
        </div>
      </ImageReveal>
      <FadeUp delay={delay + 0.2} y={18}>
        <h3
          className="text-[1.05rem] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
        >
          {post.title}
          <TitleArrow />
        </h3>
        <time dateTime={post.date} className="mt-2 block text-xs text-muted-foreground">
          {formatDate(post.date)}
        </time>
      </FadeUp>
    </Link>
  );
}

/**
 * "Articles & insights".
 *
 * The three latest articles as equal cards. Images wipe up into place one
 * after another; titles follow them.
 */
export function Articles({ posts }: { posts: readonly Post[] }) {
  const latest = posts.slice(0, 3);

  return (
    <section id="blog" aria-labelledby="articles-title" className="relative isolate overflow-hidden bg-background py-16 md:py-24">
      <SectionBackdrop pattern="grid" />
      <div className="container-page">
        <div className="flex justify-center">
          <Eyebrow>Blog</Eyebrow>
        </div>
        <TextReveal
          id="articles-title"
          className="mt-3 text-center heading-section"
        >
          Articles &amp; insights
        </TextReveal>
        <FadeUp delay={0.2} y={18}>
          <p className="mx-auto mt-4 max-w-xl text-center text-base leading-relaxed text-muted-foreground">
            Perspectives on technology, design and digital growth from our
            team.
          </p>
        </FadeUp>

        <div className="swipe-row max-sm:!mt-8 grid gap-6 sm:mt-12 md:grid-cols-3">
          {latest.map((post, index) => (
            <ArticleCard
              key={post.slug}
              post={post}
              delay={index * 0.12}
            />
          ))}
        </div>

        <FadeUp delay={0.3} className="mt-6 flex justify-center sm:mt-12">
          <Magnetic strength={0.25}>
            <ButtonLink
              href="/blog"
            >
              View all articles
            </ButtonLink>
          </Magnetic>
        </FadeUp>
      </div>
    </section>
  );
}
