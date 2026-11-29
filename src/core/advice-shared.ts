/** English and Hindi advice for the commute, care and community actions. */
import type { ActionId } from "./action-model";
import type { AdviceWriter } from "./advice-types";
import { word } from "./changes";

/** Advice writers for the commute, care and community actions. */
export const SHARED_ADVICE = {
  commute_switch: (a) => ({
    title: {
      en: `Travel by ${word(String(a.params.to), "en")} instead of ${word(String(a.params.from), "en")}`,
      hi: `${word(String(a.params.from), "hi")} की जगह ${word(String(a.params.to), "hi")} से जाएँ`,
    },
    body: {
      en: "A shared, low-emission trip cuts the carbon you add each month and takes one more tailpipe off your street. It was chosen because it does not raise how much smog you breathe on a day like this.",
      hi: "साझा, कम-उत्सर्जन वाला सफ़र हर महीने आपके हिस्से का कार्बन घटाता है और आपकी सड़क से एक धुआँ-उगलता वाहन कम करता है। इसे इसलिए चुना गया कि ऐसे दिन इससे आपकी साँस में जाने वाला प्रदूषण नहीं बढ़ता।",
    },
  }),
  protect_sensitive: (a) => ({
    title: {
      en: `Keep children, elders and anyone with breathing or heart conditions indoors around ${a.params.peak}:00`,
      hi: `बच्चों, बुज़ुर्गों और साँस या दिल की बीमारी वाले लोगों को ${a.params.peak}:00 बजे के आसपास घर में रखें`,
    },
    body: {
      en: "These are today's dirtiest hours. Keep prescribed medicines within reach. For breathlessness, chest tightness or a cough that will not settle, see a doctor.",
      hi: "ये आज के सबसे प्रदूषित घंटे हैं। डॉक्टर की बताई दवाएँ पास रखें। साँस फूलने, सीने में जकड़न या न रुकने वाली खाँसी पर डॉक्टर को दिखाएँ।",
    },
  }),
  school_run: () => ({
    title: { en: "Lighten the school run", hi: "स्कूल आना-जाना हल्का करें" },
    body: {
      en: "Carpool or use the school bus, avoid idling engines at the gate where exhaust collects, and have children wear a fitted mask for any walk on poor days.",
      hi: "कारपूल या स्कूल बस लें, गेट पर इंजन चालू न छोड़ें क्योंकि वहाँ धुआँ जमा होता है, और ख़राब दिनों में पैदल चलते समय बच्चों को सही फिट वाला मास्क पहनाएँ।",
    },
  }),
  clean_air_room: (a) => ({
    title: {
      en: "Set up a shared clean-air room",
      hi: "सोसाइटी में साझा स्वच्छ-हवा कक्ष बनाएँ",
    },
    body: {
      en: `Put a good purifier in a large clubhouse room, open on bad days for elders, infants and anyone with asthma. One room can serve many of your ${a.params.n} households.`,
      hi: `क्लबहाउस के बड़े कमरे में अच्छा प्यूरीफायर लगाएँ, जो ख़राब दिनों में बुज़ुर्गों, शिशुओं और दमा के मरीज़ों के लिए खुला रहे। एक कमरा आपके ${a.params.n} परिवारों में से कई की मदद कर सकता है।`,
    },
  }),
  carpool: (a) => ({
    title: { en: "Start a carpool roster", hi: "कारपूल की सूची शुरू करें" },
    body: {
      en: `If ${a.params.joined} of your ${a.params.n} households share rides in threes, that is about ${a.co2Kg} kg less CO2 every month and fewer cars at the gate.`,
      hi: `अगर आपके ${a.params.n} परिवारों में से ${a.params.joined} तीन-तीन के समूह में साथ चलें, तो हर महीने लगभग ${a.co2Kg} किग्रा कम CO2 होगा और गेट पर कम गाड़ियाँ होंगी।`,
    },
  }),
  no_burning: () => ({
    title: { en: "Agree a no-burning pledge", hi: "कुछ भी न जलाने का संकल्प लें" },
    body: {
      en: "Give guards and staff heaters or blankets instead of bonfires of leaves, wood or waste. Biomass burning is roughly a fifth of winter PM2.5 in the region.",
      hi: "गार्ड और स्टाफ़ को पत्तों, लकड़ी या कचरे के अलाव की जगह हीटर या कंबल दें। इस क्षेत्र में सर्दियों के PM2.5 का लगभग पाँचवाँ हिस्सा बायोमास जलाने से आता है।",
    },
  }),
} satisfies Partial<Record<ActionId, AdviceWriter>>;
