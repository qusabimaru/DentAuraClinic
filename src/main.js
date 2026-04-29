const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("load", () => {
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  if (location.hash && location.hash !== "#top") history.replaceState(null, "", "#top");
});

const setYear = () => {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
};

const toast = (() => {
  const el = document.querySelector(".toast");
  let t;
  const show = (title, note) => {
    if (!el) return;
    window.clearTimeout(t);
    el.innerHTML = `
      <div class="toast-inner">
        <div>
          <b>${title}</b>
          ${note ? `<div><small>${note}</small></div>` : ""}
        </div>
        <div aria-hidden="true">↗</div>
      </div>
    `;
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add("show"));
    t = window.setTimeout(() => {
      el.classList.remove("show");
      window.setTimeout(() => {
        el.hidden = true;
      }, 500);
    }, 3600);
  };
  return { show };
})();

const initReveal = () => {
  const els = $$("[data-reveal]");
  if (!els.length) return;

  if (prefersReducedMotion) {
    for (const el of els) el.classList.add("in-view");
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("in-view");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
  );

  for (const el of els) io.observe(el);
};

const initActiveNav = () => {
  const navLinks = $$(".nav-link");
  if (!navLinks.length) return;

  const map = new Map();
  for (const a of navLinks) {
    const id = a.getAttribute("href")?.slice(1);
    if (!id) continue;
    const section = document.getElementById(id);
    if (section) map.set(section, a);
  }
  const sections = Array.from(map.keys());
  if (!sections.length) return;

  const setActive = (id) => {
    for (const a of navLinks) a.classList.toggle("active", a.getAttribute("href") === `#${id}`);
  };

  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0))[0];
      if (!visible?.target?.id) return;
      setActive(visible.target.id);
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: [0.12, 0.2, 0.3] },
  );

  for (const s of sections) io.observe(s);
  setActive(sections[0]?.id);
};

const initMobileMenu = () => {
  const burger = $(".burger");
  const overlay = $(".menu-overlay");
  const closeBtn = $(".menu-close");
  if (!burger || !overlay || !closeBtn) return;

  const open = () => {
    overlay.hidden = false;
    overlay.classList.add("open");
    burger.setAttribute("aria-expanded", "true");
    document.documentElement.style.overflow = "hidden";
    const first = $(".menu-link", overlay);
    if (first) first.focus({ preventScroll: true });
  };

  const close = () => {
    overlay.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = "";
    window.setTimeout(() => {
      overlay.hidden = true;
    }, prefersReducedMotion ? 0 : 220);
    burger.focus({ preventScroll: true });
  };

  burger.addEventListener("click", () => {
    const expanded = burger.getAttribute("aria-expanded") === "true";
    if (expanded) close();
    else open();
  });

  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  for (const link of $$(".menu-link", overlay)) link.addEventListener("click", close);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") close();
  });
};

const initAccordion = () => {
  const root = $("[data-accordion]");
  if (!root) return;

  const items = $$(".faq-item", root);
  const tokens = new WeakMap();

  const nextToken = (item) => {
    const t = (tokens.get(item) || 0) + 1;
    tokens.set(item, t);
    return t;
  };

  const setOpen = (item, open) => {
    const btn = $(".faq-q", item);
    const panel = $(".faq-a", item);
    if (!btn || !panel) return;

    item.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");

    if (prefersReducedMotion) {
      panel.hidden = !open;
      panel.style.maxHeight = "";
      panel.style.transition = "";
      return;
    }

    if (open) {
      const token = nextToken(item);
      panel.hidden = false;
      panel.style.transition = "";
      panel.style.maxHeight = "0px";

      requestAnimationFrame(() => {
        if (tokens.get(item) !== token) return;
        const target = panel.scrollHeight;
        panel.style.transition = "max-height 900ms cubic-bezier(.32,.72,0,1)";
        panel.style.maxHeight = `${target}px`;
      });

      window.setTimeout(() => {
        if (tokens.get(item) !== token) return;
        if (!item.classList.contains("open")) return;
        panel.style.transition = "";
        panel.style.maxHeight = "none";
      }, 940);
      return;
    }

    if (panel.hidden) return;

    const token = nextToken(item);

    panel.style.transition = "";
    panel.style.maxHeight = `${panel.scrollHeight}px`;

    requestAnimationFrame(() => {
      if (tokens.get(item) !== token) return;
      panel.style.transition = "max-height 900ms cubic-bezier(.32,.72,0,1)";
      panel.style.maxHeight = "0px";
    });

    window.setTimeout(() => {
      if (tokens.get(item) !== token) return;
      if (item.classList.contains("open")) return;
      panel.hidden = true;
      panel.style.maxHeight = "";
      panel.style.transition = "";
    }, 940);
  };

  for (const item of items) {
    const btn = $(".faq-q", item);
    if (!btn) continue;
    btn.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      for (const it of items) if (it !== item && it.classList.contains("open")) setOpen(it, false);
      setOpen(item, !isOpen);
    });
  }
};

