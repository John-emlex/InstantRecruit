// ── INSTANT RECRUIT · Main Application Logic ──────────────────────────────
(function () {
  'use strict';

  /* ───────────────────────────────────────────────
   *  HELPERS
   * ─────────────────────────────────────────────── */
  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return [...(ctx || document).querySelectorAll(sel)]; }

  /* ───────────────────────────────────────────────
   *  RENDER A SINGLE JOB CARD
   * ─────────────────────────────────────────────── */
  function buildJobCard(job) {
    const hotBadge   = job.isHot  ? '<span class="badge-new">HOT</span>' : '';
    const newBadge   = job.isNew  ? '<span class="badge-new">NEW</span>' : '';
    const tagHot     = job.category.includes('popular') ? '<span class="tag tag-hot">🔥 Popular</span>' : '';
    const tagBank    = job.category.includes('bank')    ? '<span class="tag tag-hot">🏦 Bank</span>'    : '';
    const tagGrad    = job.type === 'Graduate'          ? ''                                              : `<span class="tag tag-date">${job.date}</span>`;

    const div = document.createElement('div');
    div.className = 'job-card';
    div.dataset.id = job.id;
    div.dataset.slug = job.slug;
    div.dataset.category = job.category.join(' ');
    div.dataset.search = `${job.title} ${job.company} ${job.location} ${job.type}`.toLowerCase();

    div.innerHTML = `
      <div class="company-logo" style="background:${job.logoColor}">${job.companyShort}</div>
      <div class="job-info">
        <div class="job-title">${job.title}${hotBadge}${newBadge}</div>
        <div class="job-company">${job.company} · ${job.location}</div>
        <div class="job-tags">
          <span class="tag tag-type">${job.type}</span>
          <span class="tag tag-loc">${job.locationShort}</span>
          ${tagGrad}${tagHot}${tagBank}
        </div>
      </div>
      <div class="job-aside">
        <button class="btn-apply" data-url="${job.applyUrl}" data-job-id="${job.id}">Apply Now</button>
        <div class="job-deadline">Deadline: ${job.deadline}</div>
      </div>
    `;

    // Card click → job detail page (exclude apply button)
    div.addEventListener('click', function (e) {
      if (e.target.closest('.btn-apply')) return;
      window.location.href = `job.html?id=${job.id}`;
    });
    div.style.cursor = 'pointer';

    // Apply button → open in new tab
    div.querySelector('.btn-apply').addEventListener('click', function (e) {
      e.stopPropagation();
      const url = this.dataset.url;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    });

    return div;
  }

  /* ───────────────────────────────────────────────
   *  RENDER JOB LISTS
   * ─────────────────────────────────────────────── */
  function renderJobs(jobsToRender, container) {
    container.innerHTML = '';
    if (!jobsToRender.length) {
      container.innerHTML = `
        <div class="no-results">
          <span>😔</span>
          <p>No jobs found matching your search.</p>
          <small>Try different keywords or browse all categories.</small>
        </div>`;
      return;
    }
    jobsToRender.forEach((job, i) => {
      const card = buildJobCard(job);
      card.style.animationDelay = `${i * 0.05}s`;
      container.appendChild(card);
    });
  }

  /* ───────────────────────────────────────────────
   *  INIT JOB LISTINGS (index.html only)
   * ─────────────────────────────────────────────── */
  function initListings() {
    const ongoingContainer  = qs('#ongoing-jobs');
    const graduateContainer = qs('#graduate-jobs');
    if (!ongoingContainer) return; // not on listing page

    const ongoingJobs  = JOBS.filter(j => j.type !== 'Graduate');
    const graduateJobs = JOBS.filter(j => j.type === 'Graduate');

    renderJobs(ongoingJobs, ongoingContainer);
    renderJobs(graduateJobs, graduateContainer);

    // ── SEARCH ────────────────────────────────────
    const searchInput  = qs('.search-bar input');
    const searchBtn    = qs('.search-bar button');
    let   activeFilter = 'all';

    function applySearch() {
      const query = (searchInput ? searchInput.value.trim().toLowerCase() : '');
      const filtered = JOBS.filter(job => {
        const matchesQuery    = !query || job.dataset ? true :
          `${job.title} ${job.company} ${job.location} ${job.type}`.toLowerCase().includes(query);
        return matchesQuery;
      });
      // Re-filter by query properly
      const results = JOBS.filter(job => {
        const text = `${job.title} ${job.company} ${job.location} ${job.type}`.toLowerCase();
        const matchQuery    = !query || text.includes(query);
        const matchCategory = activeFilter === 'all' || job.category.includes(activeFilter);
        return matchQuery && matchCategory;
      });

      // Show all in single container when searching
      if (query) {
        ongoingContainer.parentElement.querySelector('.section-header + div')?.remove?.();
        renderJobs(results, ongoingContainer);
        graduateContainer.innerHTML = '';
      } else {
        renderJobs(JOBS.filter(j => j.type !== 'Graduate' && (activeFilter === 'all' || j.category.includes(activeFilter))), ongoingContainer);
        renderJobs(JOBS.filter(j => j.type === 'Graduate' && (activeFilter === 'all' || j.category.includes(activeFilter))), graduateContainer);
      }
    }

    if (searchInput) {
      searchInput.addEventListener('input', applySearch);
      searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') applySearch(); });
    }
    if (searchBtn) searchBtn.addEventListener('click', applySearch);

    // ── CATEGORY TABS ──────────────────────────────
    const tabMap = {
      'All Jobs':           'all',
      'Popular':            'popular',
      'Remote':             'remote',
      'Bank Jobs':          'bank',
      'Graduate Trainee':   'graduate',
      'Government':         'government',
      'Abroad':             'abroad'
    };

    qsa('.cat-tab').forEach(tab => {
      tab.addEventListener('click', function () {
        qsa('.cat-tab').forEach(t => t.classList.remove('active'));
        this.classList.add('active');
        activeFilter = tabMap[this.textContent.trim()] || 'all';
        if (searchInput) searchInput.value = '';
        applySearch();
      });
    });

    // ── LOAD MORE (simulate) ───────────────────────
    const loadMoreBtn = qs('.btn-load');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', function () {
        this.textContent = 'Loading…';
        setTimeout(() => {
          this.textContent = 'No More Jobs Right Now';
          this.disabled = true;
        }, 1200);
      });
    }
  }

  /* ───────────────────────────────────────────────
   *  JOB DETAIL PAGE (job.html)
   * ─────────────────────────────────────────────── */
  function initJobDetail() {
    const detailRoot = qs('#job-detail-root');
    if (!detailRoot) return;

    const params = new URLSearchParams(window.location.search);
    const id     = parseInt(params.get('id'), 10);
    const job    = JOBS.find(j => j.id === id);

    if (!job) {
      detailRoot.innerHTML = `
        <div class="detail-error">
          <h2>Job Not Found</h2>
          <p>This listing may have expired or been removed.</p>
          <a href="index.html" class="btn-back">← Back to All Jobs</a>
        </div>`;
      return;
    }

    // Set page title
    document.title = `${job.title} | Instant Recruit`;

    // Breadcrumb
    qs('#breadcrumb-job').textContent = job.title;

    const hotBadge = job.isHot ? '<span class="badge-new">HOT</span>' : '';
    const newBadge = job.isNew ? '<span class="badge-new">NEW</span>' : '';

    const responsibilitiesHTML = job.responsibilities
      .map(r => `<li>${r}</li>`).join('');
    const requirementsHTML = job.requirements
      .map(r => `<li>${r}</li>`).join('');

    // Related jobs (same category, exclude current)
    const related = JOBS.filter(j => j.id !== job.id &&
      j.category.some(c => job.category.includes(c))).slice(0, 3);

    const relatedHTML = related.map(r => `
      <div class="related-card" onclick="window.location.href='job.html?id=${r.id}'" style="cursor:pointer">
        <div class="company-logo" style="background:${r.logoColor};width:40px;height:40px;font-size:12px;border-radius:8px;display:flex;align-items:center;justify-content:center;color:white;font-weight:700;flex-shrink:0">${r.companyShort}</div>
        <div>
          <div style="font-size:13px;font-weight:600;color:var(--dark);line-height:1.4;margin-bottom:4px">${r.title}</div>
          <div style="font-size:12px;color:var(--muted)">${r.company} · ${r.locationShort}</div>
        </div>
      </div>
    `).join('');

    detailRoot.innerHTML = `
      <div class="detail-header">
        <div class="detail-logo" style="background:${job.logoColor}">${job.companyShort}</div>
        <div class="detail-meta">
          <h1 class="detail-title">${job.title}${hotBadge}${newBadge}</h1>
          <div class="detail-company">${job.company}</div>
          <div class="detail-tags">
            <span class="tag tag-type">${job.type}</span>
            <span class="tag tag-loc">${job.location}</span>
            <span class="tag tag-date">Posted: ${job.date}</span>
          </div>
        </div>
        <div class="detail-cta">
          <button class="btn-apply-big" onclick="window.open('${job.applyUrl}','_blank','noopener,noreferrer')">Apply Now →</button>
          <div class="detail-deadline">⏰ Deadline: <strong>${job.deadline}</strong></div>
          ${job.salary ? `<div class="detail-salary">💰 ${job.salary}</div>` : ''}
        </div>
      </div>

      <div class="detail-body">
        <div class="detail-main">

          <section class="detail-section">
            <h2>About the Role</h2>
            <p>${job.description}</p>
          </section>

          <section class="detail-section">
            <h2>Key Responsibilities</h2>
            <ul class="detail-list">${responsibilitiesHTML}</ul>
          </section>

          <section class="detail-section">
            <h2>Requirements & Qualifications</h2>
            <ul class="detail-list">${requirementsHTML}</ul>
          </section>

          <div class="detail-apply-block">
            <p>Ready to take the next step in your career?</p>
            <button class="btn-apply-big" onclick="window.open('${job.applyUrl}','_blank','noopener,noreferrer')">Apply on ${job.company}'s Website →</button>
          </div>

        </div>

        <aside class="detail-sidebar">
          <div class="detail-info-card">
            <div class="detail-info-title">Job Overview</div>
            <div class="detail-info-row"><span>📋 Job Type</span><strong>${job.type}</strong></div>
            <div class="detail-info-row"><span>📍 Location</span><strong>${job.location}</strong></div>
            <div class="detail-info-row"><span>📅 Date Posted</span><strong>${job.date}</strong></div>
            <div class="detail-info-row"><span>⏰ Deadline</span><strong>${job.deadline}</strong></div>
            ${job.salary ? `<div class="detail-info-row"><span>💰 Salary</span><strong>${job.salary}</strong></div>` : ''}
            <div class="detail-info-row"><span>🏢 Company</span><strong>${job.company}</strong></div>
          </div>

          ${related.length ? `
          <div class="detail-info-card" style="margin-top:24px">
            <div class="detail-info-title">Related Jobs</div>
            <div style="display:flex;flex-direction:column;gap:14px;margin-top:12px">
              ${relatedHTML}
            </div>
          </div>` : ''}

          <div class="alert-box" style="margin-top:24px">
            <h3>📬 Get Job Alerts</h3>
            <p>Never miss an opportunity. Get jobs delivered to your inbox daily.</p>
            <input type="email" id="alert-email" placeholder="Your email address">
            <button id="alert-btn">Subscribe Free</button>
          </div>
        </aside>
      </div>
    `;

    // Alert subscribe
    qs('#alert-btn').addEventListener('click', function () {
      const email = qs('#alert-email').value.trim();
      if (!email) { alert('Please enter your email address.'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('Please enter a valid email address.'); return; }
      alert('You have successfully subscribed to job alerts!');
      qs('#alert-email').value = '';
    });
  }

  /* ───────────────────────────────────────────────
   *  JOB ALERT SUBSCRIBE (index.html sidebar)
   * ─────────────────────────────────────────────── */
  function initAlertBox() {
    const btn = qs('.alert-box button');
    if (!btn) return;
    btn.addEventListener('click', function () {
      const input = qs('.alert-box input');
      const email = input.value.trim();
      if (!email) { alert('Please enter your email address.'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('Please enter a valid email address.'); return; }
      alert('You have successfully subscribed to job alerts!');
      input.value = '';
    });
  }

  /* ───────────────────────────────────────────────
   *  BOOTSTRAP
   * ─────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    initListings();
    initJobDetail();
    initAlertBox();
  });

})();
