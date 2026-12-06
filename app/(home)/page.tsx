import Hero from "@/components/hero";
import LatestCode from "@/components/latest-code";
import SelectedProjects from "@/components/selected-projects";
import { getProfile } from "@/lib/content";

export default async function Index() {
  const profile = await getProfile();
  return (
    <>
      <Hero />
      <SelectedProjects />
      <LatestCode githubUsername={profile.githubUsername ?? ""} />
    </>
  );
}
