# execenglish
English learning for executives

## Hosting outside Claude

Free to start on Cloudflare (check the current free limits on their pricing page).

## Deploy with AI through DeepRelay (Cloudflare Workers)
This repository is a Cloudflare Worker with static assets: `public/` is the site, `src/worker.js` answers `/api/ai`, and `wrangler.jsonc` ties them together.
1. In Cloudflare: Workers & Pages, Create application, import this GitHub repository. The Worker name must be **execenglish** (it must match `name` in `wrangler.jsonc`). No build command; the deploy command is `npx wrangler deploy`.
2. After the first deploy, open the Worker: Settings, **Variables and Secrets** (the runtime section, not the "Build" variables), add **DEEPRELAY_API_KEY** as a secret. Never put the key in any file.
3. Optional variables, same place: **DEEPRELAY_MODEL** (default `deepseek-v4.1-flash`, as in your scheduled_runs scripts), **DEEPRELAY_BASE** (default `https://api.deeprelay.ai`).
4. Deploy again if Cloudflare does not do it for you. The page asks `/api/ai` whether a key is set. If yes, AI buttons appear. If not, learners see Self-check instead.

The Worker accepts calls from the same site only, caps input and output size, and limits each visitor to 12 calls a minute.
That limit is held in memory per server instance, so treat it as a speed bump. Add a Cloudflare rate-limiting rule and a spending limit in DeepRelay for real protection.

## Check before you share widely
- DeepRelay's Terms say a plan "is for the use of one person" and are silent on public apps. Ask DeepRelay support in writing whether serving many learners through one key is allowed.
- Learner text goes to DeepRelay. Its Terms do not state retention or processing location; read its Privacy Policy first.
- DeepRelay serves open models, not Claude. Test feedback quality with a few real answers. If a reply is not valid JSON, the page shows "could not answer"; try a stronger model.
- The call format (`/v1/chat/completions`, Bearer key, model `deepseek-v4.1-flash`) matches your scheduled_runs scripts.
