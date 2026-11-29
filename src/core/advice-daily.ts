/** English and Hindi advice for the actions that happen at home or in a daily routine. */
import type { ActionId } from "./action-model";
import type { AdviceWriter } from "./advice-types";

/** Advice writers for the indoor and routine actions. */
export const DAILY_ADVICE = {
  purifier: () => ({
    title: {
      en: "Run a good HEPA purifier in the room you use most",
      hi: "सबसे ज़्यादा इस्तेमाल होने वाले कमरे में अच्छा HEPA प्यूरीफायर चलाएँ",
    },
    body: {
      en: "Shut windows leak: indoor air still carries a large share of the smog outside. A purifier sized for the room keeps running while you sleep and cook, which is when most of a home-bound day is spent.",
      hi: "बंद खिड़कियों से भी बाहर की हवा का बड़ा हिस्सा अंदर आता है। कमरे के हिसाब से सही प्यूरीफायर सोते और खाना बनाते समय भी चलता रहे, तो घर में बिताए दिन का ज़्यादातर समय साफ़ हवा में गुज़रता है।",
    },
  }),
  windows: (a) =>
    a.params.when === "closed"
      ? {
          title: { en: "Keep windows shut all day", hi: "आज खिड़कियाँ दिन भर बंद रखें" },
          body: {
            en: "Outside air is dirtier than your indoor air in every hour today, so even short airing lets smog in. Seal gaps with weatherstrip or a damp towel.",
            hi: "आज हर घंटे बाहर की हवा आपके घर की हवा से ज़्यादा गंदी है, इसलिए थोड़ी देर खिड़की खोलना भी नुकसान करेगा। दरारें स्ट्रिप या गीले तौलिये से बंद करें।",
          },
        }
      : {
          title: {
            en: `Air the house once, around ${a.params.when}:00`,
            hi: `घर को एक बार ही हवादार करें, लगभग ${a.params.when}:00 बजे`,
          },
          body: {
            en: "That is the cleanest hour of the day. Open for 10 to 15 minutes, then shut up again.",
            hi: "आज का सबसे साफ़ घंटा यही है। 10 से 15 मिनट खिड़की खोलें, फिर बंद कर दें।",
          },
        },
  mask: (a) => ({
    title: {
      en: "Wear a well-fitted N95 or FFP2 on the commute",
      hi: "आते-जाते समय ठीक से फिट होने वाला N95 या FFP2 मास्क लगाएँ",
    },
    body: {
      en:
        (a.params.open
          ? "Your trip is in open air, so you breathe the full roadside level. "
          : "Even a closed vehicle or station draws in the roadside air. ") +
        "A fitted N95 filters most fine particles; cloth and loose surgical masks do far less, and no mask stops ozone.",
      hi:
        (a.params.open
          ? "आपका सफ़र खुली हवा में है, इसलिए सड़क की पूरी गंदी हवा साँस में जाती है। "
          : "बंद गाड़ी या स्टेशन में भी सड़क की हवा अंदर आती है। ") +
        "सही फिट वाला N95 ज़्यादातर बारीक कण रोकता है; कपड़े या ढीले सर्जिकल मास्क बहुत कम रोकते हैं, और कोई मास्क ओज़ोन नहीं रोकता।",
    },
  }),
  exercise: (a) =>
    a.params.when === "indoors"
      ? {
          title: { en: "Exercise indoors today", hi: "आज कसरत घर के अंदर करें" },
          body: {
            en: "Hard breathing multiplies how much smog reaches your lungs. Yoga, stairs or a skipping rope indoors beat a polluted morning walk.",
            hi: "तेज़ साँस लेने पर कई गुना ज़्यादा प्रदूषण फेफड़ों में जाता है। घर में योग, सीढ़ियाँ या रस्सी कूदना, प्रदूषित सुबह की सैर से बेहतर है।",
          },
        }
      : {
          title: {
            en: `Move your outdoor workout to ${a.params.when}:00`,
            hi: `बाहर की कसरत ${a.params.when}:00 बजे करें`,
          },
          body: {
            en: "Early morning is usually the dirtiest time in Delhi winters. The afternoon trough is the cleanest window you will get today.",
            hi: "दिल्ली की सर्दियों में सुबह-सुबह हवा सबसे ख़राब होती है। दोपहर का समय आज का सबसे साफ़ मौक़ा है।",
          },
        },
  hood: () => ({
    title: {
      en: "Use the hood or exhaust fan every time you cook",
      hi: "खाना बनाते समय हर बार चिमनी या एग्ज़ॉस्ट फ़ैन चलाएँ",
    },
    body: {
      en: "Cooking on any stove releases fine particles. Run the fan through cooking and for ten minutes after, and keep the kitchen door closed.",
      hi: "किसी भी चूल्हे पर खाना पकाने से बारीक कण निकलते हैं। पकाते समय और बाद में दस मिनट तक पंखा चलाएँ और रसोई का दरवाज़ा बंद रखें।",
    },
  }),
  cooking_fuel: (a) => ({
    title:
      a.params.to === "lpg"
        ? { en: "Switch from wood or dung fuel to LPG", hi: "लकड़ी या उपलों की जगह एलपीजी अपनाएँ" }
        : {
            en: "Consider an induction hob for daily cooking",
            hi: "रोज़ के खाने के लिए इंडक्शन हॉब पर विचार करें",
          },
    body: {
      en:
        a.params.to === "lpg"
          ? "Burning biomass indoors is one of the largest sources of fine particles inside a home. A subsidised LPG connection removes most of it."
          : "An induction hob produces almost no particles. Even using it for tea and breakfast on the worst days helps.",
      hi:
        a.params.to === "lpg"
          ? "घर के अंदर लकड़ी या उपले जलाना बारीक कणों का सबसे बड़ा स्रोत है। सब्सिडी वाला एलपीजी कनेक्शन इसे लगभग ख़त्म कर देता है।"
          : "इंडक्शन से लगभग कोई कण नहीं निकलते। सबसे ख़राब दिनों में चाय-नाश्ता इसी पर बनाना भी मदद करता है।",
    },
  }),
} satisfies Partial<Record<ActionId, AdviceWriter>>;
