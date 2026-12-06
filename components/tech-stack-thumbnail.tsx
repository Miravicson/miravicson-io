import RefIcon from "@/components/icons/ref-icon";

type TechStackThumbnailProps = {
  /** CMS icon reference, e.g. `iconify:simple-icons:typescript`. */
  icon: string | null;
  name: string;
};

export default function TechStackThumbnail({
  icon,
  name,
}: TechStackThumbnailProps) {
  return (
    <div
      className={`mx-3 my-3 sm:mx-4 sm:my-4 justify-self-center bmd:mx-4 bmd:my-4 fill-current items-center flex flex-col`}
    >
      <RefIcon
        icon={icon}
        className={`w-10 h-10 sm:w-12 sm:h-12 bmd:w-20 bmd:h-20`}
      />
      <div
        className={`text-[11px] mt-5px bmd:text-[1rem] mt-[0.6rem] flex justify-center text-center`}
      >
        {name}
      </div>
    </div>
  );
}
