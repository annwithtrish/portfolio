// Loads data.json and builds the page. Edit data.json to change content.

(function () {
  "use strict";

  // h("div", { class: "x" }, child, "text", ...)
  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "text") node.textContent = value;
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat()) {
      if (child === undefined || child === null || child === false) continue;
      node.append(child.nodeType ? child : document.createTextNode(child));
    }
    return node;
  }

  const $ = (selector) => document.querySelector(selector);

  function head(id, section) {
    return h("div", { class: "section-head" },
      h("h2", { id: id + "-title", text: section.label }),
      section.intro ? h("p", { text: section.intro }) : null
    );
  }

  /* ---------- About ---------- */

  // Angular placeholder portrait, shown until profile.photo is set
  const PERSON = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="22" y="12" width="20" height="22"/><polygon points="8,64 12,46 24,38 40,38 52,46 56,64"/></svg>';

  function avatar(p) {
    if (p.photo) return h("div", { class: "avatar" }, h("img", { src: p.photo, alt: p.name }));
    const box = h("div", { class: "avatar", "aria-hidden": "true" });
    box.innerHTML = PERSON; // constant markup, no user data
    return box;
  }

  function renderAbout(data) {
    const p = data.profile;

    const left = h("div", {},
      avatar(p),
      h("h1", { id: "about-title", text: p.name }),
      h("p", { class: "role", text: p.title }),
      h("p", { class: "tagline", text: p.tagline }),
      h("div", { class: "actions" },
        h("a", { class: "button primary", href: "#projects", text: "View projects" }),
        h("a", { class: "button", href: "#contact", text: "Contact me" })
      )
    );

    const right = h("div", {},
      h("div", { class: "about-text" }, p.about.map((text) => h("p", { text }))),
      h("dl", { class: "facts" }, p.facts.map((f) =>
        h("div", {}, h("dt", { text: f.label }), h("dd", { text: f.value }))
      )),
      data.beyond && data.beyond.items.length
        ? h("div", { class: "beyond" },
            h("h3", { text: data.beyond.title }),
            h("ul", {}, data.beyond.items.map((i) =>
              h("li", {}, h("span", { text: i.role }), h("span", { text: i.detail }))
            ))
          )
        : null
    );

    $("#about-content").replaceChildren(h("div", { class: "about-grid" }, left, right));
  }

  /* ---------- Projects: experience and skills together ---------- */

  function renderProjects(data) {
    const list = data.projects.slice(0, 5); // five projects at most

    // Skills come from the projects themselves, most used first
    const counts = new Map();
    for (const project of list) {
      for (const skill of project.stack || []) counts.set(skill, (counts.get(skill) || 0) + 1);
    }
    const skills = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    let active = null; // null means all
    const filterList = h("ul", {});
    const sheet = h("div", { class: "sheet" });

    function sdgTile(n) {
      const name = (data.sdgs || {})[n];
      const label = "SDG " + n + (name ? ": " + name : "");
      return h("span", { class: "sdg", title: label, role: "img", "aria-label": label },
        h("small", { text: "SDG" }),
        h("strong", { text: String(n) })
      );
    }

    function row(project) {
      return h("article", { class: "row" },
        h("div", { class: "sdg-col" }, (project.sdg || []).map(sdgTile)),
        h("div", {},
          h("h3", { text: project.title }),
          project.subtitle ? h("p", { class: "sub", text: project.subtitle }) : null
        ),
        h("div", {},
          h("p", { class: "desc", text: project.description }),
          h("div", { class: "meta" },
            h("ul", { class: "tags" }, (project.stack || []).map((s) => h("li", { text: s }))),
            project.link ? h("a", { href: project.link.url, target: "_blank", rel: "noopener", text: project.link.label }) : null
          )
        )
      );
    }

    function draw() {
      const shown = list.filter((p) => !active || (p.stack || []).includes(active));
      sheet.replaceChildren(...shown.map(row));
      for (const button of filterList.querySelectorAll("button")) {
        const value = button.dataset.value || null;
        button.setAttribute("aria-pressed", String(value === active));
      }
    }

    function chip(label, value, count) {
      const button = h("button", { type: "button", "data-value": value || "" },
        h("span", { text: label }),
        h("span", { class: "count", text: String(count) })
      );
      button.addEventListener("click", () => { active = value; draw(); });
      return h("li", {}, button);
    }

    filterList.append(chip("All", null, list.length));
    for (const [skill, count] of skills) filterList.append(chip(skill, skill, count));

    $("#projects-content").replaceChildren(
      head("projects", data.sections.projects),
      h("div", { class: "work-grid" },
        h("div", { class: "skill-filter" }, h("h3", { text: "Skills" }), filterList),
        sheet
      )
    );
    draw();
  }

  /* ---------- Education ---------- */

  function renderEducation(data) {
    $("#education-content").replaceChildren(
      head("education", data.sections.education),
      h("ul", { class: "edu-list" }, data.education.map((e) =>
        h("li", {},
          h("p", { class: "period", text: e.period }),
          h("div", {},
            h("h3", { text: e.degree }),
            h("p", { text: e.school }),
            e.details ? h("p", { class: "muted small", text: e.details }) : null
          )
        )
      ))
    );
  }

  /* ---------- Contact ---------- */

  function renderContact(data) {
    $("#contact-content").replaceChildren(
      head("contact", data.sections.contact),
      h("ul", { class: "contact-list" }, data.contacts.map((c) => {
        const external = c.url && c.url.startsWith("http");
        return h("li", {},
          h("span", { class: "label", text: c.label }),
          c.url
            ? h("a", { href: c.url, target: external ? "_blank" : null, rel: external ? "noopener" : null, text: c.value })
            : h("span", { class: "plain", text: c.value })
        );
      }))
    );

    $("#footer").replaceChildren(
      h("span", { text: "\u00A9 " + new Date().getFullYear() + " " + data.profile.name })
    );
  }

  /* ---------- Navbar ---------- */

  function renderNav(data) {
    document.title = data.site.title;
    $("#brand").replaceChildren(
      h("span", { class: "full", text: data.profile.name }),
      h("span", { class: "short", "aria-hidden": "true", text: data.profile.initials || data.profile.name.slice(0, 2) })
    );
    $("#brand").setAttribute("aria-label", data.profile.name);

    const nav = $("#nav");
    for (const [id, section] of Object.entries(data.sections)) {
      nav.append(h("a", { href: "#" + id, "data-section": id, text: section.label }));
    }
  }

  /* ---------- Scrollspy ----------
     The active section is the last one whose top has passed a reading line
     (30% down the visible area, below the navbar). Three details keep it honest:
     - at the very bottom of the page the last section wins, even if it is short
     - a nav click marks its target at once and pauses the spy until the smooth
       scroll ends, so tabs do not flicker through the sections in between
     - the URL hash follows the active section without adding history entries */

  function scrollspy() {
    const bar = $(".app-bar");
    const sections = [...document.querySelectorAll("main section")];
    const links = [...document.querySelectorAll("#nav a")];
    let active = null;
    let paused = false;
    let pauseTimer = 0;
    let queued = false;

    function setActive(id) {
      if (id === active) return;
      active = id;
      for (const a of links) a.setAttribute("aria-current", String(a.dataset.section === id));
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    }

    function findCurrent() {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) return sections[sections.length - 1].id;

      const line = bar.offsetHeight + window.innerHeight * 0.3;
      let id = sections[0].id;
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= line) id = s.id;
      }
      return id;
    }

    function update() {
      queued = false;
      if (!paused) setActive(findCurrent());
    }

    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }

    function release() {
      paused = false;
      clearTimeout(pauseTimer);
      update();
    }

    for (const a of links) {
      a.addEventListener("click", () => {
        paused = true;
        setActive(a.dataset.section);
        clearTimeout(pauseTimer);
        pauseTimer = setTimeout(release, 1000); // fallback where scrollend is missing
        window.addEventListener("scrollend", release, { once: true });
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ---------- Start ---------- */

  function showError(error) {
    console.error(error);
    $("#main").replaceChildren(
      h("div", { class: "load-error" },
        h("h2", { text: "The portfolio data did not load" }),
        h("p", {}, "The page could not read ", h("code", { text: "data.json" }), ". Browsers block this when the file is opened directly."),
        h("p", {}, "Run a local server in this folder, for example ", h("code", { text: "php -S localhost:8000" }), ", then open ", h("code", { text: "http://localhost:8000" }), ".")
      )
    );
  }

  fetch("data.json")
    .then((response) => {
      if (!response.ok) throw new Error("data.json returned " + response.status);
      return response.json();
    })
    .then((data) => {
      renderAbout(data);
      renderProjects(data);
      renderEducation(data);
      renderContact(data);
      renderNav(data);
      scrollspy();
    })
    .catch(showError);
})();