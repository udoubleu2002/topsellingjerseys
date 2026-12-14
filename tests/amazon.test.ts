import { afterEach, describe, expect, it } from "vitest";
import { amazonEnabled, amazonOfferId, amazonSearchUrl, amazonTag } from "@/lib/amazon";

const KEY = "NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG";
afterEach(() => { delete process.env[KEY]; });

describe("Amazon Associates links", () => {
  it("use the site's own tag by default", () => {
    expect(amazonTag()).toBe("topsellingjerseys-20");
  });
  it("turn off with \"off\"", () => {
    process.env[KEY] = "off";
    expect(amazonEnabled()).toBe(false);
    expect(amazonSearchUrl("Patrick Mahomes jersey")).toBeNull();
  });
  it("ignore a value that is not shaped like a tracking ID", () => {
    process.env[KEY] = "not a tag";
    expect(amazonTag()).toBe("");
  });
  it("link straight to an amazon.com search with the tag", () => {
    process.env[KEY] = " othertag-21 ";
    expect(amazonSearchUrl("Patrick Mahomes jersey")).toBe("https://www.amazon.com/s?k=Patrick+Mahomes+jersey&tag=othertag-21");
    expect(amazonSearchUrl("Ja'Marr Chase jersey")).toContain("k=Ja'Marr+Chase+jersey");
  });
  it("label clicks with a stable id", () => {
    expect(amazonOfferId("Ja'Marr Chase jersey")).toBe("amazon-ja-marr-chase-jersey");
  });
});
