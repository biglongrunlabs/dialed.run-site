import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import SiteFooter from "@/components/SiteFooter.astro";
import SiteHeader from "@/components/SiteHeader.astro";
import { OPERATOR_LEGAL_NAME, type LegalSlug } from "@/data/legal";
import { parse, render } from "./render";

const texts = (doc: Document, selector: string) =>
  [...doc.querySelectorAll(selector)].map((el) => el.textContent.trim());

describe("SiteHeader, before the public launch", async () => {
  const doc = parse(
    await render(
      SiteHeader,
      { launched: false },
      { url: "https://dialed.run/" },
    ),
  );

  it("links Log in and Request an invite only: the site is Home and Invite", () => {
    expect(texts(doc, "nav a")).toEqual(["Log in", "Request an invite"]);
  });

  it("logs in on the app's host", () => {
    const login = [...doc.querySelectorAll("nav a")].find(
      (a) => a.textContent.trim() === "Log in",
    );
    expect(login?.getAttribute("href")).toBe(
      "https://app.dialed.run/auth/login",
    );
  });

  it("keeps only Log in below the wide breakpoint", () => {
    const items = [...doc.querySelectorAll("nav li")];
    const visibleAtPhone = items.filter(
      (li) => !li.className.split(" ").includes("hidden"),
    );
    expect(visibleAtPhone.map((li) => li.textContent.trim())).toEqual([
      "Log in",
    ]);
  });
});

describe("SiteHeader, after the public launch", async () => {
  const doc = parse(
    await render(
      SiteHeader,
      { launched: true },
      { url: "https://dialed.run/how-it-works" },
    ),
  );

  it("adds How it works, and marks it on its own page", () => {
    expect(texts(doc, "nav a")).toEqual([
      "How it works",
      "Log in",
      "Request an invite",
    ]);
    expect(
      doc.querySelector('nav a[aria-current="page"]')?.textContent.trim(),
    ).toBe("How it works");
  });

  it("has no What to wear link until a guide is published", () => {
    expect(texts(doc, "nav a")).not.toContain("What to wear");
  });
});

describe("SiteFooter", () => {
  const footer = async (published: LegalSlug[], hasChangelog = true) =>
    texts(
      parse(
        await render(SiteFooter, {
          published: new Set(published),
          hasChangelog,
        }),
      ),
      "ul a",
    );

  it("leaves out every unpublished legal text", async () => {
    expect(await footer([])).toEqual(["Changelog", "Open source"]);
  });

  it("leaves out the changelog until it has an entry", async () => {
    expect(await footer([], false)).toEqual(["Open source"]);
  });

  it("lists published legal texts in the board's order", async () => {
    expect(await footer(["copyright", "terms", "privacy"])).toEqual([
      "Changelog",
      "Privacy policy",
      "Terms",
      "Open source",
      "Copyright",
    ]);
  });

  it("credits the weather provider", async () => {
    const doc = parse(
      await render(SiteFooter, { published: new Set(), hasChangelog: false }),
    );
    expect(doc.querySelector("footer")?.textContent).toContain(
      "Weather by Visual Crossing",
    );
  });

  it("names the operator, with the build year", async () => {
    const doc = parse(
      await render(SiteFooter, { published: new Set(), hasChangelog: false }),
    );
    expect(texts(doc, "footer p")).toContain(
      `© ${String(new Date().getFullYear())} Big Long Run Labs LLC`,
    );
    expect(OPERATOR_LEGAL_NAME).toBe("Big Long Run Labs LLC");
  });

  it("links the operator's logo to its site, beside its name, one file per theme", async () => {
    const doc = parse(
      await render(SiteFooter, { published: new Set(), hasChangelog: false }),
    );
    const picture = doc.querySelector("footer picture");
    const img = picture?.querySelector("img");
    const dark = picture?.querySelector("source");
    const link = picture?.closest("a");
    // The image is all the link holds, so its alt text names the link.
    expect(img?.getAttribute("alt")).toBe("Big Long Run Labs LLC");
    expect(link?.getAttribute("href")).toBe("https://biglongrunlabs.com");
    expect(link?.parentElement?.textContent).toContain(OPERATOR_LEGAL_NAME);
    expect(dark?.getAttribute("media")).toBe("(prefers-color-scheme: dark)");
    for (const file of [img?.getAttribute("src"), dark?.getAttribute("srcset")])
      expect(
        existsSync(new URL(`../public${String(file)}`, import.meta.url)),
      ).toBe(true);
  });
});