const initMagnetic = () => {
  if (prefersReducedMotion) return;
  const targets = $$("[data-magnetic]");
  for (const el of targets) {
    let raf = 0;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      const dx = Math.max(-10, Math.min(10, x / 12));
      const dy = Math.max(-8, Math.min(8, y / 14));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
    };
    const reset = () => {
      cancelAnimationFrame(raf);
      el.style.transform = "";
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointerdown", reset);
  }
};

const initBookingForm = () => {
  const form = $("[data-booking-form]");
  if (!form) return;

  const phone = $("#phone", form);
  if (phone) {
    phone.addEventListener("input", () => {
      const digits = String(phone.value).replace(/\D/g, "").slice(0, 11);
      const d = digits.startsWith("8") ? `7${digits.slice(1)}` : digits;
      const dd = d.startsWith("7") ? d.slice(1) : d;
      const p1 = dd.slice(0, 3);
      const p2 = dd.slice(3, 6);
      const p3 = dd.slice(6, 8);
      const p4 = dd.slice(8, 10);
      let out = "+7";
      if (p1) out += ` (${p1}`;
      if (p1.length === 3) out += ")";
      if (p2) out += ` ${p2}`;
      if (p3) out += `-${p3}`;
      if (p4) out += `-${p4}`;
      phone.value = out;
    });
  }

  const fields = ["name", "phone", "service"];

  const setError = (name, message) => {
    const input = $(`[name="${name}"]`, form);
    const err = $(`[data-error-for="${name}"]`, form);
    if (input) input.classList.toggle("invalid", Boolean(message));
    if (err) err.textContent = message || "";
  };

  const validate = () => {
    let ok = true;

    const name = String(form.name?.value || "").trim();
    if (name.length < 2) {
      setError("name", "Введите имя (минимум 2 символа).");
      ok = false;
    } else setError("name", "");

    const phoneValue = String(form.phone?.value || "");
    const digits = phoneValue.replace(/\D/g, "");
    if (digits.length < 11) {
      setError("phone", "Введите корректный номер телефона.");
      ok = false;
    } else setError("phone", "");

    const service = String(form.service?.value || "");
    if (!service) {
      setError("service", "Выберите услугу.");
      ok = false;
    } else setError("service", "");

    return ok;
  };

  for (const n of fields) {
    const input = $(`[name="${n}"]`, form);
    if (!input) continue;
    input.addEventListener("blur", validate);
    input.addEventListener("input", () => setError(n, ""));
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.show("Проверьте форму", "Пожалуйста, заполните обязательные поля.");
      return;
    }

    const submitBtn = $("button[type='submit']", form);
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = ".85";
    }

    const payload = {
      name: String(form.name.value).trim(),
      phone: String(form.phone.value).trim(),
      service: String(form.service.value).trim(),
      comment: String(form.comment?.value || "").trim(),
    };

    window.setTimeout(() => {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.style.opacity = "";
      }
      form.reset();
      for (const n of fields) setError(n, "");
      toast.show("Заявка отправлена", `Мы свяжемся с вами в ближайшее время. (${payload.service})`);
    }, prefersReducedMotion ? 0 : 650);
  });
};

const initBrandToTop = () => {
  const brand = $(".brand");
  if (!brand) return;

  brand.addEventListener("click", (e) => {
    const href = brand.getAttribute("href") || "";
    if (!href.startsWith("#")) return;
    e.preventDefault();

    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });

    const overlay = $(".menu-overlay");
    const burger = $(".burger");
    if (overlay && burger && burger.getAttribute("aria-expanded") === "true") {
      overlay.classList.remove("open");
      overlay.hidden = true;
      burger.setAttribute("aria-expanded", "false");
      document.documentElement.style.overflow = "";
    }

    if (location.hash !== "#top") history.replaceState(null, "", "#top");
  });
};

setYear();
initReveal();
initActiveNav();
initMobileMenu();
initAccordion();
initMagnetic();
initBookingForm();
initBrandToTop();
