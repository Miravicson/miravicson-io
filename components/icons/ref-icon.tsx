"use client";
/**
 * Maps CMS icon references (`iconify:<set>:<name>`) to the icon components the
 * site renders. The CMS stores only the reference; adding an icon means adding
 * a line here (see CMS_PLAN.md, "Icons").
 */
import {
  Aws,
  Css3,
  Git,
  Github,
  GoogleCloud,
  Html5,
  Javascript,
  Nodejs,
  Python,
  ReactLogo,
  TailwindCss,
} from "styled-icons/boxicons-logos/";
import {
  Antdesign,
  Confluence,
  Django,
  Docker,
  Express,
  Flask,
  Gatsby,
  Java,
  Jest,
  Jira,
  Mocha,
  Mongodb,
  Mysql,
  Nestjs,
  Postgresql,
  Redis,
  Redux,
  Sass,
  Socketdotio,
  Springboot,
  Styledcomponents,
  Typescript,
  Vercel,
} from "styled-icons/simple-icons";

type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

const ICONS: Record<string, IconComponent> = {
  "iconify:bxl:aws": Aws,
  "iconify:bxl:css3": Css3,
  "iconify:bxl:git": Git,
  "iconify:bxl:github": Github,
  "iconify:bxl:google-cloud": GoogleCloud,
  "iconify:bxl:html5": Html5,
  "iconify:bxl:javascript": Javascript,
  "iconify:bxl:nodejs": Nodejs,
  "iconify:bxl:python": Python,
  "iconify:bxl:react": ReactLogo,
  "iconify:bxl:tailwind-css": TailwindCss,
  "iconify:simple-icons:antdesign": Antdesign,
  "iconify:simple-icons:confluence": Confluence,
  "iconify:simple-icons:django": Django,
  "iconify:simple-icons:docker": Docker,
  "iconify:simple-icons:express": Express,
  "iconify:simple-icons:flask": Flask,
  "iconify:simple-icons:gatsby": Gatsby,
  "iconify:simple-icons:java": Java,
  "iconify:simple-icons:jest": Jest,
  "iconify:simple-icons:jira": Jira,
  "iconify:simple-icons:mocha": Mocha,
  "iconify:simple-icons:mongodb": Mongodb,
  "iconify:simple-icons:mysql": Mysql,
  "iconify:simple-icons:nestjs": Nestjs,
  "iconify:simple-icons:postgresql": Postgresql,
  "iconify:simple-icons:redis": Redis,
  "iconify:simple-icons:redux": Redux,
  "iconify:simple-icons:sass": Sass,
  "iconify:simple-icons:socketdotio": Socketdotio,
  "iconify:simple-icons:springboot": Springboot,
  "iconify:simple-icons:styledcomponents": Styledcomponents,
  "iconify:simple-icons:typescript": Typescript,
  "iconify:simple-icons:vercel": Vercel,
};

/** Renders the icon for a CMS icon reference, or nothing if it is unknown. */
export default function RefIcon({
  icon,
  className,
}: {
  icon: string | null | undefined;
  className?: string;
}) {
  const Icon = icon ? ICONS[icon] : undefined;
  return Icon ? <Icon className={className} /> : null;
}
