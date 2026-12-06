// Gera o index.html a partir dos arquivos de conteúdo (content/*.json), que o painel
// Pages CMS edita. Roda durante o build (scripts/build.mjs), depois de copiar os arquivos para dist/.
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const PLACEHOLDER = "https://TROCAR-PELO-LINK-DO-VERCEL.vercel.app";

const read = (f) => JSON.parse(readFileSync(join(ROOT, f), "utf8"));
const partial = (f) => readFileSync(join(ROOT, "scripts", "partials", f), "utf8");

/* ---------- utilidades de texto ---------- */
const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function render(OUT) {
  const cfg = read("content/config.json");
  const pg = read("content/pagina.json");
  const C = cfg.contato || {};
  const M = cfg.mensagens || {};
  const E = cfg.endereco || {};
  const X = cfg.extras || {};
  const SEO = cfg.seo || {};
  const B = cfg.marca || {};

  /* ---------- links ---------- */
  const wa = (k) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(M[k] || "")}`;
  const MAPQ = encodeURIComponent(E.busca_mapa || "");
  const MAPS = `https://www.google.com/maps/search/?api=1&query=${MAPQ}`;
  const WAZE = `https://waze.com/ul?q=${encodeURIComponent(E.busca_waze || E.busca_mapa || "")}&navigate=yes`;
  const EMBED = `https://maps.google.com/maps?q=${MAPQ}&z=17&output=embed`;
  const IG = C.instagram_url || `https://www.instagram.com/${C.instagram_usuario}/`;
  const TEL = `tel:+${String(C.whatsapp || "").replace(/\D/g, "")}`;
  function L(acao, url) {
    switch (acao) {
      case "whatsapp_geral": return wa("geral");
      case "whatsapp_celular": return wa("celular");
      case "whatsapp_reparo": return wa("reparo");
      case "whatsapp_acessorio": return wa("acessorio");
      case "whatsapp_capinha": return wa("capinha");
      case "instagram": return IG;
      case "google_maps": return MAPS;
      case "waze": return WAZE;
      case "telefone": return TEL;
      default: return url || "#";
    }
  }
  const ext = (h) => /^https?:/.test(h);
  const A = (h) => (ext(h) ? ' target="_blank" rel="noopener noreferrer"' : "");
  const href = (acao, url) => { const h = L(acao, url); return `href="${esc(h)}"${A(h)}`; };

  // texto com **negrito** e [link](destino). Destino pode ser whatsapp:celular, instagram:, maps:, waze:, #ancora ou URL
  function md(s, tag = "strong") {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, `<${tag}>$1</${tag}>`)
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => {
        const key = u.replace(/&amp;/g, "&");
        let h = key;
        if (key.startsWith("whatsapp:")) h = wa(key.slice(9) || "geral");
        else if (key === "instagram:") h = IG;
        else if (key === "maps:") h = MAPS;
        else if (key === "waze:") h = WAZE;
        return `<a class="txt" href="${esc(h)}"${A(h)}>${t}</a>`;
      })
      .replace(/\n/g, "<br>");
  }
  const ico = (i) => (i ? `<svg aria-hidden="true"><use href="#${esc(i)}"/></svg>` : "");

  /* ---------- imagens: mede, cria versão leve e limita tamanho ---------- */
  const info = new Map();
  const IMG_EXT = [".webp", ".jpg", ".jpeg", ".png", ".avif"];
  function collect(o, set) {
    if (typeof o === "string") { if (o.startsWith("/assets/") && IMG_EXT.includes(extname(o).toLowerCase())) set.add(o); }
    else if (Array.isArray(o)) o.forEach((v) => collect(v, set));
    else if (o && typeof o === "object") Object.values(o).forEach((v) => collect(v, set));
    return set;
  }
  const paths = collect({ cfg, pg }, new Set());
  for (const p of paths) {
    const file = join(OUT, p);
    if (!existsSync(file)) { console.warn(`[render] AVISO: imagem não encontrada: ${p}`); continue; }
    try {
      let meta = await sharp(file).metadata();
      if (meta.width > 1600) {
        const buf = await sharp(file).resize({ width: 1600 }).toFormat(meta.format, { quality: 86 }).toBuffer();
        writeFileSync(file, buf);
        meta = await sharp(file).metadata();
      }
      const base = file.replace(/\.[^.]+$/, "");
      let small = null;
      if (!/-640$/.test(base)) {
        const v = base + "-640.webp";
        if (meta.width > 700) {
          if (!existsSync(v)) await sharp(file).resize({ width: 640 }).webp({ quality: 84 }).toFile(v);
          small = p.replace(/\.[^.]+$/, "") + "-640.webp";
        }
      }
      info.set(p, { w: meta.width, h: meta.height, small });
    } catch (e) { console.warn(`[render] AVISO: não consegui ler ${p}: ${e.message}`); }
  }
  const rel = (p) => String(p || "").replace(/^\//, "");
  function img(p, alt, sizes, foco, eager = false) {
    if (!p) return "";
    const i = info.get(p) || { w: 960, h: 1200, small: null };
    const srcset = i.small ? ` srcset="${rel(i.small)} 640w, ${rel(p)} ${i.w}w"` : "";
    return `<img src="${rel(p)}"${srcset} width="${i.w}" height="${i.h}" sizes="${esc(sizes)}" alt="${esc(alt)}" ${eager ? "" : 'loading="lazy" '}decoding="async" style="--pos:${esc(foco || "50% 50%")}">`;
  }
  const logo = (p, cls, alt = "", lazy = false) => {
    const i = info.get(p) || { w: 560, h: 145 };
    return `<img${cls ? ` class="${cls}"` : ""} src="${rel(p)}" alt="${esc(alt)}" width="${i.w}" height="${i.h}"${lazy ? ' loading="lazy" decoding="async"' : ""}>`;
  };

  /* ---------- peças reutilizáveis ---------- */
  const BTN = { padrao: "", contorno: " btn--ghost", branco: " btn--white", escuro: " btn--navy", waze: " btn--waze" };
  const btn = (b, extra = "") =>
    b && b.texto ? `<a class="btn${BTN[b.estilo] ?? ""}${extra}" ${href(b.acao, b.url)}>${ico(b.icone)}${esc(b.texto)}</a>` : "";
  const ctas = (list) => `<div class="hero__ctas">${(list || []).map((b) => btn(b)).join("\n        ")}</div>`;
  const BG = { padrao: "", azul: " s-blue", dourado: " s-orange" };
  const section = (s, inner, cls = "") =>
    `<section class="section${cls}${BG[s.fundo] ?? ""}"${s.id ? ` id="${esc(s.id)}"` : ""}>\n${inner}\n</section>`;
  const h2 = (c) =>
    `<h2 class="h2">${esc(c.titulo)}${c.destaque ? ` <em>${esc(c.destaque)}</em>` : ""}${c.titulo_fim ? " " + esc(c.titulo_fim) : ""}</h2>`;
  const head = (c, extraTag = "") =>
    c && (c.titulo || c.eyebrow || c.texto)
      ? `<div class="head" data-reveal>\n      ${c.eyebrow ? `<p class="eyebrow">${esc(c.eyebrow)}</p>` : ""}\n      ${c.titulo ? h2(c) : ""}\n      ${c.texto ? `<p class="lead">${md(c.texto)}</p>` : ""}\n    </div>`
      : "";
  const cta = (b, nota) =>
    b && b.texto
      ? `<div class="center-cta" data-reveal>\n      ${btn(b)}\n      ${nota ? `<p>${esc(nota)}</p>` : ""}\n    </div>`
      : "";
  const tail = (s) => String(s || "");

  /* ---------- seções ---------- */
  let vidN = 0;
  const R = {
    hero(s) {
      const p = s.painel || {};
      const panel = s.mostrar_painel === false ? "" : `
    <div class="hud" aria-hidden="true">
      <div class="hud__top"><span>${esc(p.titulo)}</span><span class="rec">${esc(p.etiqueta)}</span></div>
      <div class="hud__screen">
        <div class="dev">
          <span class="dev__notch"></span>
          <span class="dev__crack"><svg viewBox="0 0 100 200" preserveAspectRatio="none"><path d="M62 0 L55 38 L70 52 L48 86 L60 110 L40 160 L52 200 M55 38 L30 30 L8 44 M70 52 L96 64 M48 86 L18 96 L0 92 M60 110 L88 128 M40 160 L12 172"/></svg></span>
          <span class="dev__fresh">${logo(B.simbolo, "", "")}</span>
          <span class="dev__scan"></span>
        </div>
        <svg class="hud__ecg" viewBox="0 0 600 120" preserveAspectRatio="none"><path class="ecg-base" d="M0 60h120l14-28 16 64 16-82 14 46h70l10-16 10 16h80l14-28 16 64 16-82 14 46h70l10-16 10 16h60"/><path class="ecg-run" d="M0 60h120l14-28 16 64 16-82 14 46h70l10-16 10 16h80l14-28 16 64 16-82 14 46h70l10-16 10 16h60"/></svg>
      </div>
      <ul class="hud__rows">
        ${(p.linhas || []).map((l) => `<li><span>${esc(l.rotulo)}</span><span class="bar"><i></i></span><span class="ok">${esc(l.status)}</span></li>`).join("\n        ")}
      </ul>
      <div class="hud__status"><span>${esc(p.status_rotulo)}</span><strong>${esc(p.status_valor)}</strong></div>
    </div>`;
      return `<section class="hero"${s.id ? ` id="${esc(s.id)}"` : ""}>
  <div class="wrap hero__grid">
    <div class="hero__txt">
      <p class="eyebrow">${s.eyebrow_prefixo ? `<span class="hide-sm">${esc(s.eyebrow_prefixo)}</span> ` : ""}${esc(s.eyebrow)}</p>
      <h1>${esc(s.titulo)}${s.titulo_linha2 ? ` <span class="l2">${esc(s.titulo_linha2)}</span>` : ""}</h1>
      <p class="hero__sub">${md(s.subtitulo)}</p>
      ${ctas(s.botoes)}
      <ul class="seals" data-stagger aria-label="Diferenciais">
        ${(s.selos || []).map((x) => `<li><span class="seal__ico">${ico(x.icone)}</span><span><b>${esc(x.negrito)}</b> ${esc(x.texto)}</span></li>`).join("\n        ")}
      </ul>
    </div>
${panel}
  </div>
</section>`;
    },

    faixa(s) {
      const spans = (s.itens || []).map((b) => `<span>${esc(b)}</span>`).join("");
      return `<div class="band-wrap" aria-hidden="true"><div class="band"><div class="band__track">${spans}${spans}</div></div></div>`;
    },

    cartoes(s) {
      const cards = (s.cartoes || [])
        .map((c) => `      <li><a class="tcard" ${href(c.acao, c.url)}><span class="tcard__ico">${ico(c.icone)}</span><b>${esc(c.titulo)}</b><span>${esc(c.texto)}</span><span class="tcard__go">${esc(c.rotulo)}${ico("i-arrow")}</span></a></li>`)
        .join("\n");
      return section(s, `  <div class="wrap">\n    ${head(s.cabecalho)}\n    <ul class="triage" data-stagger>\n${cards}\n    </ul>\n  </div>`);
    },

    video(s) {
      const n = ++vidN;
      const poster = s.capa ? ` poster="${rel(s.capa)}"` : "";
      return section(s, `  <div class="wrap feature">
    <figure class="vframe" data-reveal>
      <div class="fx">
        <video id="video-${n}" data-autoplay src="${rel(s.video)}"${poster} width="720" height="900" muted loop playsinline preload="metadata" aria-label="${esc(s.descricao_video)}"></video>
        <div class="vhud" aria-hidden="true"><span class="live">${esc(s.etiqueta_ao_vivo)}</span><span>${esc(s.etiqueta_tema)}</span></div>
        <button class="vsound" type="button" aria-pressed="false" data-on="${esc(s.texto_desativar_som || "Desativar som")}" data-off="${esc(s.texto_ativar_som || "Ativar som")}">${ico("i-sound")}<span>${esc(s.texto_ativar_som || "Ativar som")}</span></button>
      </div>
    </figure>
    <div class="split__txt" data-reveal>
      ${s.eyebrow ? `<p class="eyebrow">${esc(s.eyebrow)}</p>` : ""}
      ${s.titulo ? h2(s) : ""}
      ${s.texto ? `<p class="lead">${md(s.texto)}</p>` : ""}
      ${ctas(s.botoes)}
    </div>
  </div>`);
    },

    assistencia(s) {
      const svc = (s.servicos || []).map((x) => `        <li><span class="svc__ico">${ico(x.icone)}</span><b>${esc(x.titulo)}</b></li>`).join("\n");
      return section(s, `  <div class="wrap assist">
    <figure class="split__media fx-frame" data-reveal>
      <div class="fx">${img(s.imagem, s.alt, "(max-width: 900px) 92vw, 520px", s.foco)}</div>
    </figure>
    <div class="assist__txt" data-reveal>
      ${head(s.cabecalho).replace(' data-reveal', "")}
      <ul class="svc svc--side" data-stagger>
${svc}
      </ul>
      <div class="center-cta">
        ${btn(s.botao)}
        ${s.nota ? `<p>${esc(s.nota)}</p>` : ""}
      </div>
    </div>
  </div>`);
    },

    divisor() {
      return `<div class="circuit-line" aria-hidden="true"></div>`;
    },

    foto_texto(s) {
      const checks = (s.checks || []).map((c) => `        <li>${ico("i-check")}<span>${md(c, "b")}</span></li>`).join("\n");
      const vit = (s.vitrine || []).length
        ? `    <ul class="prods prods--3 prods--tall" data-reveal>\n${(s.vitrine || [])
            .map((f, k) => `      <li class="prod fx" style="--i:${k}">${img(f.imagem, f.alt, "(max-width: 900px) 46vw, 380px", f.foco)}</li>`)
            .join("\n")}\n    </ul>`
        : "";
      const sub = s.vitrine_titulo
        ? `    <div class="head head--sub" data-reveal>\n      <h3 class="h3">${esc(s.vitrine_titulo)}${s.vitrine_destaque ? ` <em>${esc(s.vitrine_destaque)}</em>` : ""}</h3>\n    </div>\n`
        : "";
      const second = vit || s.botao_vitrine?.texto ? `\n  <div class="wrap">\n${sub}${vit}\n    ${cta(s.botao_vitrine, s.nota_vitrine)}\n  </div>` : "";
      return section(s, `  <div class="wrap split">
    <figure class="split__media fx-frame" data-reveal>
      <div class="fx">${img(s.imagem, s.alt, "(max-width: 900px) 92vw, 520px", s.foco)}</div>
      ${s.selo_texto ? `<span class="badge-float">${ico(s.selo_icone)}${esc(s.selo_texto)}</span>` : ""}
    </figure>
    <div class="split__txt" data-reveal>
      ${s.eyebrow ? `<p class="eyebrow">${esc(s.eyebrow)}</p>` : ""}
      ${s.titulo ? h2(s) : ""}
      ${s.texto ? `<p class="lead">${md(s.texto)}</p>` : ""}
      ${checks ? `<ul class="checks" data-stagger>\n${checks}\n      </ul>` : ""}
      ${btn(s.botao)}
    </div>
  </div>${second}`);
    },

    galeria(s) {
      const fotos = s.fotos || [];
      let body = "";
      if (s.estilo === "clientes") {
        body = `    <div class="cgrid" data-reveal>\n${fotos
          .map((f, k) => `      <figure class="fx" style="--i:${k}">${img(f.imagem, f.alt, "(max-width: 760px) 46vw, 380px", f.foco)}${f.legenda ? `<figcaption>${ico("i-heart")}${esc(f.legenda)}</figcaption>` : ""}</figure>`)
          .join("\n")}\n    </div>`;
      } else if (s.estilo === "carrossel") {
        const arrow = (dir, label) => `<button class="arrow" type="button" data-dir="${dir}" aria-label="${label}"><svg aria-hidden="true" style="${dir < 0 ? "transform:rotate(180deg)" : ""}"><use href="#i-arrow"/></svg></button>`;
        body = `    <div class="carousel" data-carousel data-reveal>
      <div class="strip">\n${fotos
        .map((f) => `        <article class="ccard"><figure>${img(f.imagem, f.alt, "(max-width: 560px) 74vw, 284px", f.foco)}${f.legenda ? `<figcaption>${ico("i-heart")}${esc(f.legenda)}</figcaption>` : ""}</figure></article>`)
        .join("\n")}
      </div>
      <div class="carousel__nav"><div class="arrows">${arrow(-1, "Anterior")}${arrow(1, "Próximo")}</div><div class="dots" aria-hidden="true"></div></div>
    </div>`;
      } else {
        const tall = s.colunas === "4" ? " prods--tall" : " prods--3 prods--tall";
        body = `    <ul class="prods${tall}" data-reveal>\n${fotos
          .map((f, k) => `      <li class="prod fx" style="--i:${k}">${img(f.imagem, f.alt, "(max-width: 900px) 46vw, 380px", f.foco)}</li>`)
          .join("\n")}\n    </ul>`;
      }
      const cats = (s.categorias || []).length
        ? `\n    <ul class="cats" data-stagger aria-label="Categorias de produtos" style="margin-top:28px">\n${s.categorias
            .map((c) => `      <li>${ico(c.icone)}<span><b>${esc(c.titulo)}</b>${esc(c.subtitulo)}</span></li>`)
            .join("\n")}\n    </ul>`
        : "";
      return section(s, `  <div class="wrap">\n    ${head(s.cabecalho)}\n${body}${cats}\n    ${cta(s.botao, s.nota)}\n  </div>`);
    },

    ceos(s) {
      const loves = (s.destaques || []).map((d) => `        <li>${ico(d.icone)}${esc(d.texto)}</li>`).join("\n");
      return section(s, `  <div class="wrap split">
    <figure class="split__media duo" data-reveal>
      <div class="ceo__ring fx">${img(s.imagem, s.alt, "(max-width: 900px) 72vw, 410px", s.foco)}</div>
      <div class="duo__float">
        <div class="fx" style="--i:3">${img(s.imagem2, s.alt2, "(max-width: 900px) 42vw, 230px", s.foco2)}<span class="duo__scan" aria-hidden="true"></span></div>
        ${s.chip_texto ? `<span class="duo__chip">${ico(s.chip_icone)}${esc(s.chip_texto)}</span>` : ""}
      </div>
      ${s.placa_nome ? `<span class="ceo__plate"><b>${esc(s.placa_nome)}</b><small>${esc(s.placa_texto)}</small></span>` : ""}
    </figure>
    <div class="split__txt" data-reveal>
      ${s.eyebrow ? `<p class="eyebrow">${esc(s.eyebrow)}</p>` : ""}
      ${s.titulo ? h2(s) : ""}
      ${s.cargo ? `<span class="role">${ico(s.cargo_icone)}${esc(s.cargo)}</span>` : ""}
      ${s.texto ? `<p class="lead">${md(s.texto)}</p>` : ""}
      ${loves ? `<ul class="loves" data-stagger>\n${loves}\n      </ul>` : ""}
      ${btn(s.botao)}
    </div>
  </div>`);
    },

    passos(s) {
      const steps = (s.passos || [])
        .map((p, k) => `      <li><span class="steps__n">${ico(p.icone)}<small>${k + 1}</small></span><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></li>`)
        .join("\n");
      return section(s, `  <div class="wrap">\n    ${head(s.cabecalho)}\n    <ol class="steps" data-stagger>\n${steps}\n    </ol>\n  </div>`);
    },

    duvidas(s) {
      const items = (s.itens || []).map((q) => `      <details><summary>${esc(q.pergunta)}${ico("i-plus")}</summary><p>${md(q.resposta)}</p></details>`).join("\n");
      return section(s, `  <div class="wrap faq-wrap">\n    ${head(s.cabecalho)}\n    <div class="faq" data-reveal>\n${items}\n    </div>\n  </div>`);
    },

    contato(s) {
      const rows = (s.horarios || [])
        .map((h) => `            <tr data-days="${esc(h.dias)}"${h.abre ? ` data-open="${esc(h.abre)}" data-close="${esc(h.fecha)}"` : ""}><th scope="row">${esc(h.rotulo)}</th><td>${esc(h.horario)}</td></tr>`)
        .join("\n");
      const phones = (s.contatos || [])
        .map((c) => `          <li>${ico(c.icone)}<span>${esc(c.rotulo)}</span><a ${href(c.acao, c.url)}>${esc(c.texto)}</a></li>`)
        .join("\n");
      const hide = (t, pre, cls) => (t.startsWith(pre) ? `<span><span class="${cls}">${esc(pre)}</span>${esc(t.slice(pre.length))}</span>` : esc(t));
      const go = (s.botoes_rota || [])
        .map((b) => `          <a class="btn${BTN[b.estilo] ?? ""}" ${href(b.acao, b.url)}>${ico(b.icone)}${hide(b.texto, "Google ", "hide-xs-in")}</a>`)
        .join("\n");
      const open = (s.mapa_links || [])
        .map((b) => `        <a${b.estilo === "waze" ? ' class="is-waze"' : ""} ${href(b.acao, b.url)}>${ico(b.icone)}${hide(b.texto, "Abrir no ", "hide-sm")}</a>`)
        .join("\n");
      const title = `Mapa da ${B.nome}, ${E.linha1}, ${E.linha2}`;
      const map = s.mostrar_mapa === false ? "" : `
    <div class="map" data-reveal id="mapa">
      <div class="map__frame" data-src="${esc(EMBED)}" data-title="${esc(title)}"></div>
      <div class="map__pin" aria-hidden="true">
        <span class="map__pulse"></span><span class="map__pulse map__pulse--3"></span><span class="map__pulse map__pulse--2"></span>
        <span class="map__shadow"></span>
        <span class="map__marker">${logo(B.simbolo, "", "")}</span>
      </div>
      <div class="map__card"><strong>${esc(s.mapa_titulo)}</strong><span>${esc(s.mapa_subtitulo)}</span></div>
      <div class="map__open">\n${open}\n      </div>
    </div>`;
      return section(s, `  <div class="wrap">
    ${head(s.cabecalho)}
    <div class="store">
      <figure class="store__photo fx-frame" data-reveal>
        <div class="fx">${img(s.imagem, s.alt, "(max-width: 900px) 92vw, 580px", s.foco)}</div>
        ${s.selo_texto ? `<span class="badge-float">${ico(s.selo_icone)}${esc(s.selo_texto)}</span>` : ""}
      </figure>
      <div class="store__card" data-reveal>
        <div class="addr">${ico("i-pin")}<div><strong>${esc(E.linha1)}</strong><span>${esc(E.linha2)}</span></div></div>
        <span class="status" id="status">Horário de atendimento</span>
        <table class="hours" aria-label="Horário de funcionamento" data-tz="${esc(E.fuso ?? -3)}">
          <tbody>
${rows}
          </tbody>
        </table>
        <ul class="phones">
${phones}
        </ul>
        <div class="go">
${go}
        </div>
      </div>
    </div>${map}
  </div>`);
    },

    chamada_final(s) {
      return section(s, `  <div class="wrap">
    <div class="final__box" data-reveal>
      ${s.logo ? logo(s.logo, "final__logo", s.logo_alt, true) : ""}
      <h2>${esc(s.titulo)}${s.destaque ? ` <em>${esc(s.destaque)}</em>` : ""}</h2>
      ${s.texto ? `<p>${md(s.texto)}</p>` : ""}
      ${ctas(s.botoes)}
    </div>
  </div>`, " final");
    },

    texto(s) {
      return section(s, `  <div class="wrap">\n    ${head({ eyebrow: s.eyebrow, titulo: s.titulo, destaque: s.destaque, texto: s.texto })}\n    ${(s.botoes || []).length ? `<div class="center-cta" data-reveal>${(s.botoes || []).map((b) => btn(b)).join("")}</div>` : ""}\n  </div>`);
    },
  };

  const main = (pg.secoes || [])
    .map((s) => {
      if (!R[s.tipo]) { console.warn(`[render] AVISO: tipo de seção desconhecido: ${s.tipo}`); return ""; }
      return R[s.tipo](s);
    })
    .filter(Boolean)
    .join("\n\n");

  /* ---------- cabeçalho, menu, rodapé ---------- */
  const menu = pg.menu || [];
  const topBtn = pg.topo?.botao;
  const navBar = menu.filter((m) => m.texto_barra).map((m) => `      <a href="${esc(m.link)}">${esc(m.texto_barra)}</a>`).join("\n");
  const drawer = menu.map((m) => `    <a href="${esc(m.link)}">${esc(m.texto || m.texto_barra)}</a>`).join("\n");
  const firstId = ((pg.secoes || []).find((s) => s.id) || {}).id;
  const brandLink = `<a class="brand" href="#inicio" aria-label="${esc(B.nome)}, voltar ao início">`;

  const F = pg.rodape || {};
  const footer = `<footer class="footer">
  <div class="wrap">
    <div class="footer__grid">
      <div>
        ${brandLink}${logo(B.logo_horizontal, "", "", true)}</a>
        <p>${esc(F.descricao)}</p>
      </div>
      <div>
        <h2 class="footer__h">Endereço</h2>
        <p>${esc(E.linha1)}<br>${esc(E.linha2)}</p>
      </div>
      <div>
        <h2 class="footer__h">Atendimento</h2>
        <ul>${(F.atendimento || []).map((l) => `<li>${esc(l)}</li>`).join("")}${F.mostrar_telefone === false ? "" : `<li class="gap"><a href="${esc(wa("geral"))}" target="_blank" rel="noopener noreferrer">${esc(C.telefone_exibido)}</a></li>`}</ul>
      </div>
      <div>
        <h2 class="footer__h">Redes</h2>
        <div class="social">
          ${(F.redes || []).map((r) => `<a ${href(r.acao, r.url)}>${ico(r.icone)}${esc(r.texto)}</a>`).join("\n          ")}
        </div>
      </div>
    </div>
    <div class="copy"><span>${esc(F.copyright).replace("{ano}", '<span id="ano">2026</span>')}</span><span>${esc(F.lema)}</span></div>
  </div>
</footer>`;

  /* ---------- JSON-LD e metadados ---------- */
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const contato = (pg.secoes || []).find((s) => s.tipo === "contato") || {};
  const hoursLd = (contato.horarios || [])
    .filter((h) => h.abre)
    .map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: String(h.dias).split(",").map((d) => DAYS[Number(d)]).filter(Boolean), opens: h.abre, closes: h.fecha }));
  const ld = {
    "@context": "https://schema.org",
    "@type": "MobilePhoneStore",
    "@id": `${PLACEHOLDER}/#loja`,
    name: B.nome,
    slogan: B.slogan,
    url: `${PLACEHOLDER}/`,
    logo: `${PLACEHOLDER}/icon-512.png`,
    image: `${PLACEHOLDER}${SEO.imagem_loja || ""}`,
    description: SEO.descricao_loja,
    telephone: `+55 ${C.telefone_exibido}`.replace("+55 (", "+55 ").replace(") ", " "),
    address: { "@type": "PostalAddress", streetAddress: `${E.linha1}, ${E.linha2}`, addressCountry: "BR" },
    openingHoursSpecification: hoursLd,
    founder: (B.fundadoras || []).map((f) => ({ "@type": "Person", name: f.nome, jobTitle: f.cargo })),
    sameAs: [IG],
  };
  const ogImg = `${PLACEHOLDER}${SEO.imagem_compartilhar || "/og-image.jpg"}`;
  const colors = Object.entries({ "--orange": "destaque", "--orange2": "destaque_claro", "--navy": "fundo", "--navy2": "fundo_2", "--txt": "texto" })
    .filter(([, k]) => cfg.cores?.[k])
    .map(([v, k]) => `${v}:${cfg.cores[k]}`)
    .join(";");

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- Arquivo gerado automaticamente a partir de content/*.json (editado pelo Pages CMS). Não edite à mão. -->
<title>${esc(SEO.titulo)}</title>
<meta name="description" content="${esc(SEO.descricao)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${PLACEHOLDER}/">

<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="${esc(SEO.cor_tema || "#09090A")}">

<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(B.nome)}">
<meta property="og:title" content="${esc(SEO.titulo)}">
<meta property="og:description" content="${esc(SEO.descricao_compartilhar)}">
<meta property="og:url" content="${PLACEHOLDER}/">
<meta property="og:image" content="${esc(ogImg)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(SEO.imagem_compartilhar_alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(SEO.titulo)}">
<meta name="twitter:description" content="${esc(SEO.descricao_curta)}">
<meta name="twitter:image" content="${esc(ogImg)}">

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=Manrope:wght@400;500;600;700;800&display=swap">

<script type="application/ld+json">
${JSON.stringify(ld, null, 2)}
</script>
<link rel="preload" href="${rel(B.logo_horizontal)}" as="image" fetchpriority="high">
<link rel="stylesheet" href="assets/style.css">
${colors ? `<style>:root{${esc(colors).replace(/&amp;/g, "&")}}</style>` : ""}
</head>
<body>
<a class="skip" href="#inicio">Pular para o conteúdo</a>
${partial("defs.html")}
${X.mostrar_intro === false ? "" : `<div class="intro" id="intro" aria-hidden="true">
  ${logo(B.simbolo, "intro__logo", "")}
  <svg class="intro__ecg" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 30h90l10-18 12 36 12-44 10 26h40l8-10 8 10h110"/></svg>
</div>`}
${X.mostrar_linhas_circuito === false ? "" : partial("traces.html")}

<!-- HEADER -->
<header class="header" id="topo">
  <div class="wrap header__bar">
    ${brandLink}
      ${logo(B.logo_horizontal, "", "")}
    </a>
    <nav class="nav" aria-label="Principal">
${navBar}
    </nav>
    ${topBtn?.texto ? `<a class="btn btn--sm hide-xs" ${href(topBtn.acao, topBtn.url)}>${ico(topBtn.icone)}${esc(topBtn.texto)}</a>` : ""}
    <button class="burger" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="drawer">
      <svg class="m" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M9 18h12"/></svg>
      <svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
    </button>
  </div>
</header>
<div class="drawer" id="drawer">
  <nav aria-label="Menu">
${drawer}
  </nav>
  ${topBtn?.texto ? `<a class="btn btn--block" ${href(topBtn.acao, topBtn.url)}>${ico(topBtn.icone)}${esc(topBtn.texto)}</a>` : ""}
</div>

<main id="inicio">

${main}

</main>

${footer}

${X.mostrar_botao_whatsapp_flutuante === false ? "" : `<a class="fab" href="${esc(wa("geral"))}" target="_blank" rel="noopener noreferrer" aria-label="Chamar a ${esc(B.nome)} no WhatsApp">${ico("i-chat")}</a>`}

<script src="assets/script.js" defer></script>
</body>
</html>
`;
  writeFileSync(join(OUT, "index.html"), html);
  return html;
}
