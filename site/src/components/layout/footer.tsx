import { BASE_UI_URL, NPM_URL, REPO_URL } from "@/lib/site";

export function Footer() {
  return (
    <footer class="Footer">
      <p>
        Adapted from the <a href={BASE_UI_URL}>Base UI documentation</a> (MIT,
        Copyright (c) 2019 Material-UI SAS). Not affiliated with MUI or Base UI.
      </p>
      <p class="FooterLinks">
        <a href={REPO_URL}>GitHub</a>
        <a href={NPM_URL}>npm</a>
        <a href={`${REPO_URL}/blob/main/LICENSE`}>MIT License</a>
      </p>
    </footer>
  );
}
