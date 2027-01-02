// src/lib/brand/pillars.ts
// The four reasons to choose VendorHub, in customer language.
// Wording comes from the brand reference document (version 5, section 4), approved on 2 January 2027.
// Kept as plain data so it can be tested without a browser.
import { CHANNEL_ADDRESSES_LIVE } from "./gates";

export type Pillar = { n: string; title: string; promise: string; points: string[] };

export const PILLAR_SMALL_PRINT =
  "Channels show how someone first got in touch. They do not prove where they found your home. Some tools are part of the Pro and Elite packs.";

/** The four pillars. Pass true for channelsLive only once email and the property addresses are on. */
export function getPillars(channelsLive: boolean = CHANNEL_ADDRESSES_LIVE): Pillar[] {
  const channels: Pillar = channelsLive
    ? {
        n: "03",
        title: "See what is working",
        promise: "Advertise where buyers are looking. See which channels work.",
        points: [
          "Give each place you advertise its own contact address.",
          "See which channel each enquiry first came through.",
          "See how far those buyers got, and why some did not go ahead.",
        ],
      }
    : {
        n: "03",
        title: "See what is working",
        promise: "See what is working, and where your buyers came from.",
        points: [
          "Track views, enquiries and saves as they happen, so you know when to adjust your price or photos.",
          "Note where each buyer came from, and see how far buyers from each channel got.",
        ],
      };

  return [
    {
      n: "01",
      title: "Simple, from listing to settlement",
      promise: "Clear guidance from listing to settlement.",
      points: [
        "Build your listing step by step and save it as you go.",
        "Gather your LIM, title, building report and more in one information pack, with a privacy check before buyers see anything.",
        "Once you accept an offer, keep your conditions, deposit date and settlement in view, alongside your lawyer.",
      ],
    },
    {
      n: "02",
      title: "Deal directly, and see who is serious",
      promise: "Deal directly with buyers. See who is serious.",
      points: [
        "One inbox for your buyers' messages, with every viewing and offer in one record.",
        "A guide to which buyers are most engaged, based on what they do on your property, with the reasons. Override it when you know better.",
        "Buyers pass an identity check before they can make an offer. It confirms who they are, not their finance. Every offer and counter-offer sits in one record both sides can see.",
      ],
    },
    channels,
    {
      n: "04",
      title: "Fixed fee, not a percentage",
      promise: "Know what you will pay. Never a percentage.",
      points: [
        "An upfront fee and a monthly fee while you are listed, shown before you start.",
        "The fee is set by your pack, not by what your home sells for.",
        "See an example of what agent commission can cost, with the assumptions shown, next to our fees.",
      ],
    },
  ];
}
