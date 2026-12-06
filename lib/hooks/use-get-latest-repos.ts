import React from "react";
import getLatestRepos, {
  getReposFromSessionStorage,
} from "@/lib/getLatestRepos";

export function useGetLatestRepos(githubUsername: string) {
  const [repositories, setRepositories] = React.useState(() =>
    getReposFromSessionStorage()
  );

  React.useEffect(() => {
    async function loadRepoData() {
      const repositories = await getLatestRepos(githubUsername);
      if (repositories instanceof Array) {
        setRepositories(repositories);
      }
    }
    loadRepoData();
  }, [githubUsername]);

  return repositories;
}
