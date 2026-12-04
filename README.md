# execenglish
English learning for executives

## Hosting outside Claude

Two ways to publish. Both are free to start on Cloudflare Pages (check the current free limits on their pricing page).

## Option A. Static only (no key, no AI)
1. Upload the file `static-only/index.html` to any static host (Cloudflare Pages, Netlify, GitHub Pages).
2. Done. Units, quizzes, flashcards, reading, listening, Speak (browser speech recognition) and Self-check all work.
   AI feedback, mentor conversations and the AI dictionary stay hidden. Progress is saved in each learner's browser only.

## Option B. With AI through DeepRelay
Needs the whole folder (index.html, functions/, _headers) in a GitHub repository connected to Cloudflare Pages.
1. Create a GitHub repository and upload the files in this folder (not `static-only/`).
2. In Cloudflare: Workers & Pages, Create, Pages, Connect to Git, choose the repository. No build command; output directory: `/`.
3. In the project: Settings, Variables and Secrets, add **DEEPRELAY_API_KEY** as an encrypted secret. Never put the key in any file.
4. Optional variables: **DEEPRELAY_MODEL** (default `deepseek-v4.1-flash`, as in your scheduled_runs scripts), **DEEPRELAY_BASE** (default `https://api.deeprelay.ai`).
5. Redeploy. The page asks `/api/ai` whether a key is set. If yes, AI buttons appear. If not, learners see Self-check instead.

The function accepts calls from the same site only, caps input and output size, and limits each visitor to 12 calls a minute.
That limit is held in memory per server instance, so treat it as a speed bump. Add a Cloudflare rate-limiting rule and a spending limit in DeepRelay for real protection.

## Check before you share widely
- DeepRelay's Terms say a plan "is for the use of one person" and are silent on public apps. Ask DeepRelay support in writing whether serving many learners through one key is allowed.
- Learner text goes to DeepRelay. Its Terms do not state retention or processing location; read its Privacy Policy first.
- DeepRelay serves open models, not Claude. Test feedback quality with a few real answers. If a reply is not valid JSON, the page shows "could not answer"; try a stronger model.
- The call format (`/v1/chat/completions`, Bearer key, model `deepseek-v4.1-flash`) matches your scheduled_runs scripts.
