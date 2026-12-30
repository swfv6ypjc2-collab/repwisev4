const repository = process.env.GITHUB_REPOSITORY;
const runId = process.env.GITHUB_RUN_ID;
const token = process.env.GH_TOKEN;
const expectedName = process.env.PAGES_ARTIFACT_NAME;

if (!repository || !runId || !token || !expectedName) {
  throw new Error('GitHub Actions artifact polling environment is incomplete.');
}

const endpoint = `https://api.github.com/repos/${repository}/actions/runs/${runId}/artifacts?per_page=100`;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const attempts = 30;

(async () => {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28'
      }
    });
    if (!response.ok) throw new Error(`GitHub Actions artifact API returned HTTP ${response.status}.`);
    const payload = await response.json();
    const artifact = payload.artifacts?.find(item => item.name === expectedName && !item.expired);
    if (artifact) {
      console.log(`Pages artifact is available: ${expectedName}.`);
      return;
    }
    if (attempt < attempts) {
      console.log(`Waiting for Pages artifact metadata (${attempt}/${attempts}).`);
      await pause(2000);
    }
  }
  throw new Error(`Pages artifact ${expectedName} was not indexed within ${attempts * 2} seconds.`);
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
