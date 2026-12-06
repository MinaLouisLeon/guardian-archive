/**
 * Voice direction for the guardian's lines: the text sent to ElevenLabs (model Eleven v3, which reads
 * the [audio tags] as performance directions and does not speak them), keyed by line id.
 *
 * Voice: the owner's custom voice «gaurdian» (kEDv2ZgSLnaTwiSk5WDm) — an old Egyptian man, deep, calm,
 * wise and mysterious, speaking slowly. Tags only add how to say it: the words are exactly the
 * bubble's text in content/guardian.ar.ts (checked by guardian.voice.test.ts), because the word
 * highlighting is aligned to that text and a changed line must be recorded again.
 *
 * Character (docs/02, docs/03): unseen and ancient; quiet, never loud or theatrical; warm with the
 * visitor, grave about the city; he hints rather than explains. Pauses come from the «…» in the text
 * and from [short pause] / [long pause].
 */
export const voiceDirections: Record<string, string> = {
  // High over Shatby at night: the first time the visitor hears him. Calm, close, a little secret.
  "intro.dome":
    "[softly] [slowly] الليل نزل على الشاطبي… [long pause] والمدينة نامت. [whispers] بس أنا لسه صاحي. [warmly] انزل معايا، بالراحة.",
  // Beside the dome: telling the school's story, with quiet pride and a little longing.
  "dome.descent":
    "[calm] [proudly] دي كلية سان مارك. [nostalgic] الملك فؤاد فتحها سنة تمانية وعشرين، [short pause] وكانت ساعتها أكبر مدرسة في الشرق الأوسط.",
  // At the front window: lowering his voice, letting the visitor in on something.
  "dome.window":
    "[mysterious] الناس فاكرة القبة دي كنيسة المدرسة وبس… [short pause] [whispers] بص من الشباك. فيه حاجات محدش شافها.",
  // At the front window, about to go in: warm, then lowering his voice on the secret.
  "dome.enter":
    "[warmly] [slowly] تعالى ندخل القبة. [short pause] [mysterious] من برّه الناس شايفاها كنيسة… [whispers] بس من جوّه، فيها حكاية تانية خالص.",
  // Inside the museum room: thoughtful, with the weight of the cemetery next door.
  "intro.museum":
    "[thoughtful] الآثار دي طلعت من الأرض وهما بيبنوا المدرسة. [sighs] المقابر جنبنا على طول… [softly] والأرض هنا ما بتنساش.",
  // By the relic: hushed, inviting the visitor to touch it.
  "dome.relic":
    "[curious] [hushed] واحد بس فيهم بيلمع. [short pause] [whispers] اللي بيلمع… مستني حد يلمسه.",
  // Right after the shake and the flicker: startled but hushed, then urging the visitor to search.
  "dome.search":
    "[alarmed] [hushed] حسّيت؟ القبة صحيت. [long pause] [mysterious] فيه باب مستخبي في الأوضة دي… [urgently] [whispers] دوّر عليه. [softly] بص على الحيطة اللي بتنوّر.",
  // The crack: a knowing half-smile, then the secret, almost whispered.
  "intro.door":
    "[knowingly] شفت؟ الحاجات اللي بتلمع بتكشف حاجات. [long pause] [whispers] ورا الحيطة دي فيه أوضة… [mysterious] محدش يعرف إنها موجودة.",
};

/** The words alone: the direction with its [tags] removed and spaces tidied. */
export function spokenText(direction: string): string {
  return direction.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
}
