// Build-time switches.
//
// VITE_EXAMPLES_ONLY=1 builds a preview that shows only the prepared example
// contracts: the upload area is replaced by a note, so a preview deployment with
// no model connection never offers something it cannot do.
export const EXAMPLES_ONLY = import.meta.env?.VITE_EXAMPLES_ONLY === "1";
