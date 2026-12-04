// Gera assets/cronicas.svg com estatísticas do GitHub no estilo medieval.
// Uso: GITHUB_TOKEN=... node scripts/cronicas.mjs   (ou MOCK=1 para teste)
import { writeFileSync, mkdirSync } from "node:fs";

const USER = process.env.GH_USER || "Nico-Nascimento";
const TOKEN = process.env.GITHUB_TOKEN;

const GOLD = "#c9a45c", GOLD_L = "#e9cf8f", GOLD_D = "#7a5f2c", PARCH = "#e6d8b8", MUTED = "#a8977a";
const SERIF = "'Cinzel','Trajan Pro',Georgia,'Times New Roman',serif";
const BODY = "'EB Garamond',Georgia,'Times New Roman',serif";

async function fetchData() {
  if (process.env.MOCK) {
    return { contrib: 216, commits: 180, prs: 12, repos: 34, stars: 9, followers: 29,
      langs: [["TypeScript", 38], ["JavaScript", 24], ["Vue", 16], ["PHP", 12], ["CSS", 10]] };
  }
  const query = `query($login:String!){ user(login:$login){
    followers{ totalCount }
    contributionsCollection{ totalCommitContributions totalPullRequestContributions
      contributionCalendar{ totalContributions } }
    repositories(first:100, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC){
      totalCount
      nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } }
    } } }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: USER } }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  const u = json.data.user;
  const bytes = {};
  let stars = 0;
  for (const r of u.repositories.nodes) {
    stars += r.stargazerCount;
    for (const e of r.languages.edges) bytes[e.node.name] = (bytes[e.node.name] || 0) + e.size;
  }
  const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
  const langs = Object.entries(bytes).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([n, s]) => [n, Math.round((s / total) * 1000) / 10]);
  const c = u.contributionsCollection;
  return { contrib: c.contributionCalendar.totalContributions, commits: c.totalCommitContributions,
    prs: c.totalPullRequestContributions, repos: u.repositories.totalCount, stars,
    followers: u.followers.totalCount, langs };
}

const diamond = (x, y, r = 5) => `<path d="M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z" fill="${GOLD}"/>`;
const rule = (cx, y, h) => `<line x1="${cx - h}" y1="${y}" x2="${cx + h}" y2="${y}" stroke="url(#fade)" stroke-width="1.2"/>` +
  diamond(cx, y, 6) + diamond(cx - 24, y, 3) + diamond(cx + 24, y, 3);
const corner = (x, y, sx, sy) => `<g transform="translate(${x},${y}) scale(${sx},${sy})" fill="none" stroke="url(#gold)" stroke-width="2">` +
  `<path d="M0 46 V0 H46"/><path d="M8 34 V8 H34" stroke-width="1"/><path d="M0 0 L14 14" stroke-width="1.2"/>` +
  `<circle cx="16" cy="16" r="3" fill="${GOLD}" stroke="none"/></g>`;

function render(d) {
  const W = 900, H = 330, m = 10;
  const stats = [
    ["CONTRIBUIÇÕES NO ÚLTIMO ANO", d.contrib], ["COMMITS", d.commits], ["PULL REQUESTS", d.prs],
    ["REPOSITÓRIOS PÚBLICOS", d.repos], ["ESTRELAS RECEBIDAS", d.stars], ["SEGUIDORES", d.followers],
  ];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
 <radialGradient id="bg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#211a12"/><stop offset=".6" stop-color="#14100c"/><stop offset="1" stop-color="#0a0806"/></radialGradient>
 <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD_L}"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_D}"/></linearGradient>
 <linearGradient id="bar" x1="0" x2="1"><stop offset="0" stop-color="${GOLD_D}"/><stop offset="1" stop-color="${GOLD_L}"/></linearGradient>
 <linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="${GOLD}" stop-opacity="0"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></linearGradient>
</defs>
<style>
 .t{font-family:${SERIF};fill:${GOLD};letter-spacing:3px}
 .b{font-family:${BODY};fill:${PARCH}}
 .m{font-family:${BODY};fill:${MUTED};font-style:italic}
 .grow{animation:grow 1.6s ease-out both;transform-box:fill-box;transform-origin:left}
 @keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
</style>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect x="${m}" y="${m}" width="${W - 2 * m}" height="${H - 2 * m}" fill="none" stroke="${GOLD_D}" stroke-width="1.5"/>
${corner(m, m, 1, 1)}${corner(W - m, m, -1, 1)}${corner(m, H - m, 1, -1)}${corner(W - m, H - m, -1, -1)}
<text x="230" y="58" text-anchor="middle" class="t" style="font-size:17px;font-weight:700;letter-spacing:5px" fill="url(#gold)">FEITOS REGISTRADOS</text>
${rule(230, 74, 150)}
<text x="675" y="58" text-anchor="middle" class="t" style="font-size:17px;font-weight:700;letter-spacing:5px" fill="url(#gold)">LINGUAGENS DOMINADAS</text>
${rule(675, 74, 150)}
<line x1="450" y1="50" x2="450" y2="295" stroke="url(#gold)" stroke-opacity=".45"/>${diamond(450, 172, 6)}`;

  let y = 108;
  for (const [k, v] of stats) {
    s += diamond(60, y - 5, 4) +
      `<text x="74" y="${y}" class="t" style="font-size:11.5px">${k}</text>` +
      `<text x="410" y="${y + 1}" text-anchor="end" class="b" style="font-size:20px;font-weight:700" fill="${GOLD_L}">${Number(v).toLocaleString("pt-BR")}</text>` +
      `<line x1="74" y1="${y + 11}" x2="410" y2="${y + 11}" stroke="${GOLD_D}" stroke-opacity=".35" stroke-dasharray="2 4"/>`;
    y += 36;
  }

  y = 110;
  const max = Math.max(...d.langs.map((l) => l[1]), 1);
  d.langs.forEach(([name, pct], i) => {
    const w = Math.max(6, (pct / 100) * 360);
    s += `<text x="495" y="${y}" class="b" style="font-size:16px;font-weight:600">${name}</text>` +
      `<text x="855" y="${y}" text-anchor="end" class="m" style="font-size:14px">${pct.toLocaleString("pt-BR")}%</text>` +
      `<rect x="495" y="${y + 9}" width="360" height="9" rx="2" fill="#1d160f" stroke="${GOLD_D}" stroke-opacity=".6"/>` +
      `<rect class="grow" style="animation-delay:${i * 0.15}s" x="495" y="${y + 9}" width="${w.toFixed(1)}" height="9" rx="2" fill="url(#bar)"/>`;
    y += 42;
  });

  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  s += `<text x="450" y="314" text-anchor="middle" class="m" style="font-size:12px">Registrado pelo escriba em ${hoje}</text></svg>`;
  return s;
}

const data = await fetchData();
mkdirSync("assets", { recursive: true });
writeFileSync("assets/cronicas.svg", render(data));
console.log("cronicas.svg gerado", data);
