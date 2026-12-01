// Replaces the "<" (or a look-alike) that starts one of the data tags where the text spells it, so the text can neither
// close its block nor open another.
export const PROMPT_ESCAPED_ANGLE = "‹";

// What a text can use as the "<" of a tag: "<", full-width "＜", small "﹤", or the HTML forms "&lt;", "&#60;", "&#x3c;".
const TAG_ANGLE = "(?:<|\\uFF1C|\\uFE64|&lt;|&#0*60;|&#x0*3c;)";
// "/" or full-width "／".
const TAG_SLASH = "[/\\uFF0F]";
// Spaces, line breaks and invisible format characters (\p{Cf}: zero-width space, word joiner, bidi marks…).
const TAG_GAP = "[\\s\\p{Cf}]*";
// A tag name that may hide invisible format characters between its letters.
const tagNamePattern = (name: string) => [...name].join("\\p{Cf}*");

// Builds the writer of data blocks for the given tags (every tag that appears in one prompt). The text of a block sits
// on its own lines between its tags; wherever it spells one of the tags (in any case, also as "< /task_title",
// "</ TASK_TITLE", "<[zero-width space]/task_title", "＜/task_title＞", "&lt;/task_title&gt;" or across a line
// break) its "<" or look-alike becomes "‹". Nothing else in the text is changed.
export function createDataBlockWriter(tags: readonly string[]): (tag: string, text: string) => string {
  const names = tags.map(tagNamePattern).join("|");
  const tagLikePattern = new RegExp(`${TAG_ANGLE}(?=${TAG_GAP}${TAG_SLASH}?${TAG_GAP}(?:${names})(?![\\p{L}\\p{N}_]))`, "giu");
  return (tag, text) => `<${tag}>\n${text.replace(tagLikePattern, PROMPT_ESCAPED_ANGLE)}\n</${tag}>`;
}
