import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

// TODO: substituir pela URL do projeto quando houver domínio definido.
const BASE_URL = "";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/produtos", changefreq: "weekly", priority: "0.8" },
          { path: "/precificacao", changefreq: "weekly", priority: "0.8" },
          { path: "/simulador", changefreq: "weekly", priority: "0.8" },
          { path: "/vendas", changefreq: "weekly", priority: "0.7" },
          { path: "/estoque", changefreq: "weekly", priority: "0.7" },
          { path: "/metas", changefreq: "weekly", priority: "0.7" },
          { path: "/analises", changefreq: "weekly", priority: "0.7" },
          { path: "/tendencias", changefreq: "weekly", priority: "0.7" },
          { path: "/configuracoes", changefreq: "monthly", priority: "0.3" },
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
