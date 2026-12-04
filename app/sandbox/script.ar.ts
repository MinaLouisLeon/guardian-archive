import { defineScript } from "@mihawk-solutions/sidekick-react";

// M0 test line only; not story content. The guardian's real lines live in content/memories/*/script.ar.ts.
export const sandboxScript = defineScript({
  locale: "ar",
  character: { name: "الحارس" },
  seats: {
    "sandbox.intro": {
      say: { id: "sandbox.intro.1", text: "أهلًا! ده اختبار للفقاعة والكتابة من اليمين للشمال." },
    },
  },
});
