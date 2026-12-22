const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* Close the phone menu after choosing a section on the same page. */
function initMenu() {
    const nav = document.querySelector('.site-nav');
    nav.addEventListener('click', (event) => {
        if (event.target.closest('a') && nav.matches(':popover-open')) nav.hidePopover();
    });
}

/* The film starts from here rather than with the autoplay attribute, so it is
   never downloaded by people who prefer reduced motion or are saving data. */
function initHeroFilm() {
    const film = document.querySelector('.hero-film');
    const toggle = document.querySelector('.film-toggle');
    if (!film) return;

    let wanted = !reducedMotion.matches && !navigator.connection?.saveData;
    const play = () => film.play().catch(() => {});

    film.addEventListener('play', () => { toggle.textContent = 'Pause animation'; });
    film.addEventListener('pause', () => { toggle.textContent = 'Play animation'; });
    toggle.addEventListener('click', () => {
        wanted = film.paused;
        film.closest('.hero').classList.toggle('is-paused', !wanted);
        if (wanted) play();
        else film.pause();
    });
    toggle.hidden = false;

    new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) film.pause();
        else if (wanted) play();
    }).observe(film);
}

/* Pulls the red and blue light of the name away from the green: apart on
   load, then following the pointer and the scroll position. At rest a thin
   coloured edge remains. */
function initName() {
    const name = document.querySelector('.name');
    if (!name || reducedMotion.matches) return;

    const hero = name.closest('.hero');
    const reach = () => parseFloat(getComputedStyle(name).fontSize) * 0.09;
    const current = {x: reach() * 3, y: reach() * 0.6};
    const rest = {x: 0.22, y: 0.08};
    const pointer = {...rest};
    let frame = 0;
    let last = 0;

    const step = (now) => {
        const ease = 1 - Math.exp(-Math.min(now - last, 50) / 180);
        last = now;
        const scrolled = Math.min(window.scrollY / hero.offsetHeight, 1);
        const target = {x: (pointer.x + scrolled * 2) * reach(), y: pointer.y * reach()};
        current.x += (target.x - current.x) * ease;
        current.y += (target.y - current.y) * ease;

        const settled = Math.hypot(target.x - current.x, target.y - current.y) < 0.1;
        if (settled) Object.assign(current, target);
        name.style.setProperty('--split-x', current.x.toFixed(2));
        name.style.setProperty('--split-y', current.y.toFixed(2));
        frame = settled ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
        if (frame) return;
        last = performance.now();
        frame = requestAnimationFrame(step);
    };

    hero.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
        pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
        wake();
    });
    hero.addEventListener('pointerleave', () => {
        Object.assign(pointer, rest);
        wake();
    });
    window.addEventListener('scroll', () => {
        if (window.scrollY <= hero.offsetHeight) wake();
    }, {passive: true});

    document.fonts.ready.then(wake);
}

/* Swaps the word after "I'm a" by glitching one out and the next one in. The
   effect itself is the .is-out and .is-arriving animations in master.css. */
function initRole() {
    const role = document.querySelector('.glitch');
    if (!role || reducedMotion.matches) return;

    const words = JSON.parse(role.dataset.words);
    let index = 0;

    const leave = () => {
        if (role.closest('.is-paused')) setTimeout(leave, 500);
        else role.classList.add('is-out');
    };
    role.addEventListener('animationend', (event) => {
        if (event.pseudoElement) return;
        if (role.classList.contains('is-out')) {
            index = (index + 1) % words.length;
            role.textContent = words[index];
            role.dataset.text = words[index];
            role.classList.remove('is-out');
            /* Both ways use the same keyframes, which restart only after a reflow */
            void role.offsetWidth;
            role.classList.add('is-arriving');
        } else {
            role.classList.remove('is-arriving');
            setTimeout(leave, 2600);
        }
    });
    setTimeout(leave, 3000);
}

/* Builds an editing timeline from the dates on each job. Its playhead moves
   back through time as the jobs are read. Dates are counted in months. */
