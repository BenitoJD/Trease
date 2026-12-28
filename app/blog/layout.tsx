import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BlogFooter } from "@/components/blog/BlogFooter";
import { BlogHeader } from "@/components/blog/BlogHeader";
import "./blog.css";

export const metadata: Metadata = {
  title: {
    default: "Trisea Journal: 10m Air Rifle and Air Pistol Guides",
    template: "%s | Trisea Journal",
  },
};

export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <div className="rlb">
      <BlogHeader />
      {children}
      <BlogFooter />
    </div>
  );
}
