import { getIconData, iconToSVG, replaceIDs } from "@iconify/utils";
import bxl from "@iconify-json/bxl/icons.json";
import simpleIcons from "@iconify-json/simple-icons/icons.json";

/**
 * Renders a CMS icon reference (`iconify:<set>:<name>`) as an inline SVG on
 * the server, from Iconify's offline icon data: no runtime fetch and no
 * client JavaScript. Browse names at https://icon-sets.iconify.design.
 *
 * To allow another set: `pnpm add @iconify-json/<set>` and add it to SETS.
 */
const SETS = {
  bxl,
  "simple-icons": simpleIcons,
} as const;

type SetName = keyof typeof SETS;

export function resolveIcon(ref: string | null | undefined) {
  const match = /^iconify:([a-z0-9-]+):([a-z0-9-]+)$/.exec(ref ?? "");
  if (!match || !(match[1] in SETS)) return null;
  const data = getIconData(SETS[match[1] as SetName], match[2]);
  return data ? iconToSVG(data) : null;
}

/** Renders nothing for unknown or malformed references. */
export default function RefIcon({
  icon,
  className,
}: {
  icon: string | null | undefined;
  className?: string;
}) {
  const svg = resolveIcon(icon);
  if (!svg) return null;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={svg.attributes.viewBox}
      className={className}
      aria-hidden="true"
      // Icon bodies come from the installed Iconify packages, never from
      // user input; the CMS only stores the reference.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, bundled SVG data
      dangerouslySetInnerHTML={{ __html: replaceIDs(svg.body) }}
    />
  );
}
