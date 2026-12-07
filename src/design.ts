// Which handmade variant this build shows. Each design branch sets one value:
//   design/handmade-subtle  -> "subtle"  paper sheets, red-pen and highlighter marks
//   design/handmade-medium  -> "medium"  + hand-drawn circles, squiggles, book serif
//   design/handmade-full    -> "full"    + handwritten margin notes, signature line
// The levels build on each other; the styles live in src/handmade.css.
export type HandLevel = "subtle" | "medium" | "full";
export const HAND: HandLevel = "medium";