function initTimeline() {
    const list = document.querySelector('.jobs');
    if (!list) return;

    const today = new Date();
    const thisMonth = today.getFullYear() * 12 + today.getMonth() + 1;
    const toMonth = (value) => {
        const [year, month] = value.split('-').map(Number);
        return year * 12 + month - 1;
    };
    const create = (tag, className, text = '') => {
        const node = document.createElement(tag);
        node.className = className;
        node.textContent = text;
        return node;
    };

    const jobs = [...list.querySelectorAll('.job')].map((element) => ({
        element,
        company: element.querySelector('.job-company img')?.alt || element.querySelector('.job-company').textContent,
        start: toMonth(element.dataset.start),
        dates: element.querySelector('.job-role + p').textContent,
        end: element.dataset.end ? toMonth(element.dataset.end) + 1 : null,
    }));
    /* A current or upcoming job is drawn at least four months long, so that its
       clip is visible, but the playhead goes no further than the present. */
    jobs.forEach((job) => {
        job.readTo = job.end ?? Math.max(thisMonth, job.start + 1);
        job.end ??= Math.max(thisMonth, job.start + 4);
    });
    const last = Math.max(...jobs.map((job) => job.end));
    const first = Math.min(...jobs.map((job) => job.start));
    const percent = (month) => (month - first) / (last - first) * 100;

    const bar = create('nav', 'timeline on-pine');
    bar.setAttribute('aria-label', 'Jobs by date');
    const wrap = create('div', 'wrap');
    const now = create('div', 'timeline-now');
    now.setAttribute('aria-hidden', 'true');
    const company = create('span', '');
    const date = create('span', '');
    now.append(company, date);

    const tracks = create('div', 'timeline-tracks');
    for (let year = Math.ceil(first / 12); year * 12 < last; year++) {
        const mark = create('span', 'timeline-year', String(year));
        mark.style.left = `${percent(year * 12)}%`;
        mark.classList.toggle('is-edge', percent(year * 12) > 90);
        mark.setAttribute('aria-hidden', 'true');
        tracks.append(mark);
    }

    /* data-track="2" marks a job held alongside others, like an overlapping clip */
    const rows = [create('div', 'timeline-track'), create('div', 'timeline-track')];
    tracks.append(...rows);
    jobs.forEach((job) => {
        job.clip = create('a', 'timeline-clip');
        job.clip.href = `#${job.element.id}`;
        job.clip.setAttribute('aria-label', `${job.company}, ${job.dates}`);
        job.clip.append(create('span', '', job.company));
        /* The newest clip hangs from the right, so its minimum width stays on screen */
        if (job.end === last) job.clip.style.right = '0';
        else job.clip.style.left = `${percent(job.start)}%`;
        job.clip.style.width = `calc(${percent(job.end) - percent(job.start)}% - 2px)`;
        job.clip.classList.toggle('is-short', job.end - job.start < 6 && job.end < last);
        rows[(job.element.dataset.track || 1) - 1].append(job.clip);
    });

    const playhead = create('div', 'timeline-playhead');
    tracks.append(playhead);
    wrap.append(now, tracks);
    bar.append(wrap);
    list.before(bar);

    const format = new Intl.DateTimeFormat('en-GB', {month: 'long', year: 'numeric'});
    let queued = false;

    const update = () => {
        queued = false;
        const line = Math.max(bar.getBoundingClientRect().bottom, 0) + window.innerHeight * 0.2;
        const job = jobs.findLast(({element}) => element.getBoundingClientRect().top <= line) || jobs[0];
        const box = job.element.getBoundingClientRect();
        const progress = Math.min(Math.max((line - box.top) / box.height, 0), 1);
        const month = job.readTo - progress * (job.readTo - job.start);
        const shown = Math.min(Math.max(Math.floor(month), job.start), job.readTo - 1);

        playhead.style.left = `${percent(month)}%`;
        company.textContent = job.company;
        date.textContent = format.format(new Date(Math.floor(shown / 12), shown % 12));
        jobs.forEach(({clip}) => {
            if (clip === job.clip) clip.setAttribute('aria-current', 'true');
            else clip.removeAttribute('aria-current');
        });
    };
    const queue = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);
    };
    window.addEventListener('scroll', queue, {passive: true});
    window.addEventListener('resize', queue);
    update();
}

