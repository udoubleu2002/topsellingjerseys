import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { InfoPage } from "@/components/InfoPage";
import { site } from "@/lib/config";
import { AMAZON_DISCLOSURE, amazonEnabled } from "@/lib/amazon";

export const metadata: Metadata = pageMeta({ title: "Affiliate Disclosure", description: "How Top Selling Jerseys earns commissions from Fanatics, Lids and other shopping links, what that means for you, and why it never changes the order of a ranking.", path: "/affiliate-disclosure/" });

export default function Disclosure() {
  return (
    <InfoPage title="Affiliate Disclosure" path="/affiliate-disclosure/">
      <h2>How we earn money</h2>
      <p>{site.name} may earn a commission when you buy through some of the shopping links on this site. You pay the same price either way.</p>
      <h2>Our retail partners</h2>
      <ul>
        <li><strong>Fanatics</strong> is our main retail partner. Most shop buttons open Fanatics, the official online store of the major leagues.</li>
        <li><strong>Lids</strong> is our second retail partner. Many jerseys show an &ldquo;Also at Lids&rdquo; link beside the Fanatics button, and the jersey photos and prices we show come from Lids listings, so a price always names Lids as the store that charges it. Lids banner ads, Lids deal codes and our holiday jersey deals page are Lids offers.</li>
        {amazonEnabled() && <li><strong>Amazon</strong>: many jerseys also show a &ldquo;Compare on Amazon&rdquo; link that opens an Amazon search for that player. {AMAZON_DISCLOSURE} We do not show Amazon prices; Amazon shows the current price on its own site.</li>}
        <li>A few links, such as our vintage jerseys link, go through other affiliate networks, including Sovrn Commerce.</li>
      </ul>
      <p>We are paid through these retailers&apos; affiliate programs and networks, including Impact. We are not otherwise affiliated with, endorsed by or sponsored by Fanatics, Lids or any league or team.</p>
      <h2>Advertising</h2>
      <p>The only ads on the site are Lids banner ads, which are labeled as advertisements. We do not run Google AdSense or any other ad network.</p>
      <h2>What this means</h2>
      <ul>
        <li>Shopping links are marked as sponsored to search engines and open the retailer&apos;s site in a new tab.</li>
        <li>Commissions never affect the order of a ranking. Every list matches its published source.</li>
        <li>Prices, discounts and availability are set by the retailer. We show a price only for a listing we have checked, with the date we checked it.</li>
        <li>Where we have not verified a specific product, the button opens the retailer&apos;s search for that player&apos;s jerseys and says so.</li>
        <li>Each button names the store it opens, such as Fanatics or Lids.</li>
      </ul>
      <h2>Questions</h2>
      <p>Email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</p>
    </InfoPage>
  );
}
