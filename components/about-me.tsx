import Image from "next/image";
import {
  getProfile,
  getSocialLinks,
  getTechStack,
  type SocialLink as SocialLinkData,
} from "@/lib/content";
import SocialLink from "./social-link";
import TechStackThumbnail from "./tech-stack-thumbnail";

function SocialLinks({
  links,
  className,
}: {
  links: SocialLinkData[];
  className?: string;
}) {
  return (
    <div className={`hidden md:block`}>
      <h1 className="mt-8 text-xl font-semibold">Social Links</h1>
      <div className={`mt-4 ml-4 ${className}`}>
        {links.map((socialLink) => (
          <SocialLink
            key={socialLink.network}
            link={socialLink.url}
            name={socialLink.label}
          />
        ))}
      </div>
    </div>
  );
}

export default async function AboutMe() {
  const [profile, socialLinks, techStack] = await Promise.all([
    getProfile(),
    getSocialLinks(),
    getTechStack(),
  ]);
  const avatarUrl = profile.avatarUrl ?? "/img/headshot.jpg";

  return (
    <section>
      <div className="mx-auto text-container">
        <p className="text-2xl font-normal leading-[1.5] md:text-4xl md:leading-[1.5]">
          {profile.aboutTitle}
        </p>
      </div>

      <div className="relative w-full mt-[1.5rem] full-page-width sm:hidden">
        <figure className="w-full">
          <Image
            src={avatarUrl}
            alt="victor ughonu"
            className="object-cover w-full shadow-lg"
            height="505"
            width="495"
          />
        </figure>
      </div>

      <div>
        <div className="grid max-w-6xl grid-cols-1 mx-auto lg:pt-20 md:grid-cols-3 gap-y-20 gap-x-20">
          <div className="inline-flex flex-col">
            <SocialLinks links={socialLinks} />
          </div>
          {/* Text area */}
          <div className="col-span-1 mt-4 md:col-span-2">
            <figure className="floated-profile-picture">
              <Image
                src={avatarUrl}
                alt="victor ughonu"
                className="h-full shadow-lg "
                width="313"
                height="320"
              />
            </figure>

            {profile.aboutParagraphs.map((desc, idx) => (
              <p
                key={idx}
                className="mb-4 text-[1.125rem] leading-[1.7] break-words"
              >
                {desc}
              </p>
            ))}

            <h1 className="inline-block px-2 py-1 mt-4 text-3xl font-bold rounded-md bg-error-color text-gray-50">
              Tech Stack
            </h1>
            <div className="grid grid-cols-4 pt-5">
              {techStack.map((item) => (
                <TechStackThumbnail
                  key={item.slug}
                  icon={item.icon}
                  name={item.name}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