/* Animates each piece of content in as it scrolls into view and out as it
   leaves, at either end of the screen. The hidden states in master.css apply only under .animate, so without
   this script, or with reduced motion, everything is simply visible. */
function initEntrances() {
    if (reducedMotion.matches) return;

    const pieces = document.querySelectorAll([
        '.about-photo figcaption', '.about-text > :not(ul, .section-title)', '.about-text li',
        '.job > header > *', '.job > .prose > *',
        '.showcase-link > :not(img)', '.showcase-text > *',
        '.skills-intro', '.skill-group h3', '.skill-list li',
        '.footer-links li', '.copyright',
    ].join());
    pieces.forEach((piece) => piece.classList.add('piece'));
    document.querySelectorAll('.timeline-clip').forEach((clip, index) => clip.style.setProperty('--order', index));
    document.documentElement.classList.add('animate');

    const update = (entries) => {
        let order = 0;
        entries.forEach(({isIntersecting, boundingClientRect, rootBounds, target}) => {
            target.classList.toggle('is-in', isIntersecting);
            if (!isIntersecting) {
                /* Leave, and later return, in the direction of the scroll */
                target.classList.toggle('is-above', boundingClientRect.top < rootBounds.top);
            }
            if (target.classList.contains('piece')) {
                /* Pieces that arrive together follow one another; all leave at once */
                target.style.setProperty('--order', isIntersecting ? Math.min(order++, 20) : 0);
            }
        });
    };

    /* Pieces come and go slightly inside the screen edges, so that both can be
       seen. Jobs leave below the sticky timeline instead of behind it, and the
       footer, which cannot scroll any higher, arrives right at the bottom edge. */
    let observers = [];
    const observe = () => {
        observers.forEach((observer) => observer.disconnect());
        const timeline = document.querySelector('.timeline');
        const zones = [
            ['.timeline', '0px 0px -12% 0px'],
            ['.job .piece', `-${timeline ? timeline.offsetHeight + 16 : 0}px 0px -12% 0px`],
            ['.site-footer :is(.enter, .section-title, .piece)', '-6% 0px 0px 0px'],
            ['main :is(.enter, .section-title, .piece):not(.job .piece)', '-6% 0px -12% 0px'],
        ];
        observers = zones.map(([selector, rootMargin]) => {
            const observer = new IntersectionObserver(update, {rootMargin});
            document.querySelectorAll(selector).forEach((node) => observer.observe(node));
            return observer;
        });
    };
    observe();

    let resizing = 0;
    window.addEventListener('resize', () => {
        clearTimeout(resizing);
        resizing = setTimeout(observe, 200);
    });
}

/* Silent clips with controls: play only while on screen. */
function initClips() {
    if (reducedMotion.matches || navigator.connection?.saveData) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(({isIntersecting, target}) => {
            if (isIntersecting) target.play().catch(() => {});
            else target.pause();
        });
    }, {threshold: 0.4});
    document.querySelectorAll('.play-in-view').forEach((video) => observer.observe(video));
}

/* YouTube's player loads only when asked for. Until then it is a plain link. */
function initYouTube() {
    document.querySelectorAll('.youtube').forEach((link) => {
        link.addEventListener('click', (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            const player = document.createElement('iframe');
            player.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1`;
            player.title = link.dataset.title;
            player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            player.referrerPolicy = 'strict-origin-when-cross-origin';
            link.replaceWith(player);
            player.focus();
        });
    });
}

document.querySelectorAll('.year').forEach((node) => {
    node.textContent = String(new Date().getFullYear());
});
initMenu();
initHeroFilm();
initName();
initRole();
initTimeline();
initEntrances();
initClips();
initYouTube();
