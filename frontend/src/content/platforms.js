// The places a profile link can point to, for the admin's picker.
export const PLATFORMS = [
  ['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['gitlab', 'GitLab'], ['bitbucket', 'Bitbucket'], ['orcid', 'ORCID'],
  ['hackerrank', 'HackerRank'], ['codewars', 'Codewars'], ['leetcode', 'LeetCode'], ['codeforces', 'Codeforces'],
  ['codechef', 'CodeChef'], ['tryhackme', 'TryHackMe'], ['hackthebox', 'Hack The Box'], ['kaggle', 'Kaggle'],
  ['stackoverflow', 'Stack Overflow'], ['credly', 'Credly'], ['researchgate', 'ResearchGate'], ['scholar', 'Google Scholar'],
  ['medium', 'Medium'], ['devto', 'DEV'], ['hashnode', 'Hashnode'], ['substack', 'Substack'], ['codepen', 'CodePen'],
  ['npm', 'npm'], ['dockerhub', 'Docker Hub'], ['figma', 'Figma'], ['instagram', 'Instagram'], ['facebook', 'Facebook'],
  ['twitter', 'X'], ['threads', 'Threads'], ['bluesky', 'Bluesky'], ['mastodon', 'Mastodon'], ['youtube', 'YouTube'],
  ['tiktok', 'TikTok'], ['twitch', 'Twitch'], ['reddit', 'Reddit'], ['discord', 'Discord'], ['telegram', 'Telegram'],
  ['behance', 'Behance'], ['dribbble', 'Dribbble'], ['linktree', 'Linktree'], ['buymeacoffee', 'Buy Me a Coffee'],
  ['kofi', 'Ko-fi'], ['patreon', 'Patreon'], ['website', 'Website'],
].map(([key, label]) => ({ key, label }));
