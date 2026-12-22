'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Hamburger menu */
function initMenu() {
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('site-menu');

    const setOpen = (open) => {
        menu.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
    };
    const isOpen = () => menu.classList.contains('is-open');

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    menu.addEventListener('click', (e) => e.target.closest('a') && setOpen(false));
    document.addEventListener('click', (e) => {
        if (isOpen() && !e.target.closest('.site-nav')) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen()) {
            setOpen(false);
            toggle.focus();
        }
    });
}

/* Marks the section being read in the menu (home page only) */
function initScrollSpy() {
    const entries = [...document.querySelectorAll('.site-menu a[href^="#"]')]
        .map((link) => ({link, section: document.querySelector(link.hash)}))
        .filter(({section}) => section);
    if (entries.length < 2) return;

    let queued = false;
    const update = () => {
        queued = false;
        const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        const passed = entries.filter(({section}) => section.getBoundingClientRect().top <= window.innerHeight * 0.4);
        const current = atBottom ? entries[entries.length - 1] : passed[passed.length - 1] || entries[0];
        entries.forEach((entry) => {
            if (entry === current) entry.link.setAttribute('aria-current', 'true');
            else entry.link.removeAttribute('aria-current');
        });
    };
    window.addEventListener('scroll', () => {
        if (!queued) {
            queued = true;
            requestAnimationFrame(update);
        }
    }, {passive: true});
    update();
}

/* Types and deletes each word in the hero */
function initTypewriter() {
    const el = document.querySelector('.typewriter');
    if (!el || reducedMotion) return;

    const words = JSON.parse(el.dataset.words);
    let word = 0;
    let length = 0;
    let deleting = false;

    const tick = () => {
        length += deleting ? -1 : 1;
        el.textContent = words[word].slice(0, length);

        let delay = deleting ? 25 : 50;
        if (!deleting && length === words[word].length) {
            deleting = true;
            delay = 3000;
        } else if (deleting && length === 0) {
            deleting = false;
            word = (word + 1) % words.length;
            delay = 400;
        }
        setTimeout(tick, delay);
    };
    tick();
}

/* Videos only download and play while they are on screen */
function initVideos() {
    const hero = document.querySelector('.hero-video');
    const videos = [hero, ...document.querySelectorAll('.play-in-view')].filter(Boolean);

    if (reducedMotion) {
        hero.removeAttribute('autoplay');
        hero.pause();
        videos.slice(1).forEach((video) => { video.controls = true; });
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(({isIntersecting, target}) => {
            if (isIntersecting) target.play().catch(() => { target.controls = target !== hero; });
            else target.pause();
        });
    }, {threshold: 0.1});
    videos.forEach((video) => observer.observe(video));
}

/* Experience: beside-the-list details on desktop (one always open),
   independent accordion rows below that. The breakpoint matches master.css. */
function initJobs() {
    const jobs = [...document.querySelectorAll('.job')];
    const wide = window.matchMedia('(min-width: 1080px)');

    const setOpen = (job, open) => {
        job.classList.toggle('is-open', open);
        job.querySelector('button').setAttribute('aria-expanded', String(open));
    };
    const openOnly = (chosen) => jobs.forEach((job) => setOpen(job, job === chosen));

    jobs.forEach((job) => {
        job.querySelector('button').addEventListener('click', () => {
            if (wide.matches) openOnly(job);
            else setOpen(job, !job.classList.contains('is-open'));
        });
    });
    wide.addEventListener('change', () => {
        if (wide.matches && jobs.length) openOnly(jobs.find((job) => job.classList.contains('is-open')) || jobs[0]);
    });
}

document.getElementById('year').textContent = String(new Date().getFullYear());
initMenu();
initScrollSpy();
initTypewriter();
initVideos();
initJobs();
