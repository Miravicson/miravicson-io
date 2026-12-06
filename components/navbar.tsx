import Link from "next/link";
import InstagramLogo from "@/components/icons/InstagramLogo";
import LinkedInLogo from "@/components/icons/LinkedInLogo";
import TwitterLogo from "@/components/icons/TwitterLogo";
import { getProfile, getSocialLinks } from "@/lib/content";
import NavLink from "./navlink";
import ThemeToggleButton from "./toggle-theme-button";

const navBarLinks = [
  { name: "Articles", link: "/articles" },
  {
    name: "Work",
    link: "/work",
  },
  {
    name: "Projects",
    link: "/projects",
  },
  {
    name: "About",
    link: "/about",
  },
  {
    name: "Resume",
    link: "/resume",
  },
];
/** Header icon and link colour per social network. */
const HEADER_ICONS: Record<
  string,
  { Icon: typeof InstagramLogo; linkClassName: string }
> = {
  instagram: {
    Icon: InstagramLogo,
    linkClassName:
      "text-base font-normal text-primary-text-color dark:text-d-primary-text-color",
  },
  twitter: {
    Icon: TwitterLogo,
    linkClassName: "text-base font-normal text-gray-600 dark:text-gray-300",
  },
  linkedin: {
    Icon: LinkedInLogo,
    linkClassName: "text-base font-normal text-gray-600 dark:text-gray-300",
  },
};

export default async function Navbar() {
  const [profile, socialLinks] = await Promise.all([
    getProfile(),
    getSocialLinks(),
  ]);
  const headerLinks = socialLinks.filter(
    (s) => s.showInHeader && HEADER_ICONS[s.network]
  );

  return (
    <div className="mt-8  md:mt-[5vw] bmd:mt-[10vw]">
      <div className="flex items-center justify-between md:flex-row">
        <div className="flex flex-col">
          <Link href="/">
            <h1 className="text-base md:text-[1.125rem] md:leading-[1.3] font-medium leading-[1.3]">
              {profile.name}
            </h1>
            <p className="text-base font-light leading-[1.3] md:text-[1.125rem] md:leading-[1.3]">
              {profile.designation}
            </p>
          </Link>
        </div>
        {/* Desktop Nav links */}
        <div className="hidden space-x-8 md:block">
          {navBarLinks.map((linkObj) => (
            <NavLink
              key={linkObj.name}
              path={linkObj.link}
              name={linkObj.name}
            />
          ))}
        </div>

        <div className="flex flex-row items-center space-x-3">
          {headerLinks.map(({ network, url }) => {
            const { Icon, linkClassName } = HEADER_ICONS[network];
            return (
              <a key={network} href={url} className={linkClassName}>
                <Icon
                  className={`w-[16px] h-[16px] sm:w-4 sm:h-4 bmd:w-5 bmd:h-5`}
                />
              </a>
            );
          })}
          <ThemeToggleButton />
        </div>
      </div>

      {/* Mobile Nav links */}
      <div className="flex justify-between w-full mt-8 md:hidden">
        {navBarLinks.map((linkObj) => (
          <NavLink key={linkObj.name} path={linkObj.link} name={linkObj.name} />
        ))}
      </div>
    </div>
  );
}
